# ERC3643 Token Distribution Guide

## 🎯 Why You're Seeing "Insufficient Balance"

Unlike standard ERC20 tokens where the creator gets all tokens at deployment, **ERC3643 tokens must be explicitly minted** to addresses after deployment.

### Standard ERC20 vs ERC3643

| Aspect | ERC20 | ERC3643 |
|--------|-------|---------|
| Initial Supply | Given to deployer | Total supply = 0 |
| Distribution | Transfer from deployer | Must mint to each address |
| Who can receive | Anyone | Only KYC-verified addresses |
| Frozen tokens | N/A | Tokens can be frozen |

---

## 📊 ERC3643 Token Lifecycle

### Phase 1: Deployment
```
✅ Token contract deployed
✅ Identity Registry deployed
✅ Compliance module deployed
❌ Total supply = 0
❌ No one has tokens yet
```

### Phase 2: User Registration
```
✅ Register users in Identity Registry (KYC)
✅ Users marked as verified
```

### Phase 3: Token Minting (← YOU ARE HERE)
```
✅ Mint tokens to KYC-verified addresses
✅ Tokens now exist and are distributed
```

### Phase 4: Token Transfers
```
✅ Users can transfer tokens to other KYC-verified users
```

---

## 🚀 How to Mint Tokens

### Step 1: Configure mint-tokens.ts

Edit `mint-tokens.ts`:

```typescript
const CONFIG = {
  // Your token contract address
  tokenContractAddress: '0xYourTokenAddress',
  
  // Minter wallet (must be owner or have AGENT_ROLE)
  minterWallet: {
    address: '0xMinterAddress',
    privateKey: '0xMinterPrivateKey',
  },
  
  // Who to mint tokens to and how much
  mintsToExecute: [
    { to: '0xOwnerAddress', amount: '10000' },     // Property owner gets 10k tokens
    { to: '0xInvestor1Address', amount: '5000' },  // Investor 1 gets 5k tokens
    { to: '0xInvestor2Address', amount: '2500' },  // Investor 2 gets 2.5k tokens
  ],
};
```

### Step 2: Run the Minting Script

```bash
npm run mint-tokens
```

### Expected Output:

```
╔═══════════════════════════════════════════════════════════════════╗
║                 ERC3643 TOKEN MINTING SCRIPT                      ║
╚═══════════════════════════════════════════════════════════════════╝

🔍 Validating configuration...
✅ Configuration is valid

🌐 Connecting to Polygon Amoy...
💰 Minter MATIC balance: 0.5 MATIC

📄 Token Information:
   Name: RealEstate Token
   Symbol: RET
   Decimals: 18
   Total Supply: 0

🔐 Checking minter permissions...
✅ Minter is the contract owner

📋 Checking KYC status for recipients...

0x1234...:
   KYC Verified: ✅
   Amount to mint: 10000
   Current balance: 0
   Frozen: 0
   Unfrozen: 0

🚀 Starting minting process...

🔄 Batch minting to 3 addresses...
   ⏳ Transaction submitted: 0xabc123...
   Waiting for confirmation...
   ✅ Batch mint successful!
   Block: 12345678
   Gas used: 234567

✅ Minting complete! Verifying balances...

0x1234...:
   Balance: 10000 tokens
   Frozen: 0 tokens
   Unfrozen (transferable): 10000 tokens

📊 New Total Supply: 17500

═══════════════════════════════════════════════════════════════════
🎉 TOKEN MINTING COMPLETE!
═══════════════════════════════════════════════════════════════════
```

---

## 🔐 Who Can Mint Tokens?

The minter wallet must be one of:

### Option 1: Token Owner (Deployer)
- The address that deployed the token contract
- Has all permissions by default

### Option 2: Address with AGENT_ROLE
- Can be granted by the owner
- Has minting permissions

### How to Grant AGENT_ROLE:

If your minter is not the owner:

```typescript
import { ethers } from 'ethers';

const AGENT_ROLE = ethers.keccak256(ethers.toUtf8Bytes('AGENT_ROLE'));

// As owner, grant role to minter
await tokenContract.grantRole(AGENT_ROLE, minterAddress);
```

Or via PolygonScan (as owner):
1. Go to token contract → Write Contract
2. Find `grantRole`
3. Parameters:
   - role: `0x8c36f2e5c2d45e6fce7c7e3d3e2f3d8a9c8b7a6d5e4f3a2b1c0d9e8f7a6b5c4d`
   - account: Minter address

---

## ❄️ About Frozen Tokens

ERC3643 tokens can be **frozen**, meaning they cannot be transferred even if the user has them.

### Check Frozen Status:

```bash
npm run test:balance
```

Output shows:
```
Balance: 1000 tokens
Frozen: 500 tokens
Unfrozen (transferable): 500 tokens  ← Only these can be transferred
```

### If Tokens Are Frozen:

Unfreeze them using the token contract:

```typescript
// Unfreeze all tokens for a user
await tokenContract.unfreezePartialTokens(
  userAddress,
  amountToUnfreeze
);
```

Or set address completely unfrozen:
```typescript
await tokenContract.setAddressFrozen(userAddress, false);
```

---

## 🎯 Complete Setup Workflow

### Step 1: Deploy Contracts
```bash
# Already done - you have your contracts deployed
```

### Step 2: Register Users (KYC)
```bash
npm run register-kyc
```

### Step 3: Mint Tokens
```bash
npm run mint-tokens
```

### Step 4: Verify Balances
```bash
npm run test:balance
```

Output should show:
```
OWNER: 0x1234...
   Balance: 10000 tokens  ✅

INVESTOR1: 0x5678...
   Balance: 5000 tokens   ✅
```

### Step 5: Test Transfers
```bash
npm run test:transfer
```

Should now work! ✅

---

## 🔍 Checking Current State

### Check Total Supply:

```bash
npm run get-identity-registry YOUR_TOKEN_ADDRESS
```

This shows total supply and token info.

### Check Individual Balances:

```bash
npm run test:balance
```

### Check Who Has Minting Permission:

```typescript
import { ethers } from 'ethers';

const provider = new ethers.JsonRpcProvider('https://rpc-amoy.polygon.technology/');
const tokenContract = new ethers.Contract(
  TOKEN_ADDRESS,
  ['function owner() view returns (address)'],
  provider
);

const owner = await tokenContract.owner();
console.log('Token owner (can mint):', owner);
```

---

## ⚠️ Common Minting Errors

### Error: "Minter does not have permissions"

**Cause:** Minter wallet is not owner and doesn't have AGENT_ROLE

**Solution:**
```bash
# As owner, grant AGENT_ROLE to minter
token.grantRole(AGENT_ROLE, minterAddress)
```

### Error: "Recipient is not KYC verified"

**Cause:** Trying to mint to an address not registered in Identity Registry

**Solution:**
```bash
# Register the user first
npm run register-kyc
```

### Error: "Insufficient funds for gas"

**Cause:** Minter wallet has no MATIC

**Solution:**
- Get MATIC from https://faucet.polygon.technology/
- Select "Polygon Amoy"
- Paste minter address

### Error: "execution reverted: Insufficient unfrozen balance"

**Cause:** User has tokens but they're frozen

**Solution:**
```typescript
// Unfreeze tokens
await tokenContract.unfreezePartialTokens(userAddress, amount);

// Or unfreeze address entirely
await tokenContract.setAddressFrozen(userAddress, false);
```

---

## 📋 Typical Token Distribution Strategy

### For Real Estate Tokenization:

```typescript
const CONFIG = {
  mintsToExecute: [
    // Platform treasury
    { to: '0xTreasuryAddress', amount: '1000000' },
    
    // Property owner
    { to: '0xOwnerAddress', amount: '100000' },
    
    // Initial investors
    { to: '0xInvestor1', amount: '50000' },
    { to: '0xInvestor2', amount: '25000' },
    { to: '0xInvestor3', amount: '25000' },
  ],
};
```

### For Fractional Property (1 token = 1 property):

```typescript
const CONFIG = {
  mintsToExecute: [
    // Mint 1 token representing 100% ownership of property
    { to: '0xPropertyOwnerAddress', amount: '1' },
  ],
};
```

Then the owner can transfer fractions:
- 0.25 tokens = 25% ownership
- 0.50 tokens = 50% ownership
- etc.

---

## 💡 Best Practices

### 1. Mint in Batches
Use batch minting for efficiency:
```typescript
// More efficient than individual mints
await tokenContract.batchMint(addresses, amounts);
```

### 2. Keep Track of Mints
Log all minting operations:
```typescript
await db.mints.create({
  recipient: address,
  amount: amount,
  txHash: receipt.hash,
  timestamp: new Date(),
});
```

### 3. Initial Distribution
Mint to platform treasury first, then distribute:
```typescript
// 1. Mint to treasury
await mint(treasuryAddress, totalSupply);

// 2. Transfer to users as needed
await transfer(user1, amount1);
await transfer(user2, amount2);
```

### 4. Monitor Total Supply
```typescript
const totalSupply = await tokenContract.totalSupply();
console.log('Total minted:', ethers.formatUnits(totalSupply, 18));
```

---

## 🎓 Summary

| Step | Command | Purpose |
|------|---------|---------|
| 1. Register KYC | `npm run register-kyc` | Mark users as verified |
| 2. Mint tokens | `npm run mint-tokens` | Create and distribute tokens |
| 3. Check balances | `npm run test:balance` | Verify distribution |
| 4. Test transfers | `npm test` | Confirm everything works |

**Remember:** In ERC3643, you must:
1. ✅ Deploy contracts
2. ✅ Register users (KYC)
3. ✅ **Mint tokens** ← This is what you're missing
4. ✅ Transfer tokens

Now you know why the creator doesn't automatically have tokens - they must be minted! 🚀
