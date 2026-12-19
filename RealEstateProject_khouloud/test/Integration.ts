
import { expect } from "chai";
import hre from "hardhat";

describe("Integration RealEstateToken + RentalIncomeDistributor", function () {
  it("should distribute rental income according to historical ERC1155 balances", async function () {
    const { ethers } = await hre.network.create();

    // 1. Récupérer les comptes
    const [admin, investorA, investorB] = await ethers.getSigners();

    // 2. Déployer RealEstateToken
    const token = await ethers.deployContract("RealEstateToken");
    await token.waitForDeployment();

    // 3. Créer une propriété avec 600 parts pour A
    await token.createProperty(
      "Residence Al Amal",
      "Tetouan",
      "ipfs://property1",
      600,
      investorA.address
    );

    const propertyId = 1n;

    // 4. Attribuer 400 parts à B
    await token.mintShares(propertyId, investorB.address, 400);

    // 5. Vérifier les soldes actuels
    expect(await token.balanceOf(investorA.address, propertyId)).to.equal(600);
    expect(await token.balanceOf(investorB.address, propertyId)).to.equal(400);

    // 6. Déployer le token ERC20 de test
    const paymentToken = await ethers.deployContract("MockERC20");
    await paymentToken.waitForDeployment();

    // 7. Déployer RentalIncomeDistributor
    const distributor = await ethers.deployContract(
      "RentalIncomeDistributor",
      [
        admin.address,
        await token.getAddress(),
        await paymentToken.getAddress()
      ]
    );

    await distributor.waitForDeployment();

    // 8. Créer 1000 unités de revenus locatifs
    const rentalAmount = ethers.parseUnits("1000", 18);

    await paymentToken.mint(admin.address, rentalAmount);

    // 9. Autoriser le distributeur à recevoir les fonds
    await paymentToken.approve(
      await distributor.getAddress(),
      rentalAmount
    );

    // 10. Déposer les revenus locatifs
    await distributor.depositRentalIncome(propertyId, rentalAmount);

    // 11. Vérifier la distribution créée
    const distributionId = 1n;
    const distribution = await distributor.getDistribution(distributionId);

    expect(distribution.propertyId).to.equal(propertyId);
    expect(distribution.totalAmount).to.equal(rentalAmount);
    expect(distribution.totalEligible).to.equal(1000);

    // 12. Vérifier les montants à réclamer
    const expectedA = ethers.parseUnits("600", 18);
    const expectedB = ethers.parseUnits("400", 18);

    expect(
      await distributor.getPendingDividend(
        propertyId,
        distributionId,
        investorA.address
      )
    ).to.equal(expectedA);

    expect(
      await distributor.getPendingDividend(
        propertyId,
        distributionId,
        investorB.address
      )
    ).to.equal(expectedB);

    // 13. Investor A réclame ses revenus
    await distributor.connect(investorA).claimDividend(
      propertyId,
      distributionId
    );

    expect(
      await paymentToken.balanceOf(investorA.address)
    ).to.equal(expectedA);

    // 14. Investor B réclame ses revenus
    await distributor.connect(investorB).claimDividend(
      propertyId,
      distributionId
    );

    expect(
      await paymentToken.balanceOf(investorB.address)
    ).to.equal(expectedB);

    // 15. Vérifier que les deux investisseurs ont réclamé
    expect(
      await distributor.hasClaimed(distributionId, investorA.address)
    ).to.equal(true);

    expect(
      await distributor.hasClaimed(distributionId, investorB.address)
    ).to.equal(true);

    // 16. Vérifier qu'une deuxième réclamation est refusée
    await expect(
      distributor.connect(investorA).claimDividend(
        propertyId,
        distributionId
      )
    ).to.be.revertedWithCustomError(distributor, "AlreadyClaimed");

    // 17. Vérifier le montant total réclamé
    const finalDistribution = await distributor.getDistribution(distributionId);

    expect(finalDistribution.totalClaimed).to.equal(rentalAmount);
  });
});
