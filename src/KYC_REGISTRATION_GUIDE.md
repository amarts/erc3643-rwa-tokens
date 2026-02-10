# KYC Registration Guide

## 🎯 Overview

To transfer ERC3643 tokens, users must be registered as KYC-verified in the Identity Registry contract. This guide shows you how to register users.

---

## 📋 Prerequisites

Before registering users, you need:

1. **Identity Registry Contract Address**
   - Get it from your token contract: `token.identityRegistry()`
   - Or from your deployment scripts/logs

2. **Admin Wallet with Permissions**
   - Must be contract owner, OR
   - Must have `AGENT_ROLE` in the Identity Registry

3. **MATIC for Gas Fees**
   - Admin wallet needs MATIC on Amoy testnet
   - Get from: https://faucet.polygon.technology/

4. **User Addresses to Register**
   - The addresses you want to mark as KYC-verified

---

## 🚀 Method 1: Using the Registration Script (Recommended)

### Step 1: Get Your Identity Registry Address

#### Option A: From Your Token Contract

```typescript
import { ethers } from 'ethers';

const provider = new ethers.JsonRpcProvider('https://rpc-amoy.polygon.technology/');
const tokenContract = new ethers.Contract(
  'YOUR_TOKEN_ADDRESS',
  ['function identityRegistry() view returns (address)'],
  provider
);

const identityRegistryAddress = await tokenContract.identityRegistry();
console.log('Identity Registry:', identityRegistryAddress);
```

#### Option B: From PolygonScan

1. Go to your token contract on PolygonScan Amoy
2. Click "Read Contract"
3. Find `identityRegistry()` function
4. Click "Query"
5. Copy the returned address

### Step 2: Configure the Registration Script

Edit `register-kyc.ts`:

```typescript
const CONFIG = {
  rpcUrl: 'https://rpc-amoy.polygon.technology/',
  
  // Your Identity Registry address (from Step 1)
  identityRegistryAddress: '0xYourIdentityRegistryAddress',
  
  // Admin wallet (must have owner or AGENT_ROLE)
  adminWallet: {
    address: '0xYourAdminAddress',
    privateKey: '0xYourAdminPrivateKey',
  },
  
  // Users to register
  usersToRegister: [
    '0xUser1Address',
    '0xUser2Address',
    '0xUser3Address',
  ],
  
  chainId: 80002,
};
```

### Step 3: Run the Script

```bash
npx ts-node register-kyc.ts
```

### Expected Output:

```
╔═══════════════════════════════════════════════════════════════════╗
║              ERC3643 KYC REGISTRATION SCRIPT                      ║
╚═══════════════════════════════════════════════════════════════════╝

🔍 Validating configuration...

✅ Configuration is valid

🌐 Connecting to Polygon Amoy...

💰 Admin MATIC balance: 0.5 MATIC

🔐 Checking admin permissions...

✅ Admin is the contract owner

📋 Checking current registration status...

0x1234567890123456789012345678901234567890:
   Registered: ❌
   Verified: ❌

0x9876543210987654321098765432109876543210:
   Registered: ❌
   Verified: ❌

📝 2 user(s) need registration

═══════════════════════════════════════════════════════════════════
⚠️  You are about to register the following users:
   1. 0x1234567890123456789012345678901234567890
   2. 0x9876543210987654321098765432109876543210
═══════════════════════════════════════════════════════════════════

🚀 Starting registration process...

🔄 Batch registering 2 users...
   ⏳ Transaction submitted: 0xabc123...
   Waiting for confirmation...
   ✅ Batch registration successful!
   Block: 12345678
   Gas used: 234567

✅ Registration complete! Verifying...

0x1234567890123456789012345678901234567890:
   Registered: ✅
   Verified: ✅

0x9876543210987654321098765432109876543210:
   Registered: ✅
   Verified: ✅

═══════════════════════════════════════════════════════════════════
🎉 KYC REGISTRATION COMPLETE!
═══════════════════════════════════════════════════════════════════

💡 Next steps:
   1. Run KYC check: npm run test:kyc
   2. Check balances: npm run test:balance
   3. Test transfers: npm run test:transfer
```

---

## 🔧 Method 2: Manual Registration via Hardhat

If you prefer to use your existing deployment setup:

### Script: `scripts/register-kyc.ts`

```typescript
import { ethers } from "hardhat";

async function main() {
  // Get signer (must have admin permissions)
  const [admin] = await ethers.getSigners();
  
  // Connect to Identity Registry
  const identityRegistryAddress = "0xYourIdentityRegistryAddress";
  const identityRegistry = await ethers.getContractAt(
    "IdentityRegistry",
    identityRegistryAddress
  );
  
  // Users to register
  const users = [
    "0xUser1Address",
    "0xUser2Address",
  ];
  
  // For each user, use their address as their identity (simplified)
  const identities = users; // In production, deploy proper ONCHAINID contracts
  const countries = users.map(() => 0); // Country code 0
  
  console.log("Registering users...");
  
  // Batch register
  const tx = await identityRegistry.batchRegisterIdentity(
    users,
    identities,
    countries
  );
  
  console.log("Transaction:", tx.hash);
  await tx.wait();
  console.log("✅ Users registered!");
  
  // Verify
  for (const user of users) {
    const isVerified = await identityRegistry.isVerified(user);
    console.log(`${user}: ${isVerified ? "✅" : "❌"}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
```

Run:
```bash
npx hardhat run scripts/register-kyc.ts --network amoy
```

---

## 🔍 Method 3: Via PolygonScan UI (If Contract is Verified)

### Step 1: Open Identity Registry on PolygonScan

```
https://amoy.polygonscan.com/address/YOUR_IDENTITY_REGISTRY_ADDRESS#writeContract
```

### Step 2: Connect Your Wallet

1. Click "Connect to Web3"
2. Connect MetaMask with admin account
3. Make sure you're on Amoy testnet

### Step 3: Register Identity

Find `registerIdentity` function:

```
Parameters:
- userAddress: 0xUserAddressToRegister
- identity: 0xUserAddressToRegister (same as user for testing)
- country: 0
```

Click "Write" and confirm transaction.

### Step 4: Verify Registration

Go to "Read Contract" tab:

```
Function: isVerified
Parameters:
- userAddress: 0xUserAddressToRegister

Result: true ✅
```

---

## ⚠️ Troubleshooting

### Error: "Admin does not have permissions"

**Problem:** Your admin wallet can't register identities.

**Solution:** Grant AGENT_ROLE to your admin:

```typescript
// As contract owner, run:
const AGENT_ROLE = ethers.keccak256(ethers.toUtf8Bytes("AGENT_ROLE"));
await identityRegistry.grantRole(AGENT_ROLE, adminAddress);
```

Or via PolygonScan (as owner):
1. Go to Write Contract
2. Find `grantRole`
3. Parameters:
   - role: `0x8c36f2e5c2d45e6fce7c7e3d3e2f3d8a9c8b7a6d5e4f3a2b1c0d9e8f7a6b5c4d` (AGENT_ROLE hash)
   - account: Your admin address

### Error: "Transaction reverted"

**Possible causes:**

1. **Not enough gas:** Increase gas limit
2. **User already registered:** Check with `isVerified()`
3. **Invalid addresses:** Verify all addresses are valid

### Error: "Insufficient funds"

**Solution:** Get MATIC from faucet:
- https://faucet.polygon.technology/
- Select "Polygon Amoy"
- Paste admin address

---

## 📊 Verify Registration Status

After registration, verify users are KYC'd:

### Method 1: Using Test Script

```bash
npm run test:kyc
```

### Method 2: Using get-address Script

```bash
npm run get-address YOUR_USER_PRIVATE_KEY
```

### Method 3: Programmatically

```typescript
import { ethers } from 'ethers';

const provider = new ethers.JsonRpcProvider('https://rpc-amoy.polygon.technology/');
const identityRegistry = new ethers.Contract(
  'IDENTITY_REGISTRY_ADDRESS',
  ['function isVerified(address) view returns (bool)'],
  provider
);

const isVerified = await identityRegistry.isVerified('USER_ADDRESS');
console.log('KYC Verified:', isVerified);
```

### Method 4: PolygonScan

1. Go to Identity Registry contract
2. Click "Read Contract"
3. Find `isVerified`
4. Enter user address
5. Click "Query"
6. Should return: `true`

---

## 🎯 Quick Setup for Testing

### Complete Workflow:

```bash
# 1. Generate test wallets
npm run generate-wallets 3

# 2. Copy addresses to register-kyc.ts config

# 3. Get Identity Registry address
# Check your token contract or deployment logs

# 4. Fund admin wallet with MATIC
# Visit https://faucet.polygon.technology/

# 5. Register users as KYC verified
npx ts-node register-kyc.ts

# 6. Verify KYC status
npm run test:kyc

# 7. Test transfers
npm test
```

---

## 🔐 Production Considerations

### 1. Proper Identity Contracts

In production, don't use user addresses as identity contracts. Deploy proper ONCHAINID contracts:

```typescript
// Deploy ONCHAINID for user
const Identity = await ethers.getContractFactory("Identity");
const identity = await Identity.deploy(
  userAddress,  // Owner
  true          // Management key
);

await identity.deployed();

// Register in Identity Registry
await identityRegistry.registerIdentity(
  userAddress,
  identity.address,
  countryCode
);
```

### 2. Country Codes

Use proper country codes (ISO 3166-1 numeric):
- USA: 840
- UK: 826
- Germany: 276
- India: 356
- etc.

### 3. Compliance Claims

Add compliance claims to identity contracts:

```typescript
// Add KYC claim to identity
const claimTopic = 1; // KYC claim
const scheme = 1;
const issuer = claimIssuerAddress;
const signature = "...";
const data = "...";
const uri = "";

await identity.addClaim(
  claimTopic,
  scheme,
  issuer,
  signature,
  data,
  uri
);
```

### 4. Access Control

- Keep admin private keys secure
- Use multi-sig for production
- Implement KYC renewal process
- Monitor for suspicious activity

---

## 📚 Additional Resources

- [ERC3643 Identity Registry Spec](https://docs.erc3643.org/)
- [ONCHAINID Documentation](https://docs.onchainid.com/)
- [Polygon Amoy Faucet](https://faucet.polygon.technology/)
- [PolygonScan Amoy](https://amoy.polygonscan.com/)

---

## 💡 Summary

| Task | Command/Method |
|------|----------------|
| Register users (script) | `npx ts-node register-kyc.ts` |
| Verify KYC status | `npm run test:kyc` |
| Register via Hardhat | `npx hardhat run scripts/register-kyc.ts --network amoy` |
| Register via PolygonScan | Use Write Contract interface |
| Check if user is verified | `identityRegistry.isVerified(address)` |

**Remember:** Admin must have owner or AGENT_ROLE to register identities! 🔑
