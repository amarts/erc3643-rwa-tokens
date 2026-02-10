#!/usr/bin/env ts-node
/**
 * Generate New Wallets for Testing
 * 
 * This script generates new random wallets for testing your ERC3643 implementation.
 * 
 * Usage:
 *   npx ts-node generate-wallets.ts
 *   npx ts-node generate-wallets.ts 5  (generate 5 wallets)
 */

import { ethers } from 'ethers';

interface GeneratedWallet {
  name: string;
  address: string;
  privateKey: string;
  mnemonic?: string;
}

function generateWallet(name: string, withMnemonic: boolean = true): GeneratedWallet {
  if (withMnemonic) {
    // Generate with mnemonic (can be used to recover wallet)
    const wallet = ethers.Wallet.createRandom();
    return {
      name,
      address: wallet.address,
      privateKey: wallet.privateKey,
      mnemonic: wallet.mnemonic?.phrase,
    };
  } else {
    // Generate without mnemonic
    const wallet = ethers.Wallet.createRandom();
    return {
      name,
      address: wallet.address,
      privateKey: wallet.privateKey,
    };
  }
}

async function checkBalance(address: string, provider: ethers.JsonRpcProvider): Promise<string> {
  try {
    const balance = await provider.getBalance(address);
    return ethers.formatEther(balance);
  } catch {
    return 'N/A';
  }
}

async function main() {
  const args = process.argv.slice(2);
  const count = args.length > 0 ? parseInt(args[0]) : 3;
  
  if (isNaN(count) || count < 1 || count > 20) {
    console.error('❌ Please provide a valid number between 1 and 20');
    process.exit(1);
  }
  
  console.log('\n🎲 Generating Test Wallets for ERC3643\n');
  console.log('━'.repeat(80));
  
  const walletNames = [
    'Property Owner',
    'Investor 1',
    'Investor 2',
    'Investor 3',
    'Investor 4',
    'Platform Admin',
    'Test User 1',
    'Test User 2',
    'Test User 3',
    'Test User 4',
    'Test User 5',
    'Test User 6',
    'Test User 7',
    'Test User 8',
    'Test User 9',
    'Test User 10',
  ];
  
  const wallets: GeneratedWallet[] = [];
  
  for (let i = 0; i < count; i++) {
    const name = walletNames[i] || `Wallet ${i + 1}`;
    const wallet = generateWallet(name, true);
    wallets.push(wallet);
  }
  
  // Check balances on Amoy
  console.log('🔍 Checking balances on Polygon Amoy testnet...\n');
  const provider = new ethers.JsonRpcProvider('https://rpc-amoy.polygon.technology/');
  
  // Display wallets
  console.log('📋 Generated Wallets:\n');
  
  for (const wallet of wallets) {
    const balance = await checkBalance(wallet.address, provider);
    
    console.log(`━`.repeat(80));
    console.log(`👤 ${wallet.name}`);
    console.log(`━`.repeat(80));
    console.log(`Address:      ${wallet.address}`);
    console.log(`Private Key:  ${wallet.privateKey}`);
    if (wallet.mnemonic) {
      console.log(`Mnemonic:     ${wallet.mnemonic}`);
    }
    console.log(`MATIC Balance: ${balance} MATIC`);
    console.log('');
  }
  
  // Generate code for test-token-transfers.ts
  console.log('\n📝 Copy this into your test-token-transfers.ts:\n');
  console.log('━'.repeat(80));
  console.log('```typescript');
  console.log('const TEST_USERS = {');
  
  wallets.forEach((wallet, index) => {
    const varName = wallet.name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .replace(/^(\d)/, '_$1'); // Handle names starting with numbers
    
    console.log(`  ${varName}: {`);
    console.log(`    address: '${wallet.address}',`);
    console.log(`    privateKey: '${wallet.privateKey}',`);
    console.log(`  },`);
  });
  
  console.log('};');
  console.log('```');
  console.log('━'.repeat(80));
  
  // Funding instructions
  console.log('\n💰 Next Steps:\n');
  console.log('1. Fund these wallets with testnet MATIC for gas fees:');
  console.log('   🔗 https://faucet.polygon.technology/');
  console.log('   Select "Polygon Amoy" and paste each address\n');
  
  console.log('2. Register these addresses in your Identity Registry contract');
  console.log('   to mark them as KYC-verified\n');
  
  console.log('3. Distribute tokens to test users for testing transfers\n');
  
  // Save to file option
  console.log('💾 Want to save these wallets to a file?\n');
  console.log('   Run: npx ts-node generate-wallets.ts > my-wallets.txt\n');
  
  // Security warning
  console.log('⚠️  SECURITY WARNING:\n');
  console.log('   • These are TEST wallets for Amoy testnet ONLY');
  console.log('   • NEVER use these private keys on mainnet');
  console.log('   • NEVER commit private keys to git');
  console.log('   • Store private keys securely (use .env files)');
  console.log('   • Add .env to your .gitignore');
  console.log('');
}

main().catch((error) => {
  console.error('\n❌ Error:', error);
  process.exit(1);
});
