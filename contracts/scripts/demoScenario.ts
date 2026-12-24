// Scénario de démonstration complet, pour remplir le tableau de bord et les MRI :
//   1. L'investisseur (#1) achète 10 parts de Villa Azur (#1) et 10 parts de Résidence Campus (#5)
//   2. L'investisseur revend 5 parts de Villa Azur (nouvelle annonce, test de revente)
//   3. L'admin (#0) crée 1 200 MRI de test, les approuve et dépose 1 200 MRI de loyers sur Villa Azur
//   4. L'investisseur réclame ses loyers (10 MRI), puis l'admin réclame les siens (distribution soldée)
// Prérequis : nœud Hardhat démarré, contrats déployés et biens seedés (scripts/seedProperties.ts).
// Relançable : les étapes déjà faites sont détectées et sautées (sauf revente si aucune annonce investisseur).
// Usage : npx hardhat run scripts/demoScenario.ts --network localhost

import hre from "hardhat";
import { readFileSync } from "node:fs";

const BUY_TARGETS: Array<{ propertyId: number; quantity: number }> = [
  { propertyId: 1, quantity: 10 }, // Villa Azur
  { propertyId: 5, quantity: 10 }, // Résidence Campus
];
const RESELL_QUANTITY = 5n;
const DEPOSIT_MRI = 1200n; // 1 200 parts totales Villa : 10 parts investisseur = 10 MRI

async function main() {
  const { ethers } = await hre.network.create();
  const [admin, investor] = await ethers.getSigners();

  const deployed = JSON.parse(readFileSync("deployedAddresses.json", "utf8"));
  const token = await ethers.getContractAt("RealEstateToken", deployed.contracts.RealEstateToken, admin);
  const marketplace = await ethers.getContractAt("Marketplace", deployed.contracts.Marketplace, admin);
  const distributor = await ethers.getContractAt(
    "RentalIncomeDistributor",
    deployed.contracts.RentalIncomeDistributor,
    admin,
  );
  const paymentToken = await ethers.getContractAt("MockERC20", deployed.contracts.MockERC20, admin);
  const investorToken = token.connect(investor);
  const investorMarketplace = marketplace.connect(investor);
  const investorDistributor = distributor.connect(investor);

  console.log(`Admin    : ${admin.address}`);
  console.log(`Investisseur : ${investor.address}\n`);

  // --- 1. Achats de l'investisseur -------------------------------------------
  const cheapestPriceByProperty = new Map<bigint, bigint>();
  for (const target of BUY_TARGETS) {
    const balance = await token.balanceOf(investor.address, target.propertyId);
    if (balance >= BigInt(target.quantity)) {
      console.log(`Achat bien #${target.propertyId} : déjà ${balance} parts, ignoré.`);
      continue;
    }
    const activeIds = await marketplace.getActiveListingIds();
    let chosen: { listingId: bigint; price: bigint; quantity: bigint } | undefined;
    for (const id of activeIds) {
      const listing = await marketplace.getListing(id);
      if (listing.propertyId === BigInt(target.propertyId) && listing.seller.toLowerCase() !== investor.address.toLowerCase()) {
        if (!chosen || listing.pricePerShare < chosen.price) {
          chosen = { listingId: id, price: listing.pricePerShare, quantity: listing.quantity };
        }
      }
    }
    if (!chosen) throw new Error(`Aucune annonce achetable pour le bien #${target.propertyId}`);
    cheapestPriceByProperty.set(BigInt(target.propertyId), chosen.price);
    const toBuy = BigInt(target.quantity) - balance;
    const tx = await investorMarketplace.buyShares(chosen.listingId, toBuy, {
      value: chosen.price * toBuy,
    });
    await tx.wait();
    console.log(
      `Achat bien #${target.propertyId} : ${toBuy} parts à ${ethers.formatEther(chosen.price)} ETH (annonce #${chosen.listingId})`,
    );
  }

  // --- 2. Revente test : l'investisseur met 5 parts en vente -----------------
  const activeAfterBuy = await marketplace.getActiveListingIds();
  let investorHasListing = false;
  for (const id of activeAfterBuy) {
    const listing = await marketplace.getListing(id);
    if (listing.seller.toLowerCase() === investor.address.toLowerCase() && listing.propertyId === 1n) {
      investorHasListing = true;
    }
    if (listing.propertyId === 1n && listing.seller.toLowerCase() !== investor.address.toLowerCase()) {
      cheapestPriceByProperty.set(1n, listing.pricePerShare);
    }
  }
  if (investorHasListing) {
    console.log("Revente bien #1 : annonce investisseur déjà présente, ignorée.");
  } else {
    const price = cheapestPriceByProperty.get(1n);
    if (price === undefined) throw new Error("Prix du bien #1 introuvable pour la revente");
    if (!(await token.isApprovedForAll(investor.address, await marketplace.getAddress()))) {
      await (await investorToken.setApprovalForAll(await marketplace.getAddress(), true)).wait();
    }
    await (await investorMarketplace.createListing(1n, RESELL_QUANTITY, price)).wait();
    console.log(`Revente bien #1 : ${RESELL_QUANTITY} parts remises en vente à ${ethers.formatEther(price)} ETH/part`);
  }

  // --- 3. Dépôt de loyers MRI par l'admin (Villa Azur) -----------------------
  let distributions: bigint[] = (await distributor.getPropertyDistributions(1n)) as bigint[];
  if (distributions.length === 0) {
    const amount = ethers.parseEther(DEPOSIT_MRI.toString());
    const mriBalance = await paymentToken.balanceOf(admin.address);
    if (mriBalance < amount) {
      await (await paymentToken.mint(admin.address, amount - mriBalance)).wait();
      console.log(`MRI de test créés pour l'admin : solde ${ethers.formatEther(await paymentToken.balanceOf(admin.address))} MRI`);
    }
    const allowance = await paymentToken.allowance(admin.address, await distributor.getAddress());
    if (allowance < amount) {
      await (await paymentToken.approve(await distributor.getAddress(), amount)).wait();
    }
    await (await distributor.depositRentalIncome(1n, amount)).wait();
    distributions = (await distributor.getPropertyDistributions(1n)) as bigint[];
    console.log(`Dépôt de loyers bien #1 : ${DEPOSIT_MRI} MRI (distribution #${distributions[distributions.length - 1]})`);
  } else {
    console.log(`Dépôt de loyers bien #1 : déjà effectué (distribution #${distributions[distributions.length - 1]}), ignoré.`);
  }
  const distributionId = distributions[distributions.length - 1];

  // --- 4. Réclamations --------------------------------------------------------
  const investorPending = await distributor.getPendingDividend(1n, distributionId, investor.address);
  if (investorPending > 0n) {
    await (await investorDistributor.claimDividend(1n, distributionId)).wait();
    console.log(`Réclamation investisseur : +${ethers.formatEther(investorPending)} MRI`);
  } else {
    console.log("Réclamation investisseur : rien en attente (déjà réclamé).");
  }
  const adminPending = await distributor.getPendingDividend(1n, distributionId, admin.address);
  if (adminPending > 0n) {
    await (await distributor.claimDividend(1n, distributionId)).wait();
    console.log(`Réclamation admin : +${ethers.formatEther(adminPending)} MRI`);
  }

  // --- Résumé -----------------------------------------------------------------
  const propertyCount = Number(await token.getPropertyCount());
  console.log("\nRésumé : soldes de l'investisseur");
  for (let propertyId = 1; propertyId <= propertyCount; propertyId += 1) {
    const balance = await token.balanceOf(investor.address, propertyId);
    if (balance > 0n) console.log(`  bien #${propertyId} : ${balance} parts`);
  }
  console.log(`  MRI investisseur : ${ethers.formatEther(await paymentToken.balanceOf(investor.address))} MRI`);
  console.log(`  MRI admin : ${ethers.formatEther(await paymentToken.balanceOf(admin.address))} MRI`);
  const distribution = await distributor.getDistribution(distributionId);
  console.log(
    `  distribution Villa : ${ethers.formatEther(distribution.totalClaimed)} / ${ethers.formatEther(distribution.totalAmount)} MRI réclamés`,
  );
  console.log(`  annonces actives au total : ${(await marketplace.getActiveListingIds()).length}`);
}

main().catch((error) => {
  console.error("Erreur du scénario :", error);
  process.exitCode = 1;
});
