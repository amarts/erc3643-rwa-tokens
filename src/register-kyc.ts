#!/usr/bin/env ts-node
/**
 * Register Users as KYC Verified
 * 
 * This script registers user addresses in the Identity Registry contract
 * and marks them as KYC verified.
 * 
 * Prerequisites:
 * - You need the Identity Registry contract address
 * - You need an admin wallet that has permission to register identities
 * - The admin must be either the owner or have AGENT_ROLE in the registry
 * 
 * Usage:
 *   npx ts-node register-kyc.ts
 */

import { ethers } from 'ethers';

// ============================================================================
// CONFIGURATION
// ============================================================================

const CONFIG = {
  // Amoy Testnet RPC
  rpcUrl: 'https://rpc-amoy.polygon.technology/',
  
  // Your Identity Registry contract address
  // Find this by calling token.identityRegistry() or from your deployment
  identityRegistryAddress: '0x1635B6c6bcFD75d55F2F24fEA9ce035880Df87A5',

  // Admin wallet (must have AGENT_ROLE or be owner)
  adminWallet: {
    address: '0xAdminAddress', // UPDATE THIS
    privateKey: '0xAdminPrivateKey', // UPDATE THIS - Store securely in production!
  },
  
  // Users to register as KYC verified
  usersToRegister: [
    '0xAdminAddress',
    '0x8503d808E4B8C424968085fdAa8c43e05192b434', // UPDATE THESE
    '0x6ca788bA8A8a4ef64DbAD59139Fa49FF3BA1E0eB',
  ],
  
  chainId: 80002,
};

// ============================================================================
// CONTRACT ABIs
// ============================================================================

// Minimal Identity Registry ABI
const IDENTITY_REGISTRY_ABI = [
  // Check functions
  'function isVerified(address userAddress) view returns (bool)',
  'function identity(address userAddress) view returns (address)',
  
  // Registration functions
  'function registerIdentity(address userAddress, address identity, uint16 country) returns (bool)',
  'function batchRegisterIdentity(address[] calldata userAddresses, address[] calldata identities, uint16[] calldata countries) returns (bool)',
  
  // Admin functions
  'function owner() view returns (address)',
  'function hasRole(bytes32 role, address account) view returns (bool)',
];

// Minimal Identity ABI (ONCHAINID)
const IDENTITY_ABI = [
  'function addKey(bytes32 key, uint256 purpose, uint256 keyType) returns (bool)',
];

// AGENT_ROLE hash
const AGENT_ROLE = ethers.keccak256(ethers.toUtf8Bytes('AGENT_ROLE'));

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Check if admin has permission to register identities
 */
async function checkAdminPermissions(
  registryContract: ethers.Contract,
  adminAddress: string
): Promise<boolean> {
  try {
    // Check if admin is owner
    const owner = await registryContract.owner();
    if (owner.toLowerCase() === adminAddress.toLowerCase()) {
      console.log('✅ Admin is the contract owner');
      return true;
    }
    
    // Check if admin has AGENT_ROLE
    const hasAgentRole = await registryContract.hasRole(AGENT_ROLE, adminAddress);
    if (hasAgentRole) {
      console.log('✅ Admin has AGENT_ROLE');
      return true;
    }
    
    console.error('❌ Admin does not have permissions');
    console.error(`   Admin address: ${adminAddress}`);
    console.error(`   Contract owner: ${owner}`);
    console.error('   Missing AGENT_ROLE');
    return false;
  } catch (error) {
    console.error('Error checking admin permissions:', error);
    return false;
  }
}

/**
 * Check if user is already registered
 */
async function checkIfRegistered(
  registryContract: ethers.Contract,
  userAddress: string
): Promise<{ registered: boolean; verified: boolean; identityAddress?: string }> {
  try {
    const identityAddress = await registryContract.identity(userAddress);
    const isVerified = await registryContract.isVerified(userAddress);
    
    const isRegistered = identityAddress !== ethers.ZeroAddress;
    
    return {
      registered: isRegistered,
      verified: isVerified,
      identityAddress: isRegistered ? identityAddress : undefined,
    };
  } catch (error) {
    console.error(`Error checking registration for ${userAddress}:`, error);
    return { registered: false, verified: false };
  }
}

/**
 * Deploy a minimal Identity contract for a user
 * (Simple version - in production you'd deploy proper ONCHAINID)
 */
async function deployIdentityContract(
  wallet: ethers.Wallet,
  userAddress: string
): Promise<string> {
  console.log(`   📄 Deploying Identity contract for ${userAddress}...`);
  
  // For testing, we can use a minimal identity implementation
  // In production, you should use the proper T-REX Identity contract
  
  // Simple Identity contract bytecode (minimal implementation)
  // This is a placeholder - ideally deploy proper ONCHAINID contract
  const identityBytecode = '0x608060405234801561001057600080fd5b50600080546001600160a01b031916331790556101cd806100326000396000f3fe608060405234801561001057600080fd5b50600436106100365760003560e01c80638da5cb5b1461003b578063f2fde38b1461005f575b600080fd5b610043610072565b6040516001600160a01b03909116815260200160405180910390f35b61007061006d366004610183565b50565b005b6000546001600160a01b031681565b634e487b7160e01b600052604160045260246000fd5b600060208083850312156100a857600080fd5b823567ffffffffffffffff808211156100c057600080fd5b818501915085601f8301126100d457600080fd5b8135818111156100e6576100e6610081565b604051601f8201601f19908116603f0116810190838211818310171561010e5761010e610081565b81604052828152888684870101111561012657600080fd5b82868601848301376000928101909301929092525095945050505050565b80356001600160a01b038116811461015b57600080fd5b919050565b60006020828403121561017257600080fd5b61017b82610144565b9392505050565b60006020828403121561019457600080fd5b5035919050565b6000602082840312156101ad57600080fd5b61017b82610144565b60006020828403121561017257600080fd5b600080fd5b';
  
  // For now, we'll return a deterministic address based on user address
  // In production, actually deploy the identity contract
  const salt = ethers.keccak256(ethers.toUtf8Bytes(userAddress));
  const identityAddress = ethers.getCreate2Address(
    wallet.address,
    salt,
    ethers.keccak256(identityBytecode)
  );
  
  console.log(`   📍 Identity contract would be at: ${identityAddress}`);
  console.log(`   ⚠️  Using user address as identity for testing`);
  
  // For testing purposes, return the user's own address as their identity
  // In production, deploy actual ONCHAINID contract
  return userAddress;
}

/**
 * Register a single user in the Identity Registry
 */
async function registerUser(
  registryContract: ethers.Contract,
  userAddress: string,
  identityAddress: string,
  country: number = 0 // 0 = default country code
): Promise<boolean> {
  try {
    console.log(`\n🔄 Registering ${userAddress}...`);
    console.log(`   Identity: ${identityAddress}`);
    console.log(`   Country: ${country}`);
    
    // Call registerIdentity
    const tx = await registryContract.registerIdentity(
      userAddress,
      identityAddress,
      country
    );
    
    console.log(`   ⏳ Transaction submitted: ${tx.hash}`);
    console.log(`   Waiting for confirmation...`);
    
    const receipt = await tx.wait();
    
    console.log(`   ✅ Registered successfully!`);
    console.log(`   Block: ${receipt.blockNumber}`);
    console.log(`   Gas used: ${receipt.gasUsed.toString()}`);
    
    return true;
  } catch (error) {
    console.error(`   ❌ Registration failed:`, error);
    if (error instanceof Error) {
      console.error(`   Error: ${error.message}`);
    }
    return false;
  }
}

/**
 * Register multiple users in batch
 */
async function batchRegisterUsers(
  registryContract: ethers.Contract,
  userAddresses: string[],
  identityAddresses: string[],
  countries: number[]
): Promise<boolean> {
  try {
    console.log(`\n🔄 Batch registering ${userAddresses.length} users...`);
    
    const tx = await registryContract.batchRegisterIdentity(
      userAddresses,
      identityAddresses,
      countries
    );
    
    console.log(`   ⏳ Transaction submitted: ${tx.hash}`);
    console.log(`   Waiting for confirmation...`);
    
    const receipt = await tx.wait();
    
    console.log(`   ✅ Batch registration successful!`);
    console.log(`   Block: ${receipt.blockNumber}`);
    console.log(`   Gas used: ${receipt.gasUsed.toString()}`);
    
    return true;
  } catch (error) {
    console.error(`   ❌ Batch registration failed:`, error);
    if (error instanceof Error) {
      console.error(`   Error: ${error.message}`);
    }
    return false;
  }
}

// ============================================================================
// MAIN SCRIPT
// ============================================================================

async function main() {
  console.log('\n╔═══════════════════════════════════════════════════════════════════╗');
  console.log('║              ERC3643 KYC REGISTRATION SCRIPT                      ║');
  console.log('╚═══════════════════════════════════════════════════════════════════╝\n');
  
  // Validate configuration
  console.log('🔍 Validating configuration...\n');
  
  if (!ethers.isAddress(CONFIG.identityRegistryAddress)) {
    console.error('❌ Invalid Identity Registry address');
    console.error('   Update CONFIG.identityRegistryAddress in this script');
    process.exit(1);
  }
  
  if (!ethers.isAddress(CONFIG.adminWallet.address)) {
    console.error('❌ Invalid admin wallet address');
    console.error('   Update CONFIG.adminWallet.address in this script');
    process.exit(1);
  }
  
  for (const userAddress of CONFIG.usersToRegister) {
    if (!ethers.isAddress(userAddress)) {
      console.error(`❌ Invalid user address: ${userAddress}`);
      process.exit(1);
    }
  }
  
  console.log('✅ Configuration is valid\n');
  
  // Connect to network
  console.log('🌐 Connecting to Polygon Amoy...\n');
  const provider = new ethers.JsonRpcProvider(CONFIG.rpcUrl);
  const adminWallet = new ethers.Wallet(CONFIG.adminWallet.privateKey, provider);
  
  // Check admin balance
  const adminBalance = await provider.getBalance(CONFIG.adminWallet.address);
  console.log(`💰 Admin MATIC balance: ${ethers.formatEther(adminBalance)} MATIC`);
  
  if (adminBalance === 0n) {
    console.error('\n❌ Admin wallet has no MATIC for gas fees!');
    console.error('   Get testnet MATIC from: https://faucet.polygon.technology/');
    process.exit(1);
  }
  
  // Connect to Identity Registry
  const registryContract = new ethers.Contract(
    CONFIG.identityRegistryAddress,
    IDENTITY_REGISTRY_ABI,
    adminWallet
  );
  
  // Check admin permissions
  console.log('\n🔐 Checking admin permissions...\n');
  const hasPermission = await checkAdminPermissions(
    registryContract,
    CONFIG.adminWallet.address
  );
  
  if (!hasPermission) {
    console.error('\n❌ Admin does not have permission to register identities');
    console.error('   The admin must either be:');
    console.error('   1. The contract owner, OR');
    console.error('   2. Have the AGENT_ROLE');
    console.error('\n💡 Grant AGENT_ROLE using:');
    console.error(`   identityRegistry.grantRole(AGENT_ROLE, "${CONFIG.adminWallet.address}")`);
    process.exit(1);
  }
  
  // Check current registration status
  console.log('\n📋 Checking current registration status...\n');
  const statusChecks = await Promise.all(
    CONFIG.usersToRegister.map(async (userAddress) => {
      const status = await checkIfRegistered(registryContract, userAddress);
      console.log(`${userAddress}:`);
      console.log(`   Registered: ${status.registered ? '✅' : '❌'}`);
      console.log(`   Verified: ${status.verified ? '✅' : '❌'}`);
      if (status.identityAddress) {
        console.log(`   Identity: ${status.identityAddress}`);
      }
      console.log('');
      return { userAddress, ...status };
    })
  );
  
  // Filter users that need registration
  const usersNeedingRegistration = statusChecks
    .filter(status => !status.registered)
    .map(status => status.userAddress);
  
  if (usersNeedingRegistration.length === 0) {
    console.log('✅ All users are already registered!');
    console.log('\n💡 Re-run KYC check test:');
    console.log('   npm run test:kyc');
    process.exit(0);
  }
  
  console.log(`📝 ${usersNeedingRegistration.length} user(s) need registration\n`);
  
  // Ask for confirmation
  console.log('═'.repeat(70));
  console.log('⚠️  You are about to register the following users:');
  usersNeedingRegistration.forEach((addr, i) => {
    console.log(`   ${i + 1}. ${addr}`);
  });
  console.log('═'.repeat(70));
  console.log('');
  
  // Register users
  console.log('🚀 Starting registration process...\n');
  
  const identityAddresses: string[] = [];
  const countries: number[] = [];
  
  // Prepare identity addresses (for testing, use user address as identity)
  for (const userAddress of usersNeedingRegistration) {
    // In production, deploy actual ONCHAINID contract here
    const identityAddress = await deployIdentityContract(adminWallet, userAddress);
    identityAddresses.push(identityAddress);
    countries.push(0); // Country code (0 = default)
  }
  
  // Choose registration method based on number of users
  if (usersNeedingRegistration.length === 1) {
    // Single registration
    const success = await registerUser(
      registryContract,
      usersNeedingRegistration[0],
      identityAddresses[0],
      countries[0]
    );
    
    if (!success) {
      console.error('\n❌ Registration failed');
      process.exit(1);
    }
  } else {
    // Batch registration
    const success = await batchRegisterUsers(
      registryContract,
      usersNeedingRegistration,
      identityAddresses,
      countries
    );
    
    if (!success) {
      console.error('\n❌ Batch registration failed');
      process.exit(1);
    }
  }
  
  // Verify registration
  console.log('\n✅ Registration complete! Verifying...\n');
  
  for (const userAddress of usersNeedingRegistration) {
    const status = await checkIfRegistered(registryContract, userAddress);
    console.log(`${userAddress}:`);
    console.log(`   Registered: ${status.registered ? '✅' : '❌'}`);
    console.log(`   Verified: ${status.verified ? '✅' : '❌'}`);
    console.log('');
  }
  
  // Summary
  console.log('\n' + '═'.repeat(70));
  console.log('🎉 KYC REGISTRATION COMPLETE!');
  console.log('═'.repeat(70));
  console.log('\n💡 Next steps:');
  console.log('   1. Run KYC check: npm run test:kyc');
  console.log('   2. Check balances: npm run test:balance');
  console.log('   3. Test transfers: npm run test:transfer');
  console.log('');
  
  // Show explorer links
  console.log('🔍 View on PolygonScan Amoy:');
  console.log(`   Registry: https://amoy.polygonscan.com/address/${CONFIG.identityRegistryAddress}`);
  usersNeedingRegistration.forEach(addr => {
    console.log(`   User: https://amoy.polygonscan.com/address/${addr}`);
  });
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
