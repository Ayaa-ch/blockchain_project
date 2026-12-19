
import { expect } from "chai";
import hre from "hardhat";

const { ethers } = await hre.network.create();

describe("Integration complète : RealEstateToken + Marketplace + RentalIncomeDistributor", function () {
  it("devrait distribuer correctement les revenus avant et après une vente de parts", async function () {
    const [owner, seller, buyer] = await ethers.getSigners();

    // --------------------------------------------------
    // 1. DEPLOIEMENT DES CONTRATS
    // --------------------------------------------------

    const realEstateToken = await ethers.deployContract(
      "RealEstateToken"
    );
    await realEstateToken.waitForDeployment();

    const mockERC20 = await ethers.deployContract("MockERC20");
    await mockERC20.waitForDeployment();

    const marketplace = await ethers.deployContract("Marketplace", [
      await realEstateToken.getAddress()
    ]);
    await marketplace.waitForDeployment();

    const distributor = await ethers.deployContract(
      "RentalIncomeDistributor",
      [
        owner.address,
        await realEstateToken.getAddress(),
        await mockERC20.getAddress()
      ]
    );
    await distributor.waitForDeployment();

    // --------------------------------------------------
    // 2. CREATION DU BIEN IMMOBILIER
    // --------------------------------------------------

    const initialSupply = 100n;

    await realEstateToken.createProperty(
      "Appartement Centre",
      "Tetouan",
      "ipfs://metadata/property1",
      initialSupply,
      seller.address
    );

    // Le vendeur possède initialement 100 parts.
    expect(
      await realEstateToken.balanceOf(seller.address, 1)
    ).to.equal(100n);

    // --------------------------------------------------
    // 3. AUTORISATIONS
    // --------------------------------------------------

    // Autorisation du Marketplace.
    await realEstateToken.connect(seller).setApprovalForAll(
      await marketplace.getAddress(),
      true
    );

    // Financement du contrat de distribution.
    const rentalIncome = ethers.parseEther("1000");

    await mockERC20.mint(owner.address, rentalIncome * 2n);

    await mockERC20.approve(
      await distributor.getAddress(),
      rentalIncome * 2n
    );

    // --------------------------------------------------
    // 4. PUBLICATION D'UNE ANNONCE
    // --------------------------------------------------

    await marketplace.connect(seller).createListing(
      1,
      20,
      ethers.parseEther("0.01")
    );

    const listing = await marketplace.getListing(1);

    expect(listing.active).to.equal(true);
    expect(listing.quantity).to.equal(20n);

    // Les tokens restent dans le portefeuille du vendeur.
    expect(
      await realEstateToken.balanceOf(seller.address, 1)
    ).to.equal(100n);

    // Le Marketplace ne détient aucun token.
    expect(
      await realEstateToken.balanceOf(
        await marketplace.getAddress(),
        1
      )
    ).to.equal(0n);

    // --------------------------------------------------
    // 5. PREMIERE DISTRIBUTION DES REVENUS
    // --------------------------------------------------

    // Le vendeur possède toujours 100 % des parts.
    await distributor.depositRentalIncome(1, rentalIncome);

    const firstDistributionSeller =
      await distributor.getPendingDividend(
        1,
        1,
        seller.address
      );

    const firstDistributionBuyer =
      await distributor.getPendingDividend(
        1,
        1,
        buyer.address
      );

    expect(firstDistributionSeller).to.equal(rentalIncome);
    expect(firstDistributionBuyer).to.equal(0n);

    // --------------------------------------------------
    // 6. ACHAT DE 20 PARTS PAR L'ACHETEUR
    // --------------------------------------------------

    const quantity = 20n;
    const totalPrice = ethers.parseEther("0.01") * quantity;

    await marketplace.connect(buyer).buyShares(1, quantity, {
      value: totalPrice
    });

    // Vérification des nouveaux soldes.
    expect(
      await realEstateToken.balanceOf(seller.address, 1)
    ).to.equal(80n);

    expect(
      await realEstateToken.balanceOf(buyer.address, 1)
    ).to.equal(20n);

    // L'annonce est terminée.
    const updatedListing = await marketplace.getListing(1);

    expect(updatedListing.quantity).to.equal(0n);
    expect(updatedListing.active).to.equal(false);

    // --------------------------------------------------
    // 7. DEUXIEME DISTRIBUTION DES REVENUS
    // --------------------------------------------------

    await distributor.depositRentalIncome(1, rentalIncome);

    const secondDistributionSeller =
      await distributor.getPendingDividend(
        1,
        2,
        seller.address
      );

    const secondDistributionBuyer =
      await distributor.getPendingDividend(
        1,
        2,
        buyer.address
      );

    // Le vendeur possède 80 % des parts.
    expect(secondDistributionSeller).to.equal(
      ethers.parseEther("800")
    );

    // L'acheteur possède 20 % des parts.
    expect(secondDistributionBuyer).to.equal(
      ethers.parseEther("200")
    );

    // --------------------------------------------------
    // 8. RECLAMATION DES REVENUS
    // --------------------------------------------------

    // Le vendeur réclame sa première distribution.
    await distributor.connect(seller).claimDividend(1, 1);

    // Le vendeur réclame sa deuxième distribution.
    await distributor.connect(seller).claimDividend(1, 2);

    // L'acheteur réclame sa deuxième distribution.
    await distributor.connect(buyer).claimDividend(1, 2);

    // --------------------------------------------------
    // 9. VERIFICATION FINALE
    // --------------------------------------------------

    // Le vendeur reçoit 1000 + 800 = 1800 tokens ERC-20.
    expect(
      await mockERC20.balanceOf(seller.address)
    ).to.equal(ethers.parseEther("1800"));

    // L'acheteur reçoit 200 tokens ERC-20.
    expect(
      await mockERC20.balanceOf(buyer.address)
    ).to.equal(ethers.parseEther("200"));

    // Les deux distributions ont été entièrement réclamées.
    expect(
      await mockERC20.balanceOf(await distributor.getAddress())
    ).to.equal(0n);
  });
});
