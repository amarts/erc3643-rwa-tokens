# Smart Contract Testing & Explorer Guide

## 🔍 Polygon Amoy Testnet Explorers

Your ERC3643 contracts are deployed on **Polygon Amoy Testnet**. You can use these explorers to view and interact with your contracts:

### Primary Explorer: PolygonScan Amoy

**URL**: https://amoy.polygonscan.com/

This is the most comprehensive explorer for Polygon Amoy testnet.

---

## 📊 How to View Your Contracts on Explorer

### 1. View Your Token Contract

1. Go to: `https://amoy.polygonscan.com/address/YOUR_TOKEN_CONTRACT_ADDRESS`
2. Replace `YOUR_TOKEN_CONTRACT_ADDRESS` with your deployed token address

Example: `https://amoy.polygonscan.com/address/0x1234567890123456789012345678901234567890`

**What you'll see:**
- Contract balance
- Transaction history
- Contract code (if verified)
- Read contract functions
- Write contract functions (if verified)

### 2. View Transaction Details

After running a transfer test, you'll get a transaction hash. To view it:

1. Go to: `https://amoy.polygonscan.com/tx/TRANSACTION_HASH`
2. Replace `TRANSACTION_HASH` with the hash from your transfer

Example: `https://amoy.polygonscan.com/tx/0xabcdef1234567890...`

**Transaction details include:**
- Status (Success/Failed)
- Block number
- Timestamp
- From/To addresses
- Value transferred
- Gas used
- Input data

### 3. View User Wallet

To see a user's token balance and transaction history:

1. Go to: `https://amoy.polygonscan.com/address/USER_WALLET_ADDRESS`
2. Click on "Token" dropdown to see ERC3643 token balance
3. Click on "Txns" tab to see all transactions

---

## 🧪 Testing Contracts on Explorer UI

### Option 1: Using PolygonScan's Contract Interface

#### Step 1: Verify Your Contract (Recommended)

To use the UI interface on PolygonScan, you should verify your contract first:

```bash
# Install Hardhat verification plugin
npm install --save-dev @nomiclabs/hardhat-etherscan

# Add to hardhat.config.ts
import "@nomiclabs/hardhat-etherscan";

export default {
  // ... other config
  etherscan: {
    apiKey: {
      polygonAmoy: "YOUR_POLYGONSCAN_API_KEY" // Get from https://polygonscan.com/apis
    },
    customChains: [
      {
        network: "polygonAmoy",
        chainId: 80002,
        urls: {
          apiURL: "https://api-amoy.polygonscan.com/api",
          browserURL: "https://amoy.polygonscan.com"
        }
      }
    ]
  }
};

# Verify the contract
npx hardhat verify --network amoy YOUR_CONTRACT_ADDRESS "Constructor Arg 1" "Constructor Arg 2"
```

#### Step 2: Read Contract Data (No Wallet Needed)

Once verified, go to your contract page and click "Read Contract":

1. Navigate to: `https://amoy.polygonscan.com/address/YOUR_TOKEN_ADDRESS#readContract`

**Functions you can test:**

```
1. balanceOf(address)
   - Enter any wallet address
   - Click "Query"
   - See token balance

2. identityRegistry()
   - Click "Query"
   - Returns Identity Registry contract address

3. compliance()
   - Click "Query"
   - Returns Compliance contract address

4. decimals()
   - Click "Query"
   - Returns token decimals (usually 18)

5. totalSupply()
   - Click "Query"
   - Returns total token supply
```

#### Step 3: Write Contract Functions (Requires Wallet Connection)

Go to "Write Contract" tab:

1. Navigate to: `https://amoy.polygonscan.com/address/YOUR_TOKEN_ADDRESS#writeContract`
2. Click "Connect to Web3" (MetaMask will open)
3. Connect your wallet

**⚠️ Important Note for Your Use Case:**

Since your users don't have browser wallets (you generate wallets in backend), this method is **NOT suitable for production**. However, you can use it for **testing** by:

1. Import a test user's private key into MetaMask
2. Connect MetaMask to PolygonScan
3. Test transfers manually

**Functions you can test:**

```
1. transfer(address to, uint256 amount)
   - Enter recipient address
   - Enter amount (in wei, e.g., 1000000000000000000 for 1 token)
   - Click "Write"
   - Approve transaction in MetaMask

2. approve(address spender, uint256 amount)
   - For testing token allowances
```

---

## 🔧 Testing Without Browser Wallet (Your Use Case)

Since you're signing transactions from backend, here's how to verify everything is working:

### Method 1: Use Your Test Script (Recommended)

Run your test script and copy the transaction hash:

```bash
npx ts-node test-token-transfers.ts
```

Output will include:
```
✅ Transfer successful!
   Transaction Hash: 0xabc123...
   Block Number: 12345678
```

Then verify on explorer:
```
https://amoy.polygonscan.com/tx/0xabc123...
```

### Method 2: Use PolygonScan API

You can programmatically query the explorer:

```typescript
// Check transaction status
async function checkTransactionStatus(txHash: string) {
  const apiKey = 'YOUR_POLYGONSCAN_API_KEY';
  const url = `https://api-amoy.polygonscan.com/api?module=transaction&action=gettxreceiptstatus&txhash=${txHash}&apikey=${apiKey}`;
  
  const response = await fetch(url);
  const data = await response.json();
  
  console.log('Status:', data.result.status); // 1 = success, 0 = failed
}

// Get token balance
async function getTokenBalanceFromAPI(address: string, contractAddress: string) {
  const apiKey = 'YOUR_POLYGONSCAN_API_KEY';
  const url = `https://api-amoy.polygonscan.com/api?module=account&action=tokenbalance&contractaddress=${contractAddress}&address=${address}&tag=latest&apikey=${apiKey}`;
  
  const response = await fetch(url);
  const data = await response.json();
  
  console.log('Balance:', data.result);
}
```

### Method 3: Query Blockchain Directly

Your test script already does this, but you can also query specific data:

```typescript
import { ethers } from 'ethers';

async function queryContractData() {
  const provider = new ethers.JsonRpcProvider('https://rpc-amoy.polygon.technology/');
  const tokenAddress = 'YOUR_TOKEN_ADDRESS';
  
  const tokenABI = [
    'function balanceOf(address) view returns (uint256)',
    'function totalSupply() view returns (uint256)',
  ];
  
  const contract = new ethers.Contract(tokenAddress, tokenABI, provider);
  
  const balance = await contract.balanceOf('USER_ADDRESS');
  const totalSupply = await contract.totalSupply();
  
  console.log('Balance:', ethers.formatEther(balance));
  console.log('Total Supply:', ethers.formatEther(totalSupply));
}
```

---

## 📋 Testing Checklist

Use this checklist when testing your ERC3643 implementation:

### ✅ Pre-Transfer Checks

```bash
# 1. Verify contracts are deployed
# Check on: https://amoy.polygonscan.com/address/YOUR_TOKEN_ADDRESS

# 2. Check user is KYC verified
curl -X POST http://localhost:3000/api/users/check-kyc \
  -H "Content-Type: application/json" \
  -d '{"address": "0x..."}'

# 3. Check token balance
curl -X GET http://localhost:3000/api/users/0x.../balance
```

### ✅ Execute Transfer

```bash
# Run test script
npx ts-node test-token-transfers.ts

# Or use your API
curl -X POST http://localhost:3000/api/property/transfer \
  -H "Content-Type: application/json" \
  -d '{
    "fromUserId": "user-123",
    "toAddress": "0x...",
    "amount": "100"
  }'
```

### ✅ Verify on Explorer

1. **Copy transaction hash** from response
2. **Open in browser**: `https://amoy.polygonscan.com/tx/HASH`
3. **Check status**: Should show "Success" with green checkmark
4. **Verify details**:
   - From address matches sender
   - To address matches recipient
   - Value transferred is correct
   - Gas used is reasonable

### ✅ Verify Balance Changes

```bash
# Check balances after transfer
curl -X GET http://localhost:3000/api/users/SENDER_ADDRESS/balance
curl -X GET http://localhost:3000/api/users/RECIPIENT_ADDRESS/balance
```

Or on explorer:
```
https://amoy.polygonscan.com/token/YOUR_TOKEN_ADDRESS?a=USER_ADDRESS
```

---

## 🎯 Example Testing Workflow

### Full End-to-End Test

```bash
# 1. Start with fresh test
echo "Starting ERC3643 Transfer Test"

# 2. Record initial balances
echo "Initial Balances:"
npx ts-node -e "
  import { getTokenBalance } from './erc3643-transfer-utils';
  const config = { 
    rpcUrl: 'https://rpc-amoy.polygon.technology/',
    tokenContractAddress: '0xYourToken',
    chainId: 80002 
  };
  
  (async () => {
    const balance1 = await getTokenBalance(config, config.tokenContractAddress, '0xUser1');
    const balance2 = await getTokenBalance(config, config.tokenContractAddress, '0xUser2');
    console.log('User 1:', balance1);
    console.log('User 2:', balance2);
  })();
"

# 3. Execute transfer
npx ts-node test-token-transfers.ts

# 4. Wait for confirmation (transaction hash will be in output)

# 5. Verify on explorer
# Copy the transaction hash and paste in browser:
# https://amoy.polygonscan.com/tx/HASH

# 6. Check final balances
# Run step 2 again to confirm balances changed correctly
```

---

## 📱 Building a Custom Transaction Explorer in Your UI

If you want to show transaction history in your RealEstate application:

```typescript
// backend/routes/transactions.ts
app.get('/api/transactions/:userId', async (req, res) => {
  const { userId } = req.params;
  
  // Get user's wallet address
  const user = await db.users.findOne({ id: userId });
  
  // Fetch from your database
  const dbTransactions = await db.transactions.find({
    $or: [
      { from_address: user.walletAddress },
      { to_address: user.walletAddress }
    ]
  }).sort({ created_at: -1 });
  
  // Enrich with explorer links
  const transactions = dbTransactions.map(tx => ({
    ...tx,
    explorerLink: `https://amoy.polygonscan.com/tx/${tx.tx_hash}`,
    direction: tx.from_address === user.walletAddress ? 'sent' : 'received',
  }));
  
  res.json(transactions);
});
```

**React Component:**

```tsx
function TransactionHistory({ userId }) {
  const [transactions, setTransactions] = useState([]);
  
  useEffect(() => {
    fetch(`/api/transactions/${userId}`)
      .then(res => res.json())
      .then(setTransactions);
  }, [userId]);
  
  return (
    <div className="transaction-history">
      <h3>Transaction History</h3>
      {transactions.map(tx => (
        <div key={tx.id} className="transaction-row">
          <span className={tx.direction}>{tx.direction.toUpperCase()}</span>
          <span>{tx.amount} tokens</span>
          <span>{new Date(tx.created_at).toLocaleDateString()}</span>
          <a href={tx.explorerLink} target="_blank" rel="noopener">
            View on Explorer ↗
          </a>
        </div>
      ))}
    </div>
  );
}
```

---

## 🚨 Common Issues When Testing on Explorer

### Issue 1: "Contract Not Verified"

**Solution**: Verify your contract using Hardhat:
```bash
npx hardhat verify --network amoy CONTRACT_ADDRESS "arg1" "arg2"
```

### Issue 2: "Transaction Failed"

**Check on explorer:**
1. Look for error message in "Error" field
2. Common errors:
   - "Transfer not compliant" → Recipient not KYC verified
   - "Insufficient balance" → Sender doesn't have enough tokens
   - "Gas limit exceeded" → Increase gas limit in transaction

### Issue 3: "Pending Transaction"

**Solutions:**
1. Wait 10-30 seconds for Amoy block confirmation
2. Check if transaction actually failed (will show as reverted)
3. Use transaction hash to track: `https://amoy.polygonscan.com/tx/HASH`

### Issue 4: Can't See Token Balance

**Solution**: 
1. Make sure you're looking at the token contract address, not user address
2. Use token tracker: `https://amoy.polygonscan.com/token/TOKEN_ADDRESS?a=USER_ADDRESS`

---

## 📖 Quick Reference

### Essential URLs

| Purpose | URL Template |
|---------|-------------|
| View Contract | `https://amoy.polygonscan.com/address/{CONTRACT_ADDRESS}` |
| View Transaction | `https://amoy.polygonscan.com/tx/{TX_HASH}` |
| View User Wallet | `https://amoy.polygonscan.com/address/{USER_ADDRESS}` |
| View Token Holdings | `https://amoy.polygonscan.com/token/{TOKEN_ADDRESS}?a={USER_ADDRESS}` |
| Read Contract | `https://amoy.polygonscan.com/address/{CONTRACT_ADDRESS}#readContract` |
| Write Contract | `https://amoy.polygonscan.com/address/{CONTRACT_ADDRESS}#writeContract` |

### Alternative Explorers

- **OK Link**: https://www.oklink.com/amoy
- **BlockScout**: May have Amoy support (check availability)

---

## 🎓 Summary

For your use case (backend-managed wallets):

1. ✅ **Run tests using TypeScript scripts** (not browser UI)
2. ✅ **Verify results on PolygonScan Amoy**
3. ✅ **Track all transaction hashes in your database**
4. ✅ **Provide explorer links to users in your UI**
5. ✅ **Use PolygonScan API for automated verification**

This approach is perfect for your RealEstate application where wallets are managed server-side!
