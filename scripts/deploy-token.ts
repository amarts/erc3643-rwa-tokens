import { ethers } from "hardhat";
import * as fs from "fs";

// ======================================================
// CONFIGURE YOUR TOKEN HERE
// ======================================================
const TOKEN_NAME = "Real Estate Token - Property A";
const TOKEN_SYMBOL = "RET-A";
const TOKEN_DECIMALS = 18;
const ASSET_TYPE = "real-estate";
// ======================================================

async function main() {
  const network = await ethers.provider.getNetwork();
  const filePath = `deployments-${network.chainId}.json`;

  // Load existing deployment
  if (!fs.existsSync(filePath)) {
    console.error(`❌ No deployment file found at ${filePath}`);
    console.error("Run deploy-factory first: npx hardhat run scripts/deploy-factory.ts --network <network>");
    process.exit(1);
  }

  const deployment = JSON.parse(fs.readFileSync(filePath, "utf-8"));
  console.log(`=== Deploying Token on ${deployment.network} (chain ${deployment.chainId}) ===\n`);
  console.log("Using Factory:", deployment.factoryAddress);

  const [deployer] = await ethers.getSigners();
  console.log("Deployer:", deployer.address);

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("Balance:", ethers.formatEther(balance), "ETH/MATIC\n");

  // Connect to existing factory
  const tokenFactory = await ethers.getContractAt("TokenFactory", deployment.factoryAddress);

  // Deploy token
  console.log(`Deploying: ${TOKEN_NAME} (${TOKEN_SYMBOL}) [${ASSET_TYPE}]...`);
  const tx = await tokenFactory.deployToken(TOKEN_NAME, TOKEN_SYMBOL, TOKEN_DECIMALS, ASSET_TYPE);
  const receipt = await tx.wait();
  console.log("Transaction hash:", receipt?.hash);

  // Get token info from events
  const allTokens = await tokenFactory.getAllTokens();
  const latestToken = allTokens[allTokens.length - 1];

  console.log("\n✅ Token deployed successfully!");
  console.log("  Token Address:     ", latestToken.tokenAddress);
  console.log("  Identity Registry: ", latestToken.identityRegistry);
  console.log("  Compliance:        ", latestToken.compliance);

  // Update deployment file
  deployment.tokens.push({
    name: TOKEN_NAME,
    symbol: TOKEN_SYMBOL,
    decimals: TOKEN_DECIMALS,
    assetType: ASSET_TYPE,
    tokenAddress: latestToken.tokenAddress,
    identityRegistry: latestToken.identityRegistry,
    compliance: latestToken.compliance,
    deployedAt: new Date().toISOString(),
  });

  fs.writeFileSync(filePath, JSON.stringify(deployment, null, 2));
  console.log(`\nDeployment info updated in ${filePath}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
