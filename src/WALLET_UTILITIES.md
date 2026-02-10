# Wallet Utilities Guide

## 🔑 Get Address from Private Key

If you have a private key (like `0x01` or any other), you can get the corresponding Ethereum address:

### Method 1: Using the Script

```bash
# Interactive mode (will prompt for private key)
npm run get-address

# Direct mode (pass private key as argument)
npm run get-address 0x0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef
```

### Example Output:

```
✅ Successfully derived address from private key

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📍 Address:      0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb
🔑 Private Key:  0x0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📋 Copy this into your test-token-transfers.ts:

{
  address: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
  privateKey: '0x0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
}

💰 MATIC Balance: 0.0 MATIC

⚠️  This wallet has no MATIC for gas fees!
   Get testnet MATIC from: https://faucet.polygon.technology/
   Select "Polygon Amoy" and paste your address above
```

### Method 2: Quick One-Liner

```typescript
import { ethers } from 'ethers';
const wallet = new ethers.Wallet('0x01');
console.log(wallet.address);
// Output: 0x7E5F4552091A69125d5DfCb7b8C2659029395Bdf
```

### Method 3: Using Node REPL

```bash
node
```

Then in Node:
```javascript
const ethers = require('ethers');
const wallet = new ethers.Wallet('0x0000000000000000000000000000000000000000000000000000000000000001');
console.log('Address:', wallet.address);
// Address: 0x7E5F4552091A69125d5DfCb7b8C2659029395Bdf
```

---

## 🎲 Generate New Test Wallets

Generate fresh wallets for testing:

```bash
# Generate 3 wallets (default)
npm run generate-wallets

# Generate 5 wallets
npm run generate-wallets 5

# Generate and save to file
npm run generate-wallets 3 > my-test-wallets.txt
```

### Example Output:

```
🎲 Generating Test Wallets for ERC3643

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🔍 Checking balances on Polygon Amoy testnet...

📋 Generated Wallets:

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
👤 Property Owner
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Address:      0x1234567890123456789012345678901234567890
Private Key:  0xabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdef1234
Mnemonic:     word1 word2 word3 word4 word5 word6 word7 word8 word9 word10 word11 word12
MATIC Balance: 0.0 MATIC

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
👤 Investor 1
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Address:      0x9876543210987654321098765432109876543210
Private Key:  0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef
Mnemonic:     another twelve word mnemonic phrase for wallet recovery purposes here example
MATIC Balance: 0.0 MATIC

📝 Copy this into your test-token-transfers.ts:

const TEST_USERS = {
  propertyowner: {
    address: '0x1234567890123456789012345678901234567890',
    privateKey: '0xabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdef1234',
  },
  investor1: {
    address: '0x9876543210987654321098765432109876543210',
    privateKey: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
  },
};
```

---

## 📋 Common Use Cases

### Use Case 1: Test with Simple Private Key

If you want to use a simple private key like `0x01` for testing:

```bash
npm run get-address 0x0000000000000000000000000000000000000000000000000000000000000001
```

**Result:**
- Address: `0x7E5F4552091A69125d5DfCb7b8C2659029395Bdf`
- Private Key: `0x0000000000000000000000000000000000000000000000000000000000000001`

Then use this in your config:

```typescript
const TEST_USERS = {
  testUser: {
    address: '0x7E5F4552091A69125d5DfCb7b8C2659029395Bdf',
    privateKey: '0x0000000000000000000000000000000000000000000000000000000000000001',
  },
};
```

### Use Case 2: Generate Production-Like Test Wallets

```bash
npm run generate-wallets 10
```

This generates 10 random wallets with mnemonics for recovery.

### Use Case 3: Check if Hardhat Account Has Balance

Hardhat default accounts use deterministic private keys:

```bash
# Hardhat account #0
npm run get-address 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80

# Hardhat account #1
npm run get-address 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
```

---

## 🔐 Private Key Format

Private keys must be:
- **64 hexadecimal characters** (0-9, a-f)
- **Prefixed with `0x`** (66 characters total)
- Example: `0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef`

### Valid Formats:
```
✅ 0x0000000000000000000000000000000000000000000000000000000000000001
✅ 0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef
✅ 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
```

### Invalid Formats:
```
❌ 0x01 (too short - need 64 hex chars after 0x)
❌ 1234567890abcdef... (missing 0x prefix)
❌ 0x123g567890abcdef... (invalid character 'g')
```

### Auto-Padding for Short Keys:

The `get-address.ts` script does NOT auto-pad. If you want to use `0x01`, you need to pad it yourself:

```bash
# This will work
npm run get-address 0x0000000000000000000000000000000000000000000000000000000000000001

# This is the same as above (0x01 padded with zeros)
```

Quick padding in bash:
```bash
# Pad 0x01 to 64 chars
printf "0x%064s\n" "01" | tr ' ' '0'
# Output: 0x0000000000000000000000000000000000000000000000000000000000000001
```

---

## 💰 Funding Wallets

After generating wallets, you need to fund them:

### 1. Get Testnet MATIC (for gas)

🔗 **Polygon Amoy Faucet**: https://faucet.polygon.technology/

1. Visit the faucet
2. Select "Polygon Amoy"
3. Paste your wallet address
4. Complete captcha
5. Click "Submit"
6. Wait ~30 seconds for MATIC to arrive

### 2. Check Balance

```bash
npm run get-address YOUR_PRIVATE_KEY
```

The script will show the current MATIC balance.

### 3. Distribute Test Tokens

Once wallets have MATIC, you can distribute your ERC3643 tokens to them for testing.

---

## 🎯 Quick Setup for Testing

### Step 1: Generate Test Wallets
```bash
npm run generate-wallets 3
```

### Step 2: Copy to Configuration
Copy the generated code into `test-token-transfers.ts`

### Step 3: Fund with MATIC
Visit https://faucet.polygon.technology/ and fund each address

### Step 4: Verify Setup
```bash
npm run get-address YOUR_FIRST_PRIVATE_KEY
# Check that balance shows MATIC
```

### Step 5: Run Tests
```bash
npm test
```

---

## 🛠️ Advanced: Import Existing Wallet

If you have a mnemonic phrase:

```typescript
import { ethers } from 'ethers';

const mnemonic = "word1 word2 word3 ... word12";
const wallet = ethers.Wallet.fromPhrase(mnemonic);

console.log('Address:', wallet.address);
console.log('Private Key:', wallet.privateKey);
```

Or from Hardhat/Foundry:

```typescript
// Hardhat default mnemonic
const mnemonic = "test test test test test test test test test test test junk";
const hdNode = ethers.HDNodeWallet.fromPhrase(mnemonic);

// Get account 0
const wallet0 = hdNode.derivePath("m/44'/60'/0'/0/0");
console.log('Account 0:', wallet0.address);

// Get account 1
const wallet1 = hdNode.derivePath("m/44'/60'/0'/0/1");
console.log('Account 1:', wallet1.address);
```

---

## ⚠️ Security Best Practices

1. **Never commit private keys to git**
   ```bash
   echo ".env" >> .gitignore
   echo "*-wallets.txt" >> .gitignore
   ```

2. **Use environment variables in production**
   ```typescript
   const privateKey = process.env.USER_PRIVATE_KEY;
   ```

3. **These wallets are for TESTNET ONLY**
   - Never use test private keys on mainnet
   - Never send real money to test wallets

4. **Encrypt private keys in database**
   ```typescript
   // Example: encrypt before storing
   const encrypted = encryptWithKMS(privateKey);
   await db.users.update({ encryptedPrivateKey: encrypted });
   ```

---

## 📖 Summary

| Task | Command |
|------|---------|
| Get address from private key | `npm run get-address 0xYOUR_KEY` |
| Generate new test wallets | `npm run generate-wallets 3` |
| Check wallet balance | `npm run get-address 0xYOUR_KEY` |
| Get Amoy testnet MATIC | Visit https://faucet.polygon.technology/ |

**Remember**: Always use valid 66-character private keys (0x + 64 hex chars)! 🔑
