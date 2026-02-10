#!/usr/bin/env ts-node
/**
 * Manage ERC3643 Contract Roles
 * 
 * This script allows you to grant or revoke roles in ERC3643 contracts.
 * Common roles:
 * - AGENT_ROLE: Can mint tokens, register identities, manage compliance
 * - COMPLIANCE_ROLE: Can manage compliance rules
 * - etc.
 * 
 * Prerequisites:
 * - You must be the contract owner to grant/revoke roles
 * - Owner wallet must have MATIC for gas
 * 
 * Usage:
 *   npx ts-node manage-roles.ts
 */

import { ethers } from 'ethers';

// ============================================================================
// CONFIGURATION
// ============================================================================

const CONFIG = {
  // Amoy Testnet RPC
  rpcUrl: 'https://rpc-amoy.polygon.technology/',
  
  // Contract to manage roles for
  // This can be: Token, IdentityRegistry, or Compliance contract
  contractAddress: '0xYourContractAddress', // UPDATE THIS
  
  // Owner wallet (must be contract owner)
  ownerWallet: {
    address: '0xOwnerAddress',      // UPDATE THIS
    privateKey: '0xOwnerPrivateKey', // UPDATE THIS
  },
  
  // Role operations to perform
  operations: [
    {
      action: 'grant',              // 'grant' or 'revoke'
      role: 'AGENT_ROLE',           // Role name
      account: '0xAccountAddress',  // Address to grant/revoke role
    },
    // Add more operations as needed
    // {
    //   action: 'grant',
    //   role: 'AGENT_ROLE',
    //   account: '0xAnotherAddress',
    // },
  ],
  
  chainId: 80002,
};

// ============================================================================
// ROLE DEFINITIONS
// ============================================================================

// Common ERC3643 roles
const ROLES = {
  // Default admin role (owner has this)
  DEFAULT_ADMIN_ROLE: '0x0000000000000000000000000000000000000000000000000000000000000000',
  
  // Agent role - can mint, register identities, manage compliance
  AGENT_ROLE: ethers.keccak256(ethers.toUtf8Bytes('AGENT_ROLE')),
  
  // Token agent role (some implementations)
  TOKEN_AGENT_ROLE: ethers.keccak256(ethers.toUtf8Bytes('TOKEN_AGENT_ROLE')),
  
  // Compliance role
  COMPLIANCE_ROLE: ethers.keccak256(ethers.toUtf8Bytes('COMPLIANCE_ROLE')),
  
  // Owner role (some implementations)
  OWNER_ROLE: ethers.keccak256(ethers.toUtf8Bytes('OWNER_ROLE')),
};

// ============================================================================
// CONTRACT ABI
// ============================================================================

const ACCESS_CONTROL_ABI = [
  // Role management
  'function grantRole(bytes32 role, address account) returns (bool)',
  'function revokeRole(bytes32 role, address account) returns (bool)',
  'function renounceRole(bytes32 role, address account) returns (bool)',
  
  // Role queries
  'function hasRole(bytes32 role, address account) view returns (bool)',
  'function getRoleAdmin(bytes32 role) view returns (bytes32)',
  'function getRoleMemberCount(bytes32 role) view returns (uint256)',
  'function getRoleMember(bytes32 role, uint256 index) view returns (address)',
  
  // Owner
  'function owner() view returns (address)',
  
  // Contract info
  'function name() view returns (string)',
  'function symbol() view returns (string)',
];

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Get role hash from role name
 */
function getRoleHash(roleName: string): string {
  if (roleName in ROLES) {
    return ROLES[roleName as keyof typeof ROLES];
  }
  
  // If not a known role, try to keccak256 it
  if (roleName.startsWith('0x')) {
    return roleName; // Already a hash
  }
  
  return ethers.keccak256(ethers.toUtf8Bytes(roleName));
}

/**
 * Get role name from hash (for display)
 */
function getRoleName(roleHash: string): string {
  for (const [name, hash] of Object.entries(ROLES)) {
    if (hash.toLowerCase() === roleHash.toLowerCase()) {
      return name;
    }
  }
  return roleHash; // Return hash if not found
}

/**
 * Check if address has a role
 */
async function checkRole(
  contract: ethers.Contract,
  role: string,
  account: string
): Promise<boolean> {
  try {
    const roleHash = getRoleHash(role);
    const hasRole = await contract.hasRole(roleHash, account);
    return hasRole;
  } catch (error) {
    console.error(`Error checking role:`, error);
    return false;
  }
}

/**
 * Get all members of a role
 */
async function getRoleMembers(
  contract: ethers.Contract,
  role: string
): Promise<string[]> {
  try {
    const roleHash = getRoleHash(role);
    const count = await contract.getRoleMemberCount(roleHash);
    
    const members: string[] = [];
    for (let i = 0; i < count; i++) {
      const member = await contract.getRoleMember(roleHash, i);
      members.push(member);
    }
    
    return members;
  } catch (error) {
    // Role member enumeration might not be supported
    return [];
  }
}

/**
 * Grant a role to an account
 */
async function grantRole(
  contract: ethers.Contract,
  role: string,
  account: string
): Promise<boolean> {
  try {
    const roleHash = getRoleHash(role);
    const roleName = getRoleName(roleHash);
    
    console.log(`\n🔄 Granting ${roleName} to ${account}...`);
    
    // Check if already has role
    const hasRole = await contract.hasRole(roleHash, account);
    if (hasRole) {
      console.log(`   ℹ️  Account already has this role`);
      return true;
    }
    
    const tx = await contract.grantRole(roleHash, account);
    
    console.log(`   ⏳ Transaction submitted: ${tx.hash}`);
    console.log(`   Waiting for confirmation...`);
    
    const receipt = await tx.wait();
    
    console.log(`   ✅ Role granted successfully!`);
    console.log(`   Block: ${receipt.blockNumber}`);
    console.log(`   Gas used: ${receipt.gasUsed.toString()}`);
    
    return true;
  } catch (error) {
    console.error(`   ❌ Failed to grant role:`, error);
    if (error instanceof Error) {
      console.error(`   Error: ${error.message}`);
    }
    return false;
  }
}

/**
 * Revoke a role from an account
 */
async function revokeRole(
  contract: ethers.Contract,
  role: string,
  account: string
): Promise<boolean> {
  try {
    const roleHash = getRoleHash(role);
    const roleName = getRoleName(roleHash);
    
    console.log(`\n🔄 Revoking ${roleName} from ${account}...`);
    
    // Check if has role
    const hasRole = await contract.hasRole(roleHash, account);
    if (!hasRole) {
      console.log(`   ℹ️  Account doesn't have this role`);
      return true;
    }
    
    const tx = await contract.revokeRole(roleHash, account);
    
    console.log(`   ⏳ Transaction submitted: ${tx.hash}`);
    console.log(`   Waiting for confirmation...`);
    
    const receipt = await tx.wait();
    
    console.log(`   ✅ Role revoked successfully!`);
    console.log(`   Block: ${receipt.blockNumber}`);
    console.log(`   Gas used: ${receipt.gasUsed.toString()}`);
    
    return true;
  } catch (error) {
    console.error(`   ❌ Failed to revoke role:`, error);
    if (error instanceof Error) {
      console.error(`   Error: ${error.message}`);
    }
    return false;
  }
}

/**
 * Display current role assignments
 */
async function displayRoles(
  contract: ethers.Contract,
  addresses: string[]
): Promise<void> {
  console.log('\n📋 Current Role Assignments:\n');
  
  for (const address of addresses) {
    console.log(`${address}:`);
    
    let hasAnyRole = false;
    
    for (const [roleName, roleHash] of Object.entries(ROLES)) {
      try {
        const hasRole = await contract.hasRole(roleHash, address);
        if (hasRole) {
          console.log(`   ✅ ${roleName}`);
          hasAnyRole = true;
        }
      } catch (error) {
        // Skip if role check fails
      }
    }
    
    if (!hasAnyRole) {
      console.log(`   ❌ No roles assigned`);
    }
    
    console.log('');
  }
}

// ============================================================================
// MAIN SCRIPT
// ============================================================================

async function main() {
  console.log('\n╔═══════════════════════════════════════════════════════════════════╗');
  console.log('║              ERC3643 ROLE MANAGEMENT SCRIPT                       ║');
  console.log('╚═══════════════════════════════════════════════════════════════════╝\n');
  
  // Validate configuration
  console.log('🔍 Validating configuration...\n');
  
  if (!ethers.isAddress(CONFIG.contractAddress)) {
    console.error('❌ Invalid contract address');
    process.exit(1);
  }
  
  if (!ethers.isAddress(CONFIG.ownerWallet.address)) {
    console.error('❌ Invalid owner wallet address');
    process.exit(1);
  }
  
  for (const op of CONFIG.operations) {
    if (!ethers.isAddress(op.account)) {
      console.error(`❌ Invalid account address: ${op.account}`);
      process.exit(1);
    }
    
    if (!['grant', 'revoke'].includes(op.action)) {
      console.error(`❌ Invalid action: ${op.action} (must be 'grant' or 'revoke')`);
      process.exit(1);
    }
  }
  
  console.log('✅ Configuration is valid\n');
  
  // Display available roles
  console.log('📚 Available Roles:\n');
  for (const [name, hash] of Object.entries(ROLES)) {
    console.log(`   ${name}:`);
    console.log(`   ${hash}`);
    console.log('');
  }
  
  // Connect to network
  console.log('🌐 Connecting to Polygon Amoy...\n');
  const provider = new ethers.JsonRpcProvider(CONFIG.rpcUrl);
  const ownerWallet = new ethers.Wallet(CONFIG.ownerWallet.privateKey, provider);
  
  // Check owner balance
  const ownerBalance = await provider.getBalance(CONFIG.ownerWallet.address);
  console.log(`💰 Owner MATIC balance: ${ethers.formatEther(ownerBalance)} MATIC`);
  
  if (ownerBalance === 0n) {
    console.error('\n❌ Owner wallet has no MATIC for gas fees!');
    console.error('   Get testnet MATIC from: https://faucet.polygon.technology/');
    process.exit(1);
  }
  
  // Connect to contract
  const contract = new ethers.Contract(
    CONFIG.contractAddress,
    ACCESS_CONTROL_ABI,
    ownerWallet
  );
  
  // Get contract info
  console.log('\n📄 Contract Information:\n');
  try {
    const contractOwner = await contract.owner();
    console.log(`   Owner: ${contractOwner}`);
    
    if (contractOwner.toLowerCase() !== CONFIG.ownerWallet.address.toLowerCase()) {
      console.error('\n⚠️  WARNING: Your wallet is not the contract owner!');
      console.error(`   Contract owner: ${contractOwner}`);
      console.error(`   Your wallet: ${CONFIG.ownerWallet.address}`);
      console.error('\n   You may not have permission to manage roles.');
    }
    
    try {
      const name = await contract.name();
      console.log(`   Name: ${name}`);
    } catch {
      // Name might not exist
    }
    
    try {
      const symbol = await contract.symbol();
      console.log(`   Symbol: ${symbol}`);
    } catch {
      // Symbol might not exist
    }
  } catch (error) {
    console.log('   Could not fetch contract info');
  }
  
  // Get all unique addresses from operations
  const addresses = Array.from(
    new Set([
      CONFIG.ownerWallet.address,
      ...CONFIG.operations.map(op => op.account)
    ])
  );
  
  // Display current roles BEFORE operations
  await displayRoles(contract, addresses);
  
  // Confirm operations
  if (CONFIG.operations.length > 0) {
    console.log('═'.repeat(70));
    console.log('⚠️  You are about to perform the following operations:');
    console.log('');
    
    CONFIG.operations.forEach((op, i) => {
      const roleHash = getRoleHash(op.role);
      const roleName = getRoleName(roleHash);
      console.log(`   ${i + 1}. ${op.action.toUpperCase()} ${roleName}`);
      console.log(`      Account: ${op.account}`);
      console.log('');
    });
    
    console.log('═'.repeat(70));
    console.log('');
  } else {
    console.log('ℹ️  No operations configured. Update CONFIG.operations to manage roles.\n');
    console.log('💡 Next steps:');
    console.log('   1. Edit manage-roles.ts');
    console.log('   2. Add operations to CONFIG.operations');
    console.log('   3. Run: npm run manage-roles');
    console.log('');
    process.exit(0);
  }
  
  // Execute operations
  console.log('🚀 Executing role operations...\n');
  
  const results = [];
  
  for (const op of CONFIG.operations) {
    let success = false;
    
    if (op.action === 'grant') {
      success = await grantRole(contract, op.role, op.account);
    } else if (op.action === 'revoke') {
      success = await revokeRole(contract, op.role, op.account);
    }
    
    results.push({ ...op, success });
    
    // Small delay between operations
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  
  // Display results summary
  console.log('\n📊 Operation Results:\n');
  
  results.forEach((result, i) => {
    const roleHash = getRoleHash(result.role);
    const roleName = getRoleName(roleHash);
    const status = result.success ? '✅' : '❌';
    
    console.log(`   ${i + 1}. ${status} ${result.action.toUpperCase()} ${roleName}`);
    console.log(`      Account: ${result.account}`);
    console.log('');
  });
  
  // Display roles AFTER operations
  await displayRoles(contract, addresses);
  
  // Summary
  const successful = results.filter(r => r.success).length;
  const failed = results.filter(r => !r.success).length;
  
  console.log('═'.repeat(70));
  console.log('🎉 ROLE MANAGEMENT COMPLETE!');
  console.log('═'.repeat(70));
  console.log(`   Total operations: ${results.length}`);
  console.log(`   Successful: ${successful}`);
  console.log(`   Failed: ${failed}`);
  console.log('');
  
  console.log('🔍 View on PolygonScan:');
  console.log(`   Contract: https://amoy.polygonscan.com/address/${CONFIG.contractAddress}`);
  console.log('');
  
  console.log('💡 Role Capabilities:\n');
  console.log('   AGENT_ROLE can:');
  console.log('   • Mint tokens');
  console.log('   • Register identities (KYC)');
  console.log('   • Manage compliance rules');
  console.log('   • Freeze/unfreeze tokens');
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
