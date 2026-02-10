import { ethers } from "hardhat";

async function main() {
  console.log("Starting ERC3643 Token Factory deployment...");

  // Get deployer
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("Account balance:", ethers.formatEther(balance), "ETH");

  // Deploy Token Factory
  console.log("\n1. Deploying Token Factory...");
  const TokenFactory = await ethers.getContractFactory("TokenFactory");
  const tokenFactory = await TokenFactory.deploy();
  await tokenFactory.waitForDeployment();
  const factoryAddress = await tokenFactory.getAddress();
  console.log("Token Factory deployed to:", factoryAddress);

  // Deploy first RWA token for Real Estate
  console.log("\n2. Deploying Real Estate Token...");
  const tx1 = await tokenFactory.deployToken(
    "Real Estate Token - Property A",
    "RET-A",
    18,
    "real-estate"
  );
  const receipt1 = await tx1.wait();
  console.log("Real Estate Token deployed");

  // Deploy second RWA token for Art
  console.log("\n3. Deploying Art Token...");
  const tx2 = await tokenFactory.deployToken(
    "Fine Art Token - Painting Collection",
    "ART-1",
    18,
    "art"
  );
  const receipt2 = await tx2.wait();
  console.log("Art Token deployed");

  // Deploy third RWA token for Commodities
  console.log("\n4. Deploying Commodity Token...");
  const tx3 = await tokenFactory.deployToken(
    "Gold Reserve Token",
    "GOLD-1",
    18,
    "commodities"
  );
  const receipt3 = await tx3.wait();
  console.log("Commodity Token deployed");

  // Get all deployed tokens
  console.log("\n5. Retrieving deployed token information...");
  const allTokens = await tokenFactory.getAllTokens();
  
  console.log("\n=== DEPLOYMENT SUMMARY ===");
  console.log("Token Factory:", factoryAddress);
  console.log("\nDeployed Tokens:");
  
  for (let i = 0; i < allTokens.length; i++) {
    const token = allTokens[i];
    console.log(`\n--- Token ${i + 1}: ${token.name} (${token.symbol}) ---`);
    console.log("  Token Address:", token.tokenAddress);
    console.log("  Identity Registry:", token.identityRegistry);
    console.log("  Compliance:", token.compliance);
  }

  // Save deployment addresses
  const deploymentInfo = {
    network: (await ethers.provider.getNetwork()).name,
    chainId: (await ethers.provider.getNetwork()).chainId.toString(),
    deployer: deployer.address,
    factoryAddress: factoryAddress,
    tokens: allTokens.map(t => ({
      name: t.name,
      symbol: t.symbol,
      tokenAddress: t.tokenAddress,
      identityRegistry: t.identityRegistry,
      compliance: t.compliance
    }))
  };

  console.log("\n=== DEPLOYMENT INFO ===");
  console.log(JSON.stringify(deploymentInfo, null, 2));

  console.log("\n✅ Deployment completed successfully!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
