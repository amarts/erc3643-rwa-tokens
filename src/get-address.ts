#!/usr/bin/env ts-node
/**
 * Get Ethereum Address from Private Key
 * 
 * Usage:
 *   npx ts-node get-address.ts 0x1234...
 *   OR
 *   npx ts-node get-address.ts
 *   (will prompt for private key)
 */

import { ethers } from 'ethers';
import * as readline from 'readline';

async function getAddressFromPrivateKey(privateKey: string): Promise<void> {
  try {
    // Clean up the private key input
    let cleanKey = privateKey.trim();
    
    // Add 0x prefix if missing
    if (!cleanKey.startsWith('0x')) {
      cleanKey = '0x' + cleanKey;
    }
    
    // Validate private key format
    if (cleanKey.length !== 66) {
      console.error('\n❌ Invalid private key length');
      console.error(`   Expected: 66 characters (0x + 64 hex digits)`);
      console.error(`   Got: ${cleanKey.length} characters`);
      console.error('\n💡 Example valid format: 0x1234567890abcdef...(64 hex chars total)');
      process.exit(1);
    }
    
    // Validate it's valid hex
    if (!/^0x[0-9a-fA-F]{64}$/.test(cleanKey)) {
      console.error('\n❌ Invalid private key format');
      console.error('   Private key must contain only hexadecimal characters (0-9, a-f)');
      process.exit(1);
    }
    
    // Create wallet from private key
    const wallet = new ethers.Wallet(cleanKey);
    
    // Display results
    console.log('\n✅ Successfully derived address from private key\n');
    console.log('━'.repeat(70));
    console.log('📍 Address:     ', wallet.address);
    console.log('🔑 Private Key: ', wallet.privateKey);
    console.log('━'.repeat(70));
    
    // Show how to use in configuration
    console.log('\n📋 Copy this into your test-token-transfers.ts:\n');
    console.log('```typescript');
    console.log('{');
    console.log(`  address: '${wallet.address}',`);
    console.log(`  privateKey: '${wallet.privateKey}',`);
    console.log('}');
    console.log('```\n');
    
    // Optionally check balance on Amoy
    console.log('🔍 Checking balance on Polygon Amoy testnet...\n');
    const provider = new ethers.JsonRpcProvider('https://rpc-amoy.polygon.technology/');
    
    try {
      const balance = await provider.getBalance(wallet.address);
      const balanceInMatic = ethers.formatEther(balance);
      
      console.log(`💰 MATIC Balance: ${balanceInMatic} MATIC`);
      
      if (parseFloat(balanceInMatic) === 0) {
        console.log('\n⚠️  This wallet has no MATIC for gas fees!');
        console.log('   Get testnet MATIC from: https://faucet.polygon.technology/');
        console.log('   Select "Polygon Amoy" and paste your address above');
      } else {
        console.log('✅ Wallet has MATIC for gas fees');
      }
    } catch (error) {
      console.log('⚠️  Could not check balance (RPC might be slow)');
    }
    
    console.log('');
    
  } catch (error) {
    console.error('\n❌ Error:', error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

// Main execution
async function main() {
  const args = process.argv.slice(2);
  
  if (args.length > 0) {
    // Private key provided as argument
    await getAddressFromPrivateKey(args[0]);
  } else {
    // Prompt for private key
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
    
    console.log('\n🔑 Get Address from Private Key\n');
    console.log('━'.repeat(70));
    
    rl.question('Enter private key (with or without 0x prefix): ', async (answer) => {
      rl.close();
      
      if (!answer || answer.trim() === '') {
        console.error('\n❌ No private key provided');
        process.exit(1);
      }
      
      await getAddressFromPrivateKey(answer);
    });
  }
}

main().catch((error) => {
  console.error('\n❌ Fatal error:', error);
  process.exit(1);
});
