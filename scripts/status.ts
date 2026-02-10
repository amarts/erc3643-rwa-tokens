import { ethers } from "hardhat";
import * as fs from "fs";

async function main() {
  const network = await ethers.provider.getNetwork();
  const filePath = `deployments-${network.chainId}.json`;

  if (!fs.existsSync(filePath)) {
    console.error(`❌ No deployment file found at ${filePath}`);
    process.exit(1);
  }

  const deployment = JSON.parse(fs.readFileSync(filePath, "utf-8"));

  console.log(`=== Deployment Status: ${deployment.network} (chain ${deployment.chainId}) ===\n`);
  console.log("Factory:", deployment.factoryAddress);
  console.log("Deployer:", deployment.deployer);
  console.log("Deployed:", deployment.deployedAt);

  if (deployment.tokens.length === 0) {
    console.log("\nNo tokens deployed yet.");
    return;
  }

  console.log(`\n--- ${deployment.tokens.length} Token(s) Deployed ---`);
  for (const token of deployment.tokens) {
    console.log(`\n  ${token.name} (${token.symbol}) [${token.assetType}]`);
    console.log(`    Token:      ${token.tokenAddress}`);
    console.log(`    Identity:   ${token.identityRegistry}`);
    console.log(`    Compliance: ${token.compliance}`);
    console.log(`    Deployed:   ${token.deployedAt}`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
