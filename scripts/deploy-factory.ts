import { ethers } from "hardhat";
import * as fs from "fs";

async function main() {
  console.log("=== Deploying Token Factory ===\n");

  const [deployer] = await ethers.getSigners();
  console.log("Deployer:", deployer.address);

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("Balance:", ethers.formatEther(balance), "ETH/MATIC\n");

  // Deploy Token Factory
  const TokenFactory = await ethers.getContractFactory("TokenFactory");
  const tokenFactory = await TokenFactory.deploy();
  await tokenFactory.waitForDeployment();
  const factoryAddress = await tokenFactory.getAddress();

  console.log("✅ Token Factory deployed to:", factoryAddress);

  // Save deployment info
  const network = await ethers.provider.getNetwork();
  const deployment = {
    network: network.name,
    chainId: network.chainId.toString(),
    deployer: deployer.address,
    factoryAddress: factoryAddress,
    deployedAt: new Date().toISOString(),
    tokens: [] as any[],
  };

  const filePath = `deployments-${network.chainId}.json`;
  fs.writeFileSync(filePath, JSON.stringify(deployment, null, 2));
  console.log(`\nDeployment saved to ${filePath}`);
  console.log("\nNext step: run deploy-token script to create tokens using this factory.");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
