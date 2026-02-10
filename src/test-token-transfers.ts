/**
 * ERC3643 Token Transfer Test Script
 * 
 * This test script demonstrates:
 * 1. Whole token transfers between KYC-verified users
 * 2. Fractional token transfers for real estate ownership
 * 3. Batch transfers to multiple recipients
 * 4. Compliance and KYC verification checks
 * 5. Error handling for non-KYC users
 * 
 * HOW TO RUN:
 * 1. Install dependencies: npm install ethers
 * 2. Update the configuration section below with your contract addresses
 * 3. Run: npx ts-node test-token-transfers.ts
 * 
 * IMPORTANT:
 * - This script uses backend-stored private keys (no browser wallet)
 * - All test users should be KYC-verified in your Identity Registry
 * - Make sure sender has sufficient token balance before running
 */

import {
  createWalletFromPrivateKey,
  isUserKYCVerified,
  checkTransferCompliance,
  getTokenBalance,
  transferTokens,
  transferFractionalTokens,
  batchTransferTokens,
  estimateTransferGas,
} from './erc3643-transfer-utils';

// ============================================================================
// CONFIGURATION - UPDATE THESE VALUES
// ============================================================================

const CONFIG = {
  // Amoy Testnet RPC
  rpcUrl: 'https://rpc-amoy.polygon.technology/',
  
  // Your deployed ERC3643 token contract address
  tokenContractAddress: '0x53b8838A1763314159f36b06fa8F5Dc650ECe304', // UPDATE THIS BASED ON DEPLOYMENT
  identityRegistryAddress: '0x1635B6c6bcFD75d55F2F24fEA9ce035880Df87A5', //UPDATE THIS BASED ON DEPLOYMENT
  // Amoy testnet chain ID
  chainId: 80002,
};

// Test User Wallets (generated and stored by your backend)
// In production, fetch these from your secure database
const TEST_USERS = {
  // Property owner/seller
  owner: {
    address: '0xAdminAddress', // UPDATE THIS
    privateKey: '0xAdminPrivateKey', // UPDATE THIS - Store securely in production!
  },
  
  investor1: {
    address: '0x8503d808E4B8C424968085fdAa8c43e05192b434',
    privateKey: '0xd5e5b5bef088fd1caacf03770789b3fcdf85506b5f02252cc049a8fec0ce1c45',
  },
  investor2: {
    address: '0x6ca788bA8A8a4ef64DbAD59139Fa49FF3BA1E0eB',
    privateKey: '0xb75536017ae6f43ffaf3aad8b4cc19f24c126fef4b3a6231cbffcf26963a7de4',
  },
  nonKycUser: {
    address: '0x2B5AD5c4795c026514f8317c7a215E218DcCD6cF',
    privateKey: '0x0000000000000000000000000000000000000000000000000000000000000002',
  },
};

// ============================================================================
// TEST SCENARIOS
// ============================================================================

/**
 * Test 1: Verify KYC Status for All Users
 * 
 * This test checks which users are KYC-verified.
 * In your UI, you can use this to show verification badges or restrict actions.
 */
async function testKYCVerification() {
  console.log('\n' + '='.repeat(80));
  console.log('TEST 1: KYC VERIFICATION STATUS');
  console.log('='.repeat(80));
  
  try {
    const users = Object.entries(TEST_USERS);
    
    for (const [name, wallet] of users) {
      const isVerified = await isUserKYCVerified(
        CONFIG,
        CONFIG.tokenContractAddress,
        wallet.address
      );
      
      console.log(`\n${name.toUpperCase()}: ${wallet.address}`);
      console.log(`   KYC Status: ${isVerified ? '✅ VERIFIED' : '❌ NOT VERIFIED'}`);
    }
    
    console.log('\n✅ KYC verification test completed\n');
  } catch (error) {
    console.error('\n❌ KYC verification test failed:', error instanceof Error ? error.message : String(error));
  }
}

/**
 * Test 2: Check Token Balances
 * 
 * In your UI, display these balances before allowing transfers.
 */
async function testCheckBalances() {
  console.log('\n' + '='.repeat(80));
  console.log('TEST 2: TOKEN BALANCES');
  console.log('='.repeat(80));
  
  try {
    const users = Object.entries(TEST_USERS);
    
    for (const [name, wallet] of users) {
      const balance = await getTokenBalance(
        CONFIG,
        CONFIG.tokenContractAddress,
        wallet.address
      );
      
      console.log(`\n${name.toUpperCase()}: ${wallet.address}`);
      console.log(`   Balance: ${balance} tokens`);
    }
    
    console.log('\n✅ Balance check completed\n');
  } catch (error) {
    console.error('\n❌ Balance check failed:', error instanceof Error ? error.message : String(error));
  }
}

/**
 * Test 3: Transfer Whole Tokens Between KYC Users
 * 
 * Example: Owner transfers 100 tokens to Investor 1
 * 
 * INTEGRATION: Use this pattern when users buy/sell whole property units
 */
async function testWholeTokenTransfer() {
  console.log('\n' + '='.repeat(80));
  console.log('TEST 3: WHOLE TOKEN TRANSFER (KYC → KYC)');
  console.log('='.repeat(80));
  
  try {
    const sender = TEST_USERS.owner;
    const recipient = TEST_USERS.investor1.address;
    const amount = '100'; // 100 whole tokens
    
    // Check balances before transfer
    console.log('\n📊 Balances BEFORE transfer:');
    const senderBalanceBefore = await getTokenBalance(
      CONFIG,
      CONFIG.tokenContractAddress,
      sender.address
    );
    const recipientBalanceBefore = await getTokenBalance(
      CONFIG,
      CONFIG.tokenContractAddress,
      recipient
    );
    console.log(`   Sender: ${senderBalanceBefore} tokens`);
    console.log(`   Recipient: ${recipientBalanceBefore} tokens`);
    
    // Estimate gas cost
    console.log('\n⛽ Estimating transaction cost...');
    const gasCost = await estimateTransferGas(CONFIG, sender, recipient, amount);
    console.log(`   Estimated: ${gasCost} MATIC`);
    
    // Execute transfer
    const result = await transferTokens(CONFIG, sender, recipient, amount);
    
    if (result.success) {
      // Check balances after transfer
      console.log('\n📊 Balances AFTER transfer:');
      const senderBalanceAfter = await getTokenBalance(
        CONFIG,
        CONFIG.tokenContractAddress,
        sender.address
      );
      const recipientBalanceAfter = await getTokenBalance(
        CONFIG,
        CONFIG.tokenContractAddress,
        recipient
      );
      console.log(`   Sender: ${senderBalanceAfter} tokens`);
      console.log(`   Recipient: ${recipientBalanceAfter} tokens`);
      
      console.log('\n✅ Whole token transfer test PASSED\n');
      
      // In your application, save this to database:
      console.log('\n💾 Save to your database:');
      console.log({
        transactionHash: result.transactionHash,
        blockNumber: result.blockNumber,
        from: sender.address,
        to: recipient,
        amount: amount,
        timestamp: new Date().toISOString(),
      });
    } else {
      console.log('\n❌ Whole token transfer test FAILED');
      console.log(`   Error: ${result.error}`);
    }
  } catch (error) {
    console.error('\n❌ Whole token transfer test failed:', error instanceof Error ? error.message : String(error));
  }
}

/**
 * Test 4: Transfer Fractional Tokens (Real Estate Ownership)
 * 
 * Example: Owner transfers 0.25 tokens (25% ownership) to Investor 2
 * 
 * INTEGRATION: Use this for fractional real estate investments
 * where 1 token = 100% ownership of a property
 */
async function testFractionalTokenTransfer() {
  console.log('\n' + '='.repeat(80));
  console.log('TEST 4: FRACTIONAL TOKEN TRANSFER (25% Ownership)');
  console.log('='.repeat(80));
  
  try {
    const sender = TEST_USERS.owner;
    const recipient = TEST_USERS.investor2.address;
    const fractionalAmount = '0.25'; // 25% ownership
    const propertyId = 'PROPERTY-001'; // Your property identifier
    
    console.log(`\n🏠 Property: ${propertyId}`);
    console.log(`   Transferring: ${parseFloat(fractionalAmount) * 100}% ownership`);
    
    // Check balances before
    console.log('\n📊 Balances BEFORE transfer:');
    const senderBalanceBefore = await getTokenBalance(
      CONFIG,
      CONFIG.tokenContractAddress,
      sender.address
    );
    const recipientBalanceBefore = await getTokenBalance(
      CONFIG,
      CONFIG.tokenContractAddress,
      recipient
    );
    console.log(`   Seller: ${senderBalanceBefore} tokens (${parseFloat(senderBalanceBefore) * 100}%)`);
    console.log(`   Buyer: ${recipientBalanceBefore} tokens (${parseFloat(recipientBalanceBefore) * 100}%)`);
    
    // Execute fractional transfer
    const result = await transferFractionalTokens(
      CONFIG,
      sender,
      recipient,
      fractionalAmount,
      propertyId
    );
    
    if (result.success) {
      // Check balances after
      console.log('\n📊 Balances AFTER transfer:');
      const senderBalanceAfter = await getTokenBalance(
        CONFIG,
        CONFIG.tokenContractAddress,
        sender.address
      );
      const recipientBalanceAfter = await getTokenBalance(
        CONFIG,
        CONFIG.tokenContractAddress,
        recipient
      );
      console.log(`   Seller: ${senderBalanceAfter} tokens (${parseFloat(senderBalanceAfter) * 100}%)`);
      console.log(`   Buyer: ${recipientBalanceAfter} tokens (${parseFloat(recipientBalanceAfter) * 100}%)`);
      
      console.log('\n✅ Fractional token transfer test PASSED\n');
      
      // In your application, update property ownership in database:
      console.log('\n💾 Update property ownership in database:');
      console.log({
        propertyId: propertyId,
        transactionHash: result.transactionHash,
        seller: sender.address,
        buyer: recipient,
        ownershipTransferred: `${parseFloat(fractionalAmount) * 100}%`,
        timestamp: new Date().toISOString(),
      });
    } else {
      console.log('\n❌ Fractional token transfer test FAILED');
      console.log(`   Error: ${result.error}`);
    }
  } catch (error) {
    console.error('\n❌ Fractional token transfer test failed:', error instanceof Error ? error.message : String(error));
  }
}

/**
 * Test 5: Batch Transfer to Multiple Investors
 * 
 * Example: Owner distributes tokens to multiple investors in one operation
 * 
 * INTEGRATION: Use this for initial token distribution or airdrops
 */
async function testBatchTransfer() {
  console.log('\n' + '='.repeat(80));
  console.log('TEST 5: BATCH TRANSFER TO MULTIPLE INVESTORS');
  console.log('='.repeat(80));
  
  try {
    const sender = TEST_USERS.owner;
    
    const transfers = [
      { recipient: TEST_USERS.investor1.address, amount: '50' },
      { recipient: TEST_USERS.investor2.address, amount: '75' },
      // Add more recipients as needed
    ];
    
    console.log(`\n📦 Preparing to send to ${transfers.length} recipients`);
    
    const results = await batchTransferTokens(CONFIG, sender, transfers);
    
    // Analyze results
    const successful = results.filter(r => r.success);
    const failed = results.filter(r => !r.success);
    
    if (successful.length > 0) {
      console.log(`\n✅ Successful transfers: ${successful.length}`);
      successful.forEach((r, i) => {
        console.log(`   ${i + 1}. TX: ${r.transactionHash}`);
      });
    }
    
    if (failed.length > 0) {
      console.log(`\n❌ Failed transfers: ${failed.length}`);
      failed.forEach((r, i) => {
        console.log(`   ${i + 1}. Error: ${r.error}`);
      });
    }
    
    console.log('\n✅ Batch transfer test completed\n');
  } catch (error) {
    console.error('\n❌ Batch transfer test failed:', error instanceof Error ? error.message : String(error));
  }
}

/**
 * Test 6: Transfer to Non-KYC User (Should Fail)
 * 
 * This demonstrates that the ERC3643 compliance prevents transfers to non-verified users.
 * 
 * INTEGRATION: Show error messages when users try to transfer to non-KYC addresses
 */
async function testTransferToNonKYCUser() {
  console.log('\n' + '='.repeat(80));
  console.log('TEST 6: TRANSFER TO NON-KYC USER (Should Fail)');
  console.log('='.repeat(80));
  
  try {
    const sender = TEST_USERS.owner;
    const recipient = TEST_USERS.nonKycUser.address;
    const amount = '10';
    
    console.log('\n⚠️  Attempting transfer to non-KYC address...');
    console.log(`   This should fail due to compliance checks`);
    
    // Check compliance beforehand
    const isCompliant = await checkTransferCompliance(
      CONFIG,
      CONFIG.tokenContractAddress,
      sender.address,
      recipient,
      amount
    );
    
    console.log(`\n🔍 Pre-flight compliance check: ${isCompliant ? 'PASSED' : 'FAILED'}`);
    
    // Attempt transfer
    const result = await transferTokens(CONFIG, sender, recipient, amount);
    
    if (!result.success) {
      console.log('\n✅ Test PASSED: Transfer correctly rejected');
      console.log(`   Reason: ${result.error}`);
      console.log('\n💡 In your UI, show this error to the user and prevent the action');
    } else {
      console.log('\n❌ Test FAILED: Transfer should have been rejected!');
    }
  } catch (error) {
    console.error('\n❌ Test encountered error:', error instanceof Error ? error.message : String(error));
  }
}

/**
 * Test 7: Compliance Pre-Check
 * 
 * Use this in your UI to validate transfers before user submits
 */
async function testCompliancePreCheck() {
  console.log('\n' + '='.repeat(80));
  console.log('TEST 7: COMPLIANCE PRE-CHECK (Before UI Submission)');
  console.log('='.repeat(80));
  
  try {
    const testCases = [
      {
        name: 'KYC → KYC (Should Pass)',
        from: TEST_USERS.owner.address,
        to: TEST_USERS.investor1.address,
        amount: '100',
      },
      {
        name: 'KYC → Non-KYC (Should Fail)',
        from: TEST_USERS.owner.address,
        to: TEST_USERS.nonKycUser.address,
        amount: '100',
      },
      {
        name: 'Non-KYC → KYC (Should Fail)',
        from: TEST_USERS.nonKycUser.address,
        to: TEST_USERS.investor1.address,
        amount: '100',
      },
    ];
    
    for (const testCase of testCases) {
      console.log(`\n📋 ${testCase.name}`);
      console.log(`   From: ${testCase.from}`);
      console.log(`   To: ${testCase.to}`);
      console.log(`   Amount: ${testCase.amount}`);
      
      const isCompliant = await checkTransferCompliance(
        CONFIG,
        CONFIG.tokenContractAddress,
        testCase.from,
        testCase.to,
        testCase.amount
      );
      
      console.log(`   Result: ${isCompliant ? '✅ COMPLIANT' : '❌ NOT COMPLIANT'}`);
      
      // In your UI, use this to enable/disable the transfer button
      console.log(`   UI Action: ${isCompliant ? 'Enable Transfer Button' : 'Disable Transfer Button + Show Error'}`);
    }
    
    console.log('\n✅ Compliance pre-check test completed\n');
  } catch (error) {
    console.error('\n❌ Compliance pre-check test failed:', error instanceof Error ? error.message : String(error));
  }
}

// ============================================================================
// MAIN TEST RUNNER
// ============================================================================

async function runAllTests() {
  console.log('\n');
  console.log('╔═══════════════════════════════════════════════════════════════════════════╗');
  console.log('║                    ERC3643 TOKEN TRANSFER TEST SUITE                      ║');
  console.log('║                                                                           ║');
  console.log('║  Tests KYC-verified token transfers for real estate fractional ownership ║');
  console.log('╚═══════════════════════════════════════════════════════════════════════════╝');
  
  // Validate configuration before running tests
  console.log('\n🔍 Validating configuration...\n');
  
  const { ethers } = await import('ethers');
  
  // Validate token contract address
  if (!ethers.isAddress(CONFIG.tokenContractAddress)) {
    console.error('❌ ERROR: Invalid token contract address in CONFIG');
    console.error(`   Current value: ${CONFIG.tokenContractAddress}`);
    console.error('   Expected: Valid Ethereum address starting with 0x');
    console.error('\n💡 Please update CONFIG.tokenContractAddress in test-token-transfers.ts');
    process.exit(1);
  }
  
  // Validate test user addresses
  const users = Object.entries(TEST_USERS);
  for (const [name, wallet] of users) {
    if (!ethers.isAddress(wallet.address)) {
      console.error(`❌ ERROR: Invalid address for ${name}`);
      console.error(`   Current value: ${wallet.address}`);
      console.error('   Expected: Valid Ethereum address starting with 0x');
      console.error(`\n💡 Please update TEST_USERS.${name}.address in test-token-transfers.ts`);
      process.exit(1);
    }
    
    if (!wallet.privateKey || !wallet.privateKey.startsWith('0x') || wallet.privateKey.length !== 66) {
      console.error(`❌ ERROR: Invalid private key for ${name}`);
      console.error('   Expected: 64 hex characters (32 bytes) prefixed with 0x');
      console.error(`\n💡 Please update TEST_USERS.${name}.privateKey in test-token-transfers.ts`);
      process.exit(1);
    }
  }
  
  console.log('✅ Configuration validated successfully\n');
  
  try {
    // Run all test scenarios
    await testKYCVerification();
    await testCheckBalances();
    await testCompliancePreCheck();
    await testWholeTokenTransfer();
    await testFractionalTokenTransfer();
    await testBatchTransfer();
    await testTransferToNonKYCUser();
    
    console.log('\n' + '='.repeat(80));
    console.log('🎉 ALL TESTS COMPLETED');
    console.log('='.repeat(80));
    console.log('\n💡 Next Steps:');
    console.log('   1. Review transaction hashes on Polygon Amoy Explorer');
    console.log('   2. Integrate these methods into your RealEstate application');
    console.log('   3. Update your database with transaction records');
    console.log('   4. Build UI components using these functions');
    console.log('');
    
  } catch (error) {
    console.error('\n❌ Test suite encountered fatal error:', error);
    process.exit(1);
  }
}

// ============================================================================
// EXECUTE TESTS
// ============================================================================

// Run all tests
runAllTests()
  .then(() => {
    console.log('\n✅ Test execution completed successfully\n');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Test execution failed:', error);
    process.exit(1);
  });

// ============================================================================
// EXPORT FOR USE IN OTHER SCRIPTS
// ============================================================================

export {
  testKYCVerification,
  testCheckBalances,
  testWholeTokenTransfer,
  testFractionalTokenTransfer,
  testBatchTransfer,
  testTransferToNonKYCUser,
  testCompliancePreCheck,
};
