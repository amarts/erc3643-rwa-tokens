# Troubleshooting Guide

## Common Errors and Solutions

### ❌ Error: "network does not support ENS"

**Full Error:**
```
Error: network does not support ENS (operation="getEnsAddress", info={ "network": { "chainId": "80002", "name": "matic-amoy" } }, code=UNSUPPORTED_OPERATION, version=6.16.0)
```

**Cause:** 
This error occurs when you pass an invalid Ethereum address to the functions. The Polygon Amoy network doesn't support ENS (Ethereum Name Service), so ethers.js tries to resolve what it thinks is an ENS name and fails.

**Solutions:**

#### 1. Check Your Address Format
Make sure all addresses in `test-token-transfers.ts` are valid Ethereum addresses:

✅ **Correct Format:**
```typescript
const TEST_USERS = {
  owner: {
    address: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',  // Valid
    privateKey: '0x1234567890abcdef...',                    // 66 chars (0x + 64 hex)
  },
};
```

❌ **Incorrect Formats:**
```typescript
// Missing 0x prefix
address: '742d35Cc6634C0532925a3b844Bc9e7595f0bEb'

// Incomplete address
address: '0x742d35Cc'

// Placeholder text
address: '0xYourAddress'
address: '0xOwnerAddress'

// Empty string
address: ''
```

#### 2. Validate Your Configuration

Run this quick validation script:

```typescript
import { ethers } from 'ethers';

// Test your addresses
const addresses = {
  tokenContract: '0xYourTokenAddress',  // Replace with your actual address
  owner: '0xOwnerAddress',              // Replace with your actual address
  investor: '0xInvestorAddress',        // Replace with your actual address
};

Object.entries(addresses).forEach(([name, addr]) => {
  if (ethers.isAddress(addr)) {
    console.log(`✅ ${name}: Valid`);
  } else {
    console.log(`❌ ${name}: Invalid - ${addr}`);
  }
});
```

#### 3. Get Valid Test Addresses

If you don't have valid addresses yet, you can generate them:

```typescript
import { ethers } from 'ethers';

// Generate a new wallet
const wallet = ethers.Wallet.createRandom();

console.log('Address:', wallet.address);
console.log('Private Key:', wallet.privateKey);

// Or create from a known private key
const wallet2 = new ethers.Wallet('0xYourPrivateKeyHere');
console.log('Address:', wallet2.address);
```

#### 4. Updated Configuration Example

Here's a properly formatted configuration:

```typescript
const CONFIG = {
  rpcUrl: 'https://rpc-amoy.polygon.technology/',
  tokenContractAddress: '0x1234567890123456789012345678901234567890', // ← Replace with actual
  chainId: 80002,
};

const TEST_USERS = {
  owner: {
    address: '0xAbCdEf1234567890123456789012345678901234',       // ← Valid format
    privateKey: '0x' + 'a'.repeat(64),                           // ← 66 chars total
  },
  investor1: {
    address: '0x1234567890123456789012345678901234567890',       // ← Valid format
    privateKey: '0x' + 'b'.repeat(64),                           // ← 66 chars total
  },
};
```

---

### ❌ Error: "Invalid user address" or "Invalid token address"

**Cause:** The updated code now validates addresses before making blockchain calls.

**Solution:** See the address format guide above. The validation will tell you exactly which address is invalid.

---

### ❌ Error: TypeScript compilation error "TS18046: 'error' is of type 'unknown'"

**Status:** ✅ **FIXED** in the latest version

**Solution:** Download the updated files. The error handling has been updated to properly type-check errors.

---

### ❌ Error: "insufficient funds for intrinsic transaction cost"

**Cause:** The wallet doesn't have enough MATIC for gas fees.

**Solutions:**

1. **Get Amoy Testnet MATIC:**
   - Visit: https://faucet.polygon.technology/
   - Select "Polygon Amoy"
   - Enter your wallet address
   - Request test MATIC

2. **Check Balance:**
   ```typescript
   import { ethers } from 'ethers';
   
   const provider = new ethers.JsonRpcProvider('https://rpc-amoy.polygon.technology/');
   const balance = await provider.getBalance('0xYourAddress');
   console.log('MATIC Balance:', ethers.formatEther(balance));
   ```

---

### ❌ Error: "Transfer failed compliance checks"

**Cause:** Either sender or recipient is not KYC verified in the Identity Registry.

**Solutions:**

1. **Check KYC Status:**
   ```bash
   npm run test:kyc
   ```

2. **Verify Users in Identity Registry:**
   You need to add users to the Identity Registry contract. This is typically done through your deployment scripts or admin interface.

3. **Verify Contract Setup:**
   - Ensure Identity Registry is properly deployed
   - Ensure users have been registered with KYC verification
   - Check that the Identity Registry address in your token contract is correct

---

### ❌ Error: "Transaction reverted without a reason"

**Cause:** Generic contract error. Need to investigate on blockchain explorer.

**Solutions:**

1. **Check on PolygonScan:**
   ```
   https://amoy.polygonscan.com/tx/YOUR_TX_HASH
   ```
   
2. **Common Causes:**
   - Token is paused
   - Sender doesn't have enough token balance
   - Compliance rules prevent the transfer
   - Contract has a bug

3. **Debug with Try-Catch:**
   ```typescript
   try {
     const result = await transferTokens(config, wallet, recipient, amount);
     console.log('Result:', result);
   } catch (error) {
     console.error('Full error:', error);
   }
   ```

---

### ❌ Error: "Nonce too low" or "already known"

**Cause:** Trying to send multiple transactions too quickly, or transaction with same nonce already pending.

**Solutions:**

1. **Add Delays Between Transactions:**
   ```typescript
   // In batch transfers
   await transferTokens(config, wallet, recipient1, amount);
   await new Promise(resolve => setTimeout(resolve, 3000)); // 3 second delay
   await transferTokens(config, wallet, recipient2, amount);
   ```

2. **Wait for Previous Transaction:**
   ```typescript
   const tx1 = await transferTokens(config, wallet, recipient1, amount);
   console.log('Waiting for confirmation...');
   await new Promise(resolve => setTimeout(resolve, 5000));
   
   const tx2 = await transferTokens(config, wallet, recipient2, amount);
   ```

---

### ❌ Error: "Cannot read properties of null"

**Cause:** Usually means contract doesn't exist at the specified address.

**Solutions:**

1. **Verify Contract Address:**
   Check on PolygonScan that your contract is actually deployed:
   ```
   https://amoy.polygonscan.com/address/YOUR_CONTRACT_ADDRESS
   ```

2. **Check Network:**
   Make sure you're on the right network (Amoy = chainId 80002)

3. **Verify Deployment:**
   Ensure your contract deployment was successful and you copied the correct address.

---

## Quick Diagnosis Checklist

When you encounter an error, check these in order:

- [ ] ✅ All addresses are valid Ethereum addresses (40 hex chars with 0x prefix)
- [ ] ✅ Private keys are 64 hex chars with 0x prefix (66 chars total)
- [ ] ✅ Token contract is deployed on Amoy testnet
- [ ] ✅ Wallet has MATIC for gas fees
- [ ] ✅ Users are KYC verified in Identity Registry
- [ ] ✅ Contract addresses are correct
- [ ] ✅ Network is Amoy (chainId 80002)
- [ ] ✅ RPC endpoint is working

---

## Getting Help

If you're still stuck after checking the above:

1. **Run the validation test:**
   ```bash
   npm test
   ```
   The validation will catch configuration issues.

2. **Check individual components:**
   ```bash
   npm run test:kyc       # Check KYC status
   npm run test:balance   # Check balances
   ```

3. **Verify on Explorer:**
   - Contract: `https://amoy.polygonscan.com/address/TOKEN_ADDRESS`
   - Transaction: `https://amoy.polygonscan.com/tx/TX_HASH`
   - Wallet: `https://amoy.polygonscan.com/address/WALLET_ADDRESS`

4. **Enable Debug Logging:**
   The functions already include detailed console logging. Check the output carefully.

---

## Quick Fix Script

Save this as `validate-config.ts`:

```typescript
import { ethers } from 'ethers';

// Paste your configuration here
const CONFIG = {
  tokenContractAddress: '0xYourTokenAddress',
};

const TEST_USERS = {
  owner: {
    address: '0xOwnerAddress',
    privateKey: '0xOwnerPrivateKey',
  },
};

// Validation
console.log('🔍 Validating Configuration...\n');

if (!ethers.isAddress(CONFIG.tokenContractAddress)) {
  console.error('❌ Invalid token contract address');
} else {
  console.log('✅ Token contract address is valid');
}

Object.entries(TEST_USERS).forEach(([name, wallet]) => {
  if (!ethers.isAddress(wallet.address)) {
    console.error(`❌ Invalid address for ${name}`);
  } else {
    console.log(`✅ ${name} address is valid`);
  }
  
  if (!wallet.privateKey.startsWith('0x') || wallet.privateKey.length !== 66) {
    console.error(`❌ Invalid private key for ${name}`);
  } else {
    console.log(`✅ ${name} private key format is valid`);
  }
});

console.log('\nDone!');
```

Run it:
```bash
npx ts-node validate-config.ts
```

---

**Remember:** The most common issue is using placeholder text like `'0xYourAddress'` instead of actual Ethereum addresses. Make sure to replace ALL placeholder values with real addresses from your deployed contracts and wallets!
