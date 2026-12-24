
// MetaMask a pu mémoriser lors des sessions précédentes. Réservé au nœud Hardhat local.


import hre from "hardhat";

async function main() {
  const { ethers } = await hre.network.create();
  const { chainId } = await ethers.provider.getNetwork();
  if (chainId !== 31337n) throw new Error("Script réservé au nœud Hardhat local (31337).");

  const [admin, investor] = await ethers.getSigners();
  // L'heure en secondes augmente toujours : chaque relance donne un nonce plus grand.
  const nonce = Math.floor(Date.now() / 1000);

  for (const account of [admin, investor]) {
    await ethers.provider.send("hardhat_setNonce", [account.address, ethers.toQuantity(nonce)]);
    console.log(`${account.address} : nonce = ${await ethers.provider.getTransactionCount(account.address)}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
