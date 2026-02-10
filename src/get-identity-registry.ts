#!/usr/bin/env ts-node
/**
 * Get Identity Registry Address from Token Contract
 * 
 * This script queries your ERC3643 token contract to get the Identity Registry address.
 * 
 * Usage:
 *   npx ts-node get-identity-registry.ts YOUR_TOKEN_ADDRESS
 */

import { ethers } from 'ethers';

const TOKEN_ABI = [
  'function identityRegistry() view returns (address)',
  'function compliance() view returns (address)',
  'function name() view returns (string)',
  'function symbol() view returns (string)',
  'function decimals() view returns (uint8)',
  'function totalSupply() view returns (uint256)',
];

async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    console.error('\n❌ Missing token contract address\n');
    console.error('Usage:');
    console.error('  npx ts-node get-identity-registry.ts TOKEN_CONTRACT_ADDRESS\n');
    console.error('Example:');
    console.error('  npx ts-node get-identity-registry.ts 0x1234567890123456789012345678901234567890\n');
    process.exit(1);
  }
  
  const tokenAddress = args[0];
  
  // Validate address
  if (!ethers.isAddress(tokenAddress)) {
    console.error(`\n❌ Invalid token contract address: ${tokenAddress}\n`);
    console.error('Expected: Valid Ethereum address (42 characters starting with 0x)\n');
    process.exit(1);
  }
  
  console.log('\n🔍 Fetching contract information...\n');
  console.log('━'.repeat(70));
  
  try {
    // Connect to Amoy
    const provider = new ethers.JsonRpcProvider('https://rpc-amoy.polygon.technology/');
    const tokenContract = new ethers.Contract(tokenAddress, TOKEN_ABI, provider);
    
    // Fetch contract info
    console.log('📄 Token Contract Information:\n');
    
    try {
      const name = await tokenContract.name();
      console.log(`   Name: ${name}`);
    } catch {
      console.log(`   Name: [Unable to fetch]`);
    }
    
    try {
      const symbol = await tokenContract.symbol();
      console.log(`   Symbol: ${symbol}`);
    } catch {
      console.log(`   Symbol: [Unable to fetch]`);
    }
    
    try {
      const decimals = await tokenContract.decimals();
      console.log(`   Decimals: ${decimals}`);
    } catch {
      console.log(`   Decimals: [Unable to fetch]`);
    }
    
    try {
      const totalSupply = await tokenContract.totalSupply();
      const decimals = await tokenContract.decimals();
      const formattedSupply = ethers.formatUnits(totalSupply, decimals);
      console.log(`   Total Supply: ${formattedSupply}`);
    } catch {
      console.log(`   Total Supply: [Unable to fetch]`);
    }
    
    console.log('\n━'.repeat(70));
    
    // Get Identity Registry
    console.log('\n🎯 ERC3643 Component Addresses:\n');
    
    const identityRegistryAddress = await tokenContract.identityRegistry();
    console.log(`   Identity Registry: ${identityRegistryAddress}`);
    
    const complianceAddress = await tokenContract.compliance();
    console.log(`   Compliance Module: ${complianceAddress}`);
    
    console.log('\n━'.repeat(70));
    
    // Show what to do next
    console.log('\n📋 Copy this to your register-kyc.ts:\n');
    console.log('```typescript');
    console.log('const CONFIG = {');
    console.log(`  identityRegistryAddress: '${identityRegistryAddress}',`);
    console.log('  // ... rest of config');
    console.log('};');
    console.log('```\n');
    
    console.log('🔗 View on PolygonScan:\n');
    console.log(`   Token Contract:       https://amoy.polygonscan.com/address/${tokenAddress}`);
    console.log(`   Identity Registry:    https://amoy.polygonscan.com/address/${identityRegistryAddress}`);
    console.log(`   Compliance Module:    https://amoy.polygonscan.com/address/${complianceAddress}`);
    console.log('');
    
    console.log('💡 Next steps:\n');
    console.log('   1. Update register-kyc.ts with the Identity Registry address above');
    console.log('   2. Add user addresses to register');
    console.log('   3. Run: npm run register-kyc');
    console.log('');
    
  } catch (error) {
    console.error('\n❌ Error fetching contract information:', error);
    
    if (error instanceof Error) {
      if (error.message.includes('could not detect network')) {
        console.error('\n   Network issue: Cannot connect to Amoy RPC');
        console.error('   Try again in a moment');
      } else if (error.message.includes('invalid address')) {
        console.error('\n   Invalid contract address format');
      } else if (error.message.includes('code=CALL_EXCEPTION')) {
        console.error('\n   Contract does not exist at this address or is not an ERC3643 token');
        console.error('   Verify the address on: https://amoy.polygonscan.com/address/' + tokenAddress);
      }
    }
    
    console.error('');
    process.exit(1);
  }
}

main().catch((error) => {
  console.error('\n❌ Fatal error:', error);
  process.exit(1);
});
