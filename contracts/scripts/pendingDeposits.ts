// Crée les distributions « en attente » de la démo (revenus non réclamés de l'investisseur) :
//   - Villa Azur (#1)      : dépôt de 600 MRI  -> investisseur en attente selon ses parts au snapshot
//   - Résidence Campus (#5): dépôt de 1600 MRI -> investisseur en attente selon ses parts au snapshot
// À lancer APRÈS demoScenario.ts (l'investisseur doit déjà détenir des parts : le snapshot
// du dépôt fige les soldes à ce moment-là). Relançable : les dépôts déjà faits sont sautés.
// Prérequis : nœud démarré, contrats déployés, biens seedés, scénario joué.
// Usage : npx hardhat run scripts/pendingDeposits.ts --network localhost

import hre from "hardhat";
import { readFileSync } from "node:fs";

const DEPOSITS: Array<{ propertyId: bigint; amountMri: bigint }> = [
  { propertyId: 1n, amountMri: 600n },
  { propertyId: 5n, amountMri: 1600n },
];

async function main() {
  const { ethers } = await hre.network.create();
  const [admin, investor] = await ethers.getSigners();

  const deployed = JSON.parse(readFileSync("deployedAddresses.json", "utf8"));
  const distributor = await ethers.getContractAt(
    "RentalIncomeDistributor",
    deployed.contracts.RentalIncomeDistributor,
    admin,
  );
  const paymentToken = await ethers.getContractAt("MockERC20", deployed.contracts.MockERC20, admin);

  const missing = [];
  for (const deposit of DEPOSITS) {
    const existing = await distributor.getPropertyDistributions(deposit.propertyId);
    const expectedMinimum = deposit.propertyId === 1n ? 2 : 1;
    if (existing.length < expectedMinimum) missing.push(deposit);
  }

  if (missing.length > 0) {
    const needed = missing.reduce((sum, deposit) => sum + deposit.amountMri, 0n);
    const neededWei = ethers.parseEther(needed.toString());
    const balance = await paymentToken.balanceOf(admin.address);
    if (balance < neededWei) {
      await (await paymentToken.mint(admin.address, neededWei - balance)).wait();
      console.log(`Mint MRI complémentaire : solde admin ${ethers.formatEther(await paymentToken.balanceOf(admin.address))} MRI`);
    }
    const allowance = await paymentToken.allowance(admin.address, await distributor.getAddress());
    if (allowance < neededWei) {
      await (await paymentToken.approve(await distributor.getAddress(), neededWei)).wait();
      console.log(`Approbation distributeur : ${needed} MRI`);
    }
    for (const deposit of missing) {
      await (await distributor.depositRentalIncome(deposit.propertyId, ethers.parseEther(deposit.amountMri.toString()))).wait();
      console.log(`Dépôt bien #${deposit.propertyId} : ${deposit.amountMri} MRI`);
    }
  } else {
    console.log("Dépôts déjà présents, ignorés.");
  }

  let totalPending = 0n;
  for (const deposit of DEPOSITS) {
    const pending = await distributor.getTotalPendingDividends(deposit.propertyId, investor.address);
    totalPending += pending;
    console.log(`Bien #${deposit.propertyId} : en attente investisseur = ${ethers.formatEther(pending)} MRI`);
  }
  console.log(`Total en attente investisseur : ${ethers.formatEther(totalPending)} MRI`);
}

main().catch((error) => {
  console.error("Erreur des dépôts en attente :", error);
  process.exitCode = 1;
});
