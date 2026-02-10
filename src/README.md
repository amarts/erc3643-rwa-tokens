# ERC3643 Token Transfer System - Complete Suite

Complete TypeScript implementation for ERC3643 compliant security token transfers with KYC verification, perfect for real estate fractional ownership and tokenized assets.

## 🎯 What This Project Includes

### ✅ Core Transfer System
- **KYC-Verified Transfers**: All transfers validated against Identity Registry
- **Fractional Ownership**: Support for decimal tokens (0.25 = 25% ownership)
- **Backend Signing**: Server-side private key management (no browser wallets)
- **Compliance Checks**: Pre-flight validation before execution
- **Batch Operations**: Transfer to multiple recipients efficiently
- **Gas Estimation**: Calculate costs before sending transactions

### 🛠️ Complete Utility Suite
- **Wallet Generation**: Create test wallets with mnemonics
- **Address Lookup**: Get address from private key
- **KYC Registration**: Register users in Identity Registry
- **Token Minting**: Distribute tokens to verified users
- **Role Management**: Grant/revoke AGENT_ROLE and other permissions
- **Contract Info**: Get Identity Registry and Compliance addresses

### 📚 Comprehensive Documentation
- Integration guides for your application
- Step-by-step setup instructions
- Troubleshooting common issues
- Security best practices
- API reference and examples

---

## 📋 All Available Commands

### 🧪 Testing & Transfers
```bash
npm test                  # Run complete test suite (all 7 scenarios)
npm run test:kyc          # Check KYC verification status for users
npm run test:balance      # Display token balances for all test users
npm run test:transfer     # Test whole token transfer (e.g., 100 tokens)
npm run test:fractional   # Test fractional transfer (e.g., 0.25 = 25%)
npm run test:batch        # Test batch distribution to multiple users
npm run test:compliance   # Test compliance validation before transfer
```

### 👛 Wallet Management
```bash
npm run get-address 0xPRIVATE_KEY    # Get Ethereum address from private key
npm run generate-wallets 5            # Generate 5 random test wallets
```

### 🔧 Contract Setup & Management
```bash
npm run get-identity-registry 0xTOKEN_ADDRESS  # Get Identity Registry address
npm run register-kyc                           # Register users as KYC verified
npm run mint-tokens                            # Mint tokens to user addresses
npm run manage-roles                           # Grant/revoke AGENT_ROLE
```

---

## 🚀 Complete Setup Guide (Phase 1)

### Prerequisites
- Node.js >= 18.0.0
- npm >= 9.0.0
- ERC3643 contracts deployed on Polygon Amoy
- MATIC for gas fees (get from [Polygon Faucet](https://faucet.polygon.technology/))

### Step-by-Step Setup

#### 1. Install Dependencies
```bash
npm install
```

#### 2. Generate Test Wallets
```bash
npm run generate-wallets 3
```
Copy the generated addresses and private keys for next steps.

#### 3. Get Your Contract Addresses
```bash
npm run get-identity-registry 0xYourTokenContractAddress
```
This displays:
- Identity Registry address
- Compliance module address
- Token information

#### 4. Configure All Scripts

**Edit `test-token-transfers.ts`:**
```typescript
const CONFIG = {
  rpcUrl: 'https://rpc-amoy.polygon.technology/',
  tokenContractAddress: '0xYourTokenAddress',  // From deployment
  chainId: 80002,
};

const TEST_USERS = {
  owner: {
    address: '0xOwnerAddress',           // From generate-wallets
    privateKey: '0xOwnerPrivateKey',     // From generate-wallets
  },
  investor1: {
    address: '0xInvestor1Address',
    privateKey: '0xInvestor1PrivateKey',
  },
  // Add more users...
};
```

**Edit `register-kyc.ts`:**
```typescript
const CONFIG = {
  identityRegistryAddress: '0xYourIdentityRegistryAddress',  // From step 3
  adminWallet: {
    address: '0xOwnerAddress',      // Same as deployer
    privateKey: '0xOwnerPrivateKey',
  },
  usersToRegister: [
    '0xOwnerAddress',
    '0xInvestor1Address',
    '0xInvestor2Address',
  ],
};
```

**Edit `mint-tokens.ts`:**
```typescript
const CONFIG = {
  tokenContractAddress: '0xYourTokenAddress',
  minterWallet: {
    address: '0xOwnerAddress',      // Must be owner or have AGENT_ROLE
    privateKey: '0xOwnerPrivateKey',
  },
  mintsToExecute: [
    { to: '0xOwnerAddress', amount: '10000' },
    { to: '0xInvestor1Address', amount: '5000' },
    { to: '0xInvestor2Address', amount: '2500' },
  ],
};
```

#### 5. Fund Wallets with MATIC
Visit https://faucet.polygon.technology/
- Select "Polygon Amoy"
- Paste each wallet address
- Request testnet MATIC

#### 6. Register Users as KYC Verified
```bash
npm run register-kyc
```

Expected output:
```
✅ Batch registration successful!
   All users now KYC verified
```

#### 7. Mint Tokens to Users
```bash
npm run mint-tokens
```

Expected output:
```
✅ Batch mint successful!
   Tokens distributed to all users
```

#### 8. Verify Everything Works
```bash
# Check KYC status
npm run test:kyc
# Should show: ✅ VERIFIED for all users

# Check balances
npm run test:balance
# Should show token balances

# Run full test suite
npm test
```

---

## 📁 Complete Project Structure

```
erc3643-token-transfers/
│
├── 📦 Core Transfer System
│   ├── erc3643-transfer-utils.ts      # Main transfer functions & utilities
│   └── test-token-transfers.ts        # Complete test suite (7 scenarios)
│
├── 🛠️ Utility Scripts
│   ├── get-address.ts                 # Get address from private key
│   ├── generate-wallets.ts            # Generate random test wallets
│   ├── get-identity-registry.ts       # Get contract addresses from token
│   ├── register-kyc.ts                # Register users in Identity Registry
│   ├── mint-tokens.ts                 # Mint tokens to KYC-verified users
│   └── manage-roles.ts                # Grant/revoke AGENT_ROLE & permissions
│
├── 📚 Documentation
│   ├── README.md                      # This file - main documentation
│   ├── PHASE1_COMPLETE.md             # Phase 1 completion guide & checklist
│   ├── INTEGRATION_GUIDE.md           # How to integrate into your app
│   ├── QUICK_REFERENCE.md             # One-page cheat sheet
│   ├── WALLET_UTILITIES.md            # Wallet generation & management
│   ├── KYC_REGISTRATION_GUIDE.md      # Detailed KYC setup guide
│   ├── TOKEN_MINTING_GUIDE.md         # Token distribution explained
│   ├── EXPLORER_TESTING_GUIDE.md      # Verify transactions on PolygonScan
│   └── TROUBLESHOOTING.md             # Common errors & solutions
│
└── ⚙️ Configuration
    ├── package.json                   # Dependencies & npm scripts
    └── tsconfig.json                  # TypeScript configuration
```

---

## 🔧 Core API Functions

### Transfer Functions

```typescript
import {
  transferTokens,
  transferFractionalTokens,
  batchTransferTokens,
} from './erc3643-transfer-utils';

// Transfer whole tokens
const result = await transferTokens(
  config,
  senderWallet,
  recipientAddress,
  "100"  // 100 tokens
);

// Transfer fractional ownership
const result = await transferFractionalTokens(
  config,
  sellerWallet,
  buyerAddress,
  "0.25",           // 25% ownership
  "PROPERTY-001"    // Property ID (optional)
);

// Batch transfer to multiple recipients
const result = await batchTransferTokens(
  config,
  senderWallet,
  [
    { recipient: "0xUser1", amount: "50" },
    { recipient: "0xUser2", amount: "75" },
  ]
);
```

### Validation Functions

```typescript
import {
  isUserKYCVerified,
  checkTransferCompliance,
  getTokenBalance,
} from './erc3643-transfer-utils';

// Check if user is KYC verified
const isVerified = await isUserKYCVerified(
  config,
  tokenAddress,
  userAddress
);

// Check if transfer will be compliant (before executing)
const canTransfer = await checkTransferCompliance(
  config,
  tokenAddress,
  senderAddress,
  recipientAddress,
  amount
);

// Get user's token balance
const balance = await getTokenBalance(
  config,
  tokenAddress,
  userAddress
);
```

---

## 💻 Integration Example

### Express.js API Endpoint

```typescript
import express from 'express';
import { transferTokens, checkTransferCompliance } from './erc3643-transfer-utils';

const app = express();
app.use(express.json());

app.post('/api/transfer', async (req, res) => {
  const { fromUserId, toAddress, amount } = req.body;
  
  try {
    // Get user from database
    const user = await db.users.findOne({ id: fromUserId });
    
    // Pre-flight compliance check
    const isCompliant = await checkTransferCompliance(
      CONFIG,
      CONFIG.tokenContractAddress,
      user.walletAddress,
      toAddress,
      amount
    );
    
    if (!isCompliant) {
      return res.status(400).json({ 
        error: 'Transfer not compliant. Recipient may not be KYC verified.' 
      });
    }
    
    // Execute transfer with backend private key
    const wallet = {
      address: user.walletAddress,
      privateKey: user.privateKey,  // Retrieved from secure storage
    };
    
    const result = await transferTokens(CONFIG, wallet, toAddress, amount);
    
    if (result.success) {
      // Save to database
      await db.transactions.create({
        userId: fromUserId,
        to: toAddress,
        amount,
        txHash: result.transactionHash,
        blockNumber: result.blockNumber,
      });
      
      return res.json({
        success: true,
        transactionHash: result.transactionHash,
        explorerUrl: `https://amoy.polygonscan.com/tx/${result.transactionHash}`,
      });
    }
    
    return res.status(500).json({ error: result.error });
    
  } catch (error) {
    console.error('Transfer failed:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

app.listen(3000);
```

See **INTEGRATION_GUIDE.md** for complete integration patterns.

---

## 🔐 Security Best Practices

### ❌ Never Do This
```typescript
const privateKey = "0x1234567890abcdef...";  // Hardcoded - NEVER!
```

### ✅ Always Do This
```typescript
// Use environment variables
const privateKey = process.env.USER_PRIVATE_KEY;

// Or encrypt in database (production)
const privateKey = await kms.decrypt(user.encryptedPrivateKey);
```

### Environment Setup
Create `.env`:
```bash
RPC_URL=https://rpc-amoy.polygon.technology/
TOKEN_CONTRACT_ADDRESS=0x...
IDENTITY_REGISTRY_ADDRESS=0x...
ADMIN_PRIVATE_KEY=0x...
```

Add to `.gitignore`:
```bash
.env
*-wallets.txt
*.key
```

---

## 📊 Verification on PolygonScan

After any transfer, verify on blockchain:

### View Transaction
```
https://amoy.polygonscan.com/tx/TRANSACTION_HASH
```

### View Token Contract
```
https://amoy.polygonscan.com/address/TOKEN_CONTRACT_ADDRESS
```

### View User Balance
```
https://amoy.polygonscan.com/token/TOKEN_ADDRESS?a=USER_ADDRESS
```

See **EXPLORER_TESTING_GUIDE.md** for detailed explorer usage.

---

## 🐛 Troubleshooting

### "Insufficient unfrozen balance"
**Cause**: Tokens are minted but frozen  
**Solution**: Run `npm run mint-tokens` to distribute tokens

### "Transfer not compliant"
**Cause**: User not KYC verified  
**Solution**: Run `npm run register-kyc` to verify users

### "network does not support ENS"
**Cause**: Invalid Ethereum address format  
**Solution**: Use valid addresses (42 chars, starting with 0x)

### "Insufficient funds for gas"
**Cause**: No MATIC in wallet  
**Solution**: Get MATIC from https://faucet.polygon.technology/

See **TROUBLESHOOTING.md** for complete error solutions.

---

## 📚 Documentation Guide

| Guide | When to Use |
|-------|-------------|
| **[README.md](README.md)** | Start here - overview & quick start |
| **[PHASE1_COMPLETE.md](PHASE1_COMPLETE.md)** | Complete Phase 1 checklist & next steps |
| **[QUICK_REFERENCE.md](QUICK_REFERENCE.md)** | Quick command reference (cheat sheet) |
| **[INTEGRATION_GUIDE.md](INTEGRATION_GUIDE.md)** | Integrate into your application |
| **[WALLET_UTILITIES.md](WALLET_UTILITIES.md)** | Generate & manage wallets |
| **[KYC_REGISTRATION_GUIDE.md](KYC_REGISTRATION_GUIDE.md)** | Register users as KYC verified |
| **[TOKEN_MINTING_GUIDE.md](TOKEN_MINTING_GUIDE.md)** | Understand token distribution |
| **[EXPLORER_TESTING_GUIDE.md](EXPLORER_TESTING_GUIDE.md)** | Verify on PolygonScan Amoy |
| **[TROUBLESHOOTING.md](TROUBLESHOOTING.md)** | Fix common errors |

---

## 🎯 What's Included

### ✅ Ready-to-Use Scripts
- [x] Complete transfer utilities with KYC checks
- [x] Wallet generation with mnemonics
- [x] KYC registration (single & batch)
- [x] Token minting (single & batch)
- [x] Role management (grant/revoke AGENT_ROLE)
- [x] Comprehensive test suite (7 scenarios)

### ✅ Complete Documentation
- [x] Step-by-step setup guide
- [x] Integration patterns for APIs
- [x] Security best practices
- [x] Troubleshooting guide
- [x] Explorer verification guide
- [x] Quick reference cheat sheet

### ✅ Production-Ready Features
- [x] Backend private key signing
- [x] Pre-flight compliance validation
- [x] Gas estimation
- [x] Batch operations
- [x] Comprehensive error handling
- [x] Transaction logging

---

## 🎓 Next Steps

1. **Complete Phase 1 Setup**  
   Follow the setup guide above to configure and test everything

2. **Integrate into Your App**  
   Use patterns from INTEGRATION_GUIDE.md to build your API

3. **Test Thoroughly**  
   Run all tests on Amoy testnet before production

4. **Security Audit**  
   Review security best practices and implement encryption

5. **Production Deployment**  
   Deploy to Polygon mainnet when ready

See **PHASE1_COMPLETE.md** for detailed Phase 1 checklist.

---

## 📞 Resources

- **ERC3643 Specification**: https://erc3643.org/
- **Polygon Amoy Testnet**: https://docs.polygon.technology/
- **PolygonScan Amoy Explorer**: https://amoy.polygonscan.com/
- **Polygon Faucet**: https://faucet.polygon.technology/
- **Ethers.js Documentation**: https://docs.ethers.org/

---

## 📄 License

MIT License - See LICENSE file for details

---

## 🎉 You're All Set!

This project gives you everything needed for Phase 1 of your ERC3643 token transfer system:

✅ **Core Transfer Infrastructure**  
✅ **KYC Verification System**  
✅ **Token Minting & Distribution**  
✅ **Role & Permission Management**  
✅ **Comprehensive Testing**  
✅ **Complete Documentation**

**Start with the setup guide above, and you'll be transferring tokens in minutes!** 🚀

---

**Questions?** Check the documentation files or run `npm test` to see examples in action.

**Happy Building!** 🎊
