
import hre from "hardhat";
import { writeFileSync } from "node:fs";

async function main() {
  const { ethers } = await hre.network.create();

  const [deployer] = await ethers.getSigners();

  console.log("====================================");
  console.log("DEPLOIEMENT DES CONTRATS");
  console.log("====================================");

  const network = await ethers.provider.getNetwork();

  console.log("Adresse du deployer :", deployer.address);
  console.log("Chain ID :", network.chainId.toString());

  // 1. Déployer RealEstateToken
  console.log("\n1. Déploiement de RealEstateToken...");

  const realEstateToken = await ethers.deployContract(
    "RealEstateToken"
  );

  await realEstateToken.waitForDeployment();

  const realEstateTokenAddress =
    await realEstateToken.getAddress();

  console.log("RealEstateToken :", realEstateTokenAddress);

  // 2. Déployer MockERC20 pour simuler les revenus locatifs
  console.log("\n2. Déploiement de MockERC20...");

  const mockERC20 = await ethers.deployContract("MockERC20");

  await mockERC20.waitForDeployment();

  const mockERC20Address = await mockERC20.getAddress();

  console.log("MockERC20 :", mockERC20Address);

  // 3. Déployer Marketplace
  console.log("\n3. Déploiement de Marketplace...");

  const marketplace = await ethers.deployContract(
    "Marketplace",
    [realEstateTokenAddress]
  );

  await marketplace.waitForDeployment();

  const marketplaceAddress = await marketplace.getAddress();

  console.log("Marketplace :", marketplaceAddress);

  // 4. Déployer RentalIncomeDistributor
  console.log("\n4. Déploiement de RentalIncomeDistributor...");

  const distributor = await ethers.deployContract(
    "RentalIncomeDistributor",
    [
      deployer.address,
      realEstateTokenAddress,
      mockERC20Address,
    ]
  );

  await distributor.waitForDeployment();

  const distributorAddress = await distributor.getAddress();

  console.log("RentalIncomeDistributor :", distributorAddress);

  // 5. Enregistrer les adresses dans un fichier JSON
  const deployedAddresses = {
    network: "localhost",
    chainId: network.chainId.toString(),
    deployer: deployer.address,

    contracts: {
      RealEstateToken: realEstateTokenAddress,
      MockERC20: mockERC20Address,
      Marketplace: marketplaceAddress,
      RentalIncomeDistributor: distributorAddress,
    },
  };

  writeFileSync(
    "deployedAddresses.json",
    JSON.stringify(deployedAddresses, null, 2)
  );

  console.log("\n====================================");
  console.log("DEPLOIEMENT TERMINE AVEC SUCCES !");
  console.log("====================================");
  console.log("Adresses enregistrées dans deployedAddresses.json");
}

main().catch((error) => {
  console.error("Erreur pendant le déploiement :", error);
  process.exitCode = 1;
});
