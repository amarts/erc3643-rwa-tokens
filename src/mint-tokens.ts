#!/usr/bin/env ts-node
/**
 * Mint ERC3643 Tokens
 * 
 * This script mints tokens to user addresses. In ERC3643, tokens are not 
 * automatically allocated at deployment - they must be minted by an authorized address.
 * 
 * Prerequisites:
 * - Minter wallet must have MINTER_ROLE or be the token owner
 * - Users must be KYC verified before they can receive tokens
 * 
 * Usage:
 *   npx ts-node mint-tokens.ts
 */

import { ethers } from 'ethers';

// ============================================================================
// CONFIGURATION
// ============================================================================

const CONFIG = {
  // Amoy Testnet RPC
  rpcUrl: 'https://rpc-amoy.polygon.technology/',
  
  // Your ERC3643 token contract address
  tokenContractAddress: '0x53b8838A1763314159f36b06fa8F5Dc650ECe304',
  
  // Minter wallet (must have MINTER_ROLE or be owner)
  minterWallet: {
    address: '0xAdminAddress', // UPDATE THIS
    privateKey: '0xAdminPrivateKey', // UPDATE THIS - Store securely in production!
  },
  
  // Users to mint tokens to (address => amount)
  mintsToExecute: [
    { to: '0xAdminAddress', amount: '10000' },  // UPDATE THESE
  ],
  
  chainId: 80002,
};

// ============================================================================
// CONTRACT ABIs
// ============================================================================

const TOKEN_ABI = [
  // View functions
  'function name() view returns (string)',
  'function symbol() view returns (string)',
  'function decimals() view returns (uint8)',
  'function totalSupply() view returns (uint256)',
  'function balanceOf(address account) view returns (uint256)',
  'function getFrozenTokens(address account) view returns (uint256)',
  
  // Mint functions
  'function mint(address to, uint256 amount) returns (bool)',
  'function batchMint(address[] calldata to, uint256[] calldata amounts) returns (bool)',
  
  // Freeze functions
  'function setAddressFrozen(address account, bool freeze) returns (bool)',
  'function freezePartialTokens(address account, uint256 amount) returns (bool)',
  'function unfreezePartialTokens(address account, uint256 amount) returns (bool)',
  
  // Access control
  'function owner() view returns (address)',
  'function hasRole(bytes32 role, address account) view returns (bool)',
  
  // Compliance
  'function identityRegistry() view returns (address)',
];

const IDENTITY_REGISTRY_ABI = [
  'function isVerified(address userAddress) view returns (bool)',
];

// Role hashes
const AGENT_ROLE = ethers.keccak256(ethers.toUtf8Bytes('AGENT_ROLE'));

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Check if minter has permission to mint
 */
async function checkMinterPermissions(
  tokenContract: ethers.Contract,
  minterAddress: string
): Promise<boolean> {
  try {
    // Check if minter is owner
    const owner = await tokenContract.owner();
    if (owner.toLowerCase() === minterAddress.toLowerCase()) {
      console.log('✅ Minter is the contract owner');
      return true;
    }
    
    // Check if minter has AGENT_ROLE (can mint)
    const hasAgentRole = await tokenContract.hasRole(AGENT_ROLE, minterAddress);
    if (hasAgentRole) {
      console.log('✅ Minter has AGENT_ROLE');
      return true;
    }
    
    console.error('❌ Minter does not have permissions');
    console.error(`   Minter address: ${minterAddress}`);
    console.error(`   Contract owner: ${owner}`);
    console.error('   Missing AGENT_ROLE');
    return false;
  } catch (error) {
    console.error('Error checking minter permissions:', error);
    return false;
  }
}

/**
 * Get token balance and frozen status
 */
async function getBalanceInfo(
  tokenContract: ethers.Contract,
  address: string
): Promise<{
  balance: string;
  frozen: string;
  unfrozen: string;
  decimals: number;
}> {
  try {
    const decimals = await tokenContract.decimals();
    const balance = await tokenContract.balanceOf(address);
    
    let frozen = 0n;
    try {
      frozen = await tokenContract.getFrozenTokens(address);
    } catch {
      // Some implementations might not have this function
      frozen = 0n;
    }
    
    const unfrozen = balance - frozen;
    
    return {
      balance: ethers.formatUnits(balance, decimals),
      frozen: ethers.formatUnits(frozen, decimals),
      unfrozen: ethers.formatUnits(unfrozen, decimals),
      decimals,
    };
  } catch (error) {
    console.error(`Error getting balance for ${address}:`, error);
    throw error;
  }
}

/**
 * Check if user is KYC verified
 */
async function checkKYCStatus(
  tokenContract: ethers.Contract,
  userAddress: string
): Promise<boolean> {
  try {
    const identityRegistryAddress = await tokenContract.identityRegistry();
    const provider = tokenContract.runner?.provider;
    
    if (!provider) {
      throw new Error('No provider available');
    }
    
    const identityRegistry = new ethers.Contract(
      identityRegistryAddress,
      IDENTITY_REGISTRY_ABI,
      provider
    );
    
    const isVerified = await identityRegistry.isVerified(userAddress);
    return isVerified;
  } catch (error) {
    console.error(`Error checking KYC for ${userAddress}:`, error);
    return false;
  }
}

/**
 * Mint tokens to a single address
 */
async function mintTokens(
  tokenContract: ethers.Contract,
  to: string,
  amount: string,
  decimals: number
): Promise<boolean> {
  try {
    console.log(`\n🔄 Minting ${amount} tokens to ${to}...`);
    
    // Convert amount to wei
    const amountInWei = ethers.parseUnits(amount, decimals);
    
    // Execute mint
    const tx = await tokenContract.mint(to, amountInWei);
    
    console.log(`   ⏳ Transaction submitted: ${tx.hash}`);
    console.log(`   Waiting for confirmation...`);
    
    const receipt = await tx.wait();
    
    console.log(`   ✅ Mint successful!`);
    console.log(`   Block: ${receipt.blockNumber}`);
    console.log(`   Gas used: ${receipt.gasUsed.toString()}`);
    
    return true;
  } catch (error) {
    console.error(`   ❌ Mint failed:`, error);
    if (error instanceof Error) {
      console.error(`   Error: ${error.message}`);
    }
    return false;
  }
}

/**
 * Batch mint tokens to multiple addresses
 */
async function batchMintTokens(
  tokenContract: ethers.Contract,
  recipients: string[],
  amounts: bigint[]
): Promise<boolean> {
  try {
    console.log(`\n🔄 Batch minting to ${recipients.length} addresses...`);
    
    const tx = await tokenContract.batchMint(recipients, amounts);
    
    console.log(`   ⏳ Transaction submitted: ${tx.hash}`);
    console.log(`   Waiting for confirmation...`);
    
    const receipt = await tx.wait();
    
    console.log(`   ✅ Batch mint successful!`);
    console.log(`   Block: ${receipt.blockNumber}`);
    console.log(`   Gas used: ${receipt.gasUsed.toString()}`);
    
    return true;
  } catch (error) {
    console.error(`   ❌ Batch mint failed:`, error);
    if (error instanceof Error) {
      console.error(`   Error: ${error.message}`);
    }
    return false;
  }
}

/**
 * Unfreeze tokens for an address
 */
async function unfreezeTokens(
  tokenContract: ethers.Contract,
  address: string,
  amount: string,
  decimals: number
): Promise<boolean> {
  try {
    console.log(`\n🔓 Unfreezing ${amount} tokens for ${address}...`);
    
    const amountInWei = ethers.parseUnits(amount, decimals);
    
    const tx = await tokenContract.unfreezePartialTokens(address, amountInWei);
    
    console.log(`   ⏳ Transaction submitted: ${tx.hash}`);
    const receipt = await tx.wait();
    
    console.log(`   ✅ Tokens unfrozen!`);
    console.log(`   Block: ${receipt.blockNumber}`);
    
    return true;
  } catch (error) {
    console.error(`   ❌ Unfreeze failed:`, error);
    return false;
  }
}

// ============================================================================
// MAIN SCRIPT
// ============================================================================

async function main() {
  console.log('\n╔═══════════════════════════════════════════════════════════════════╗');
  console.log('║                 ERC3643 TOKEN MINTING SCRIPT                      ║');
  console.log('╚═══════════════════════════════════════════════════════════════════╝\n');
  
  // Validate configuration
  console.log('🔍 Validating configuration...\n');
  
  if (!ethers.isAddress(CONFIG.tokenContractAddress)) {
    console.error('❌ Invalid token contract address');
    process.exit(1);
  }
  
  if (!ethers.isAddress(CONFIG.minterWallet.address)) {
    console.error('❌ Invalid minter wallet address');
    process.exit(1);
  }
  
  for (const mint of CONFIG.mintsToExecute) {
    if (!ethers.isAddress(mint.to)) {
      console.error(`❌ Invalid recipient address: ${mint.to}`);
      process.exit(1);
    }
  }
  
  console.log('✅ Configuration is valid\n');
  
  // Connect to network
  console.log('🌐 Connecting to Polygon Amoy...\n');
  const provider = new ethers.JsonRpcProvider(CONFIG.rpcUrl);
  const minterWallet = new ethers.Wallet(CONFIG.minterWallet.privateKey, provider);
  
  // Check minter balance
  const minterBalance = await provider.getBalance(CONFIG.minterWallet.address);
  console.log(`💰 Minter MATIC balance: ${ethers.formatEther(minterBalance)} MATIC`);
  
  if (minterBalance === 0n) {
    console.error('\n❌ Minter wallet has no MATIC for gas fees!');
    console.error('   Get testnet MATIC from: https://faucet.polygon.technology/');
    process.exit(1);
  }
  
  // Connect to token contract
  const tokenContract = new ethers.Contract(
    CONFIG.tokenContractAddress,
    TOKEN_ABI,
    minterWallet
  );
  
  // Get token info
  console.log('\n📄 Token Information:\n');
  try {
    const name = await tokenContract.name();
    const symbol = await tokenContract.symbol();
    const decimals = await tokenContract.decimals();
    const totalSupply = await tokenContract.totalSupply();
    
    console.log(`   Name: ${name}`);
    console.log(`   Symbol: ${symbol}`);
    console.log(`   Decimals: ${decimals}`);
    console.log(`   Total Supply: ${ethers.formatUnits(totalSupply, decimals)}`);
  } catch (error) {
    console.error('   Could not fetch token info:', error);
  }
  
  // Check minter permissions
  console.log('\n🔐 Checking minter permissions...\n');
  const hasPermission = await checkMinterPermissions(
    tokenContract,
    CONFIG.minterWallet.address
  );
  
  if (!hasPermission) {
    console.error('\n❌ Minter does not have permission to mint tokens');
    console.error('   The minter must either be:');
    console.error('   1. The contract owner, OR');
    console.error('   2. Have the AGENT_ROLE');
    console.error('\n💡 Grant AGENT_ROLE using:');
    console.error(`   token.grantRole(AGENT_ROLE, "${CONFIG.minterWallet.address}")`);
    process.exit(1);
  }
  
  // Check KYC status for all recipients
  console.log('\n📋 Checking KYC status for recipients...\n');
  
  const decimals = await tokenContract.decimals();
  
  for (const mint of CONFIG.mintsToExecute) {
    const isVerified = await checkKYCStatus(tokenContract, mint.to);
    console.log(`${mint.to}:`);
    console.log(`   KYC Verified: ${isVerified ? '✅' : '❌'}`);
    console.log(`   Amount to mint: ${mint.amount}`);
    
    if (!isVerified) {
      console.error(`\n❌ Recipient ${mint.to} is not KYC verified!`);
      console.error('   Register them first using: npm run register-kyc');
      process.exit(1);
    }
    
    // Check current balance
    const balanceInfo = await getBalanceInfo(tokenContract, mint.to);
    console.log(`   Current balance: ${balanceInfo.balance}`);
    console.log(`   Frozen: ${balanceInfo.frozen}`);
    console.log(`   Unfrozen: ${balanceInfo.unfrozen}`);
    console.log('');
  }
  
  // Confirm minting
  console.log('═'.repeat(70));
  console.log('⚠️  You are about to mint tokens to:');
  CONFIG.mintsToExecute.forEach((mint, i) => {
    console.log(`   ${i + 1}. ${mint.to} → ${mint.amount} tokens`);
  });
  console.log('═'.repeat(70));
  console.log('');
  
  // Execute minting
  console.log('🚀 Starting minting process...\n');
  
  if (CONFIG.mintsToExecute.length === 1) {
    // Single mint
    const mint = CONFIG.mintsToExecute[0];
    const success = await mintTokens(
      tokenContract,
      mint.to,
      mint.amount,
      decimals
    );
    
    if (!success) {
      console.error('\n❌ Minting failed');
      process.exit(1);
    }
  } else {
    // Try batch mint
    try {
      const recipients = CONFIG.mintsToExecute.map(m => m.to);
      const amounts = CONFIG.mintsToExecute.map(m => 
        ethers.parseUnits(m.amount, decimals)
      );
      
      const success = await batchMintTokens(tokenContract, recipients, amounts);
      
      if (!success) {
        console.log('\n⚠️  Batch mint failed, falling back to individual mints...');
        
        for (const mint of CONFIG.mintsToExecute) {
          await mintTokens(tokenContract, mint.to, mint.amount, decimals);
          // Small delay between transactions
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      }
    } catch (error) {
      console.log('\n⚠️  Batch mint not available, using individual mints...');
      
      for (const mint of CONFIG.mintsToExecute) {
        await mintTokens(tokenContract, mint.to, mint.amount, decimals);
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
  }
  
  // Verify balances after minting
  console.log('\n✅ Minting complete! Verifying balances...\n');
  
  for (const mint of CONFIG.mintsToExecute) {
    const balanceInfo = await getBalanceInfo(tokenContract, mint.to);
    console.log(`${mint.to}:`);
    console.log(`   Balance: ${balanceInfo.balance} tokens`);
    console.log(`   Frozen: ${balanceInfo.frozen} tokens`);
    console.log(`   Unfrozen (transferable): ${balanceInfo.unfrozen} tokens`);
    
    // If tokens are frozen, offer to unfreeze
    if (parseFloat(balanceInfo.frozen) > 0) {
      console.log(`   ⚠️  ${balanceInfo.frozen} tokens are frozen`);
      console.log(`   💡 To unfreeze: token.unfreezePartialTokens("${mint.to}", amount)`);
    }
    
    console.log('');
  }
  
  // Get new total supply
  const newTotalSupply = await tokenContract.totalSupply();
  console.log(`📊 New Total Supply: ${ethers.formatUnits(newTotalSupply, decimals)}\n`);
  
  // Summary
  console.log('═'.repeat(70));
  console.log('🎉 TOKEN MINTING COMPLETE!');
  console.log('═'.repeat(70));
  console.log('\n💡 Next steps:');
  console.log('   1. Check balances: npm run test:balance');
  console.log('   2. Test transfers: npm run test:transfer');
  console.log('');
  
  console.log('🔍 View on PolygonScan:');
  console.log(`   Token: https://amoy.polygonscan.com/address/${CONFIG.tokenContractAddress}`);
  console.log('');
}

// Run the script
main()
  .then(() => {
    console.log('✅ Script completed successfully\n');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Script failed:', error);
    process.exit(1);
  });
