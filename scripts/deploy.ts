import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with the account:", deployer.address);

  // 1. Deploy KozakToken
  const kozakToken = await ethers.deployContract("KozakToken", [deployer.address]);
  await kozakToken.waitForDeployment();
  console.log(`KozakToken deployed to: ${kozakToken.target}`);

  // 2. Deploy KozakResourceNFT
  const kozakResourceNFT = await ethers.deployContract("KozakResourceNFT", [
    deployer.address,
  ]);
  await kozakResourceNFT.waitForDeployment();
  console.log(`KozakResourceNFT deployed to: ${kozakResourceNFT.target}`);

  // 3. Deploy KozakItemNFT
  const kozakItemNFT = await ethers.deployContract("KozakItemNFT", [
    deployer.address,
  ]);
  await kozakItemNFT.waitForDeployment();
  console.log(`KozakItemNFT deployed to: ${kozakItemNFT.target}`);

  // 4. Deploy KozakCrafting
  const kozakCrafting = await ethers.deployContract("KozakCrafting", [
    deployer.address,
    kozakResourceNFT.target,
    kozakItemNFT.target,
  ]);
  await kozakCrafting.waitForDeployment();
  console.log(`KozakCrafting deployed to: ${kozakCrafting.target}`);

  // 5. Deploy KozakMarketplace
  const kozakMarketplace = await ethers.deployContract("KozakMarketplace", [
    kozakItemNFT.target,
    kozakToken.target,
  ]);
  await kozakMarketplace.waitForDeployment();
  console.log(`KozakMarketplace deployed to: ${kozakMarketplace.target}`);

  console.log("\n--- Setting up roles ---");

  // Grant roles
  // KozakToken: Marketplace can mint
  await kozakToken.grantMinterRole(kozakMarketplace.target);
  console.log("Granted MINTER_ROLE on KozakToken to Marketplace");

  // KozakResourceNFT: Crafting can mint/burn resources
  await kozakResourceNFT.grantOperatorRole(kozakCrafting.target);
  console.log("Granted OPERATOR_ROLE on KozakResourceNFT to Crafting");

  // KozakItemNFT: Crafting can mint items, Marketplace can burn items
  await kozakItemNFT.grantMinterRole(kozakCrafting.target);
  console.log("Granted MINTER_ROLE on KozakItemNFT to Crafting");
  await kozakItemNFT.grantBurnerRole(kozakMarketplace.target);
  console.log("Granted BURNER_ROLE on KozakItemNFT to Marketplace");

  console.log("\n--- Setting up game recipes ---");
  // Resource IDs: 0:Wood, 1:Iron, 2:Gold, 3:Leather, 4:Stone, 5:Diamond

  // Recipe 1: Sabre (3 Iron, 1 Wood, 1 Leather)
  await kozakCrafting.setRecipe(
    1,
    [1, 0, 3], // [Iron, Wood, Leather]
    [3, 1, 1], // [3, 1, 1]
    "Sabre",
    "ipfs://bafybeiasb5n6n7u2bflsn2n5vbuoe6o64kpqjptge2k5yvj6mqrkpggovo/sabre.json"
  );
  console.log("Set recipe for Sabre (ID 1)");

  // Recipe 2: Staff (2 Wood, 1 Gold, 1 Diamond)
  await kozakCrafting.setRecipe(
    2,
    [0, 2, 5], // [Wood, Gold, Diamond]
    [2, 1, 1], // [2, 1, 1]
    "Staff",
    "ipfs://bafybeiasb5n6n7u2bflsn2n5vbuoe6o64kpqjptge2k5yvj6mqrkpggovo/staff.json"
  );
  console.log("Set recipe for Staff (ID 2)");

  // (Optional) Recipe 3: Armor (4 Leather, 2 Iron, 1 Gold)
  await kozakCrafting.setRecipe(
    3,
    [3, 1, 2], // [Leather, Iron, Gold]
    [4, 2, 1], // [4, 2, 1]
    "Armor",
    "ipfs://bafybeiasb5n6n7u2bflsn2n5vbuoe6o64kpqjptge2k5yvj6mqrkpggovo/armor.json"
  );
  console.log("Set recipe for Armor (ID 3)");

  console.log("\n--- Deployment and setup complete ---");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});