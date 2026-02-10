import { ethers } from "hardhat";

// Replace these with your deployed contract addresses
const FACTORY_ADDRESS = "YOUR_FACTORY_ADDRESS";
const TOKEN_ADDRESS = "YOUR_TOKEN_ADDRESS";
const IDENTITY_REGISTRY_ADDRESS = "YOUR_IDENTITY_REGISTRY_ADDRESS";

async function main() {
  const [owner, investor1, investor2] = await ethers.getSigners();
  
  console.log("=== ERC3643 Token Interaction Script ===\n");
  console.log("Owner:", owner.address);
  console.log("Investor 1:", investor1.address);
  console.log("Investor 2:", investor2.address);

  // Get contract instances
  const tokenFactory = await ethers.getContractAt("TokenFactory", FACTORY_ADDRESS);
  const token = await ethers.getContractAt("ERC3643Token", TOKEN_ADDRESS);
  const identityRegistry = await ethers.getContractAt("IdentityRegistry", IDENTITY_REGISTRY_ADDRESS);

  console.log("\n--- Step 1: Register Investor Identities ---");
  
  // Register investor 1 (US investor, country code 840)
  console.log("Registering Investor 1...");
  const tx1 = await identityRegistry.registerIdentity(
    investor1.address,
    investor1.address, // Using address as identity for simplicity
    840 // USA country code
  );
  await tx1.wait();
  console.log("✓ Investor 1 registered");

  // Register investor 2 (UK investor, country code 826)
  console.log("Registering Investor 2...");
  const tx2 = await identityRegistry.registerIdentity(
    investor2.address,
    investor2.address,
    826 // UK country code
  );
  await tx2.wait();
  console.log("✓ Investor 2 registered");

  // Verify identities
  const isVerified1 = await identityRegistry.isVerified(investor1.address);
  const isVerified2 = await identityRegistry.isVerified(investor2.address);
  console.log("\nInvestor 1 verified:", isVerified1);
  console.log("Investor 2 verified:", isVerified2);

  console.log("\n--- Step 2: Mint Tokens ---");
  
  // Mint tokens to investor 1
  const mintAmount1 = ethers.parseEther("1000");
  console.log("Minting 1000 tokens to Investor 1...");
  const mintTx1 = await token.mint(investor1.address, mintAmount1);
  await mintTx1.wait();
  console.log("✓ Tokens minted");

  // Mint tokens to investor 2
  const mintAmount2 = ethers.parseEther("500");
  console.log("Minting 500 tokens to Investor 2...");
  const mintTx2 = await token.mint(investor2.address, mintAmount2);
  await mintTx2.wait();
  console.log("✓ Tokens minted");

  // Check balances
  const balance1 = await token.balanceOf(investor1.address);
  const balance2 = await token.balanceOf(investor2.address);
  console.log("\nInvestor 1 balance:", ethers.formatEther(balance1));
  console.log("Investor 2 balance:", ethers.formatEther(balance2));

  console.log("\n--- Step 3: Transfer Tokens ---");
  
  // Transfer from investor 1 to investor 2
  const transferAmount = ethers.parseEther("100");
  console.log("Transferring 100 tokens from Investor 1 to Investor 2...");
  const transferTx = await token.connect(investor1).transfer(
    investor2.address,
    transferAmount
  );
  await transferTx.wait();
  console.log("✓ Transfer completed");

  // Check updated balances
  const newBalance1 = await token.balanceOf(investor1.address);
  const newBalance2 = await token.balanceOf(investor2.address);
  console.log("\nUpdated Investor 1 balance:", ethers.formatEther(newBalance1));
  console.log("Updated Investor 2 balance:", ethers.formatEther(newBalance2));

  console.log("\n--- Step 4: Freeze Partial Tokens ---");
  
  // Freeze 200 tokens of investor 1
  const freezeAmount = ethers.parseEther("200");
  console.log("Freezing 200 tokens of Investor 1...");
  const freezeTx = await token.freezePartialTokens(investor1.address, freezeAmount);
  await freezeTx.wait();
  console.log("✓ Tokens frozen");

  const frozenTokens = await token.getFrozenTokens(investor1.address);
  console.log("Frozen tokens:", ethers.formatEther(frozenTokens));

  console.log("\n--- Step 5: Batch Transfer ---");
  
  // Batch transfer to multiple recipients
  const recipients = [investor2.address, owner.address];
  const amounts = [ethers.parseEther("50"), ethers.parseEther("50")];
  
  console.log("Performing batch transfer...");
  try {
    const batchTx = await token.connect(investor1).batchTransfer(recipients, amounts);
    await batchTx.wait();
    console.log("✓ Batch transfer completed");
  } catch (error: any) {
    console.log("✗ Batch transfer failed (might need to register owner identity):", error.message);
  }

  console.log("\n--- Step 6: Get All Tokens from Factory ---");
  
  const allTokens = await tokenFactory.getAllTokens();
  console.log(`\nTotal tokens deployed: ${allTokens.length}`);
  
  for (let i = 0; i < allTokens.length; i++) {
    const tokenInfo = allTokens[i];
    console.log(`\nToken ${i + 1}:`);
    console.log("  Name:", tokenInfo.name);
    console.log("  Symbol:", tokenInfo.symbol);
    console.log("  Address:", tokenInfo.tokenAddress);
  }

  console.log("\n✅ Script completed successfully!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
