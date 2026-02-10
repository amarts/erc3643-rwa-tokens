# 🚀 Quick Reference Card - ERC3643 Token Transfers

## One-Line Setup

```bash
npm install && npm test
```

## 📝 Before You Start - Update These

```typescript
// In test-token-transfers.ts
const CONFIG = {
  tokenContractAddress: '0xYOUR_TOKEN_ADDRESS', // ← CHANGE THIS
};

const TEST_USERS = {
  owner: {
    address: '0xYOUR_OWNER_ADDRESS',      // ← CHANGE THIS
    privateKey: '0xYOUR_PRIVATE_KEY',     // ← CHANGE THIS
  },
};
```

## 🎯 Most Common Use Cases

### 1. Simple Token Transfer

```typescript
import { transferTokens } from './erc3643-transfer-utils';

const result = await transferTokens(
  config,
  { address: '0x...', privateKey: '0x...' },  // sender
  '0xRecipientAddress',                        // recipient
  '100'                                        // amount
);

if (result.success) {
  console.log('TX Hash:', result.transactionHash);
}
```

### 2. Fractional Real Estate Transfer (25% ownership)

```typescript
import { transferFractionalTokens } from './erc3643-transfer-utils';

const result = await transferFractionalTokens(
  config,
  { address: '0x...', privateKey: '0x...' },
  '0xBuyerAddress',
  '0.25',              // 25% ownership
  'PROPERTY-123'       // optional property ID
);
```

### 3. Check If User Can Transfer (Before Submit)

```typescript
import { checkTransferCompliance } from './erc3643-transfer-utils';

const canTransfer = await checkTransferCompliance(
  config,
  config.tokenContractAddress,
  senderAddress,
  recipientAddress,
  amount
);

// Show "Transfer" button only if canTransfer === true
```

### 4. Get User Balance

```typescript
import { getTokenBalance } from './erc3643-transfer-utils';

const balance = await getTokenBalance(
  config,
  config.tokenContractAddress,
  userAddress
);

console.log(`Balance: ${balance} tokens`);
```

### 5. Check KYC Status

```typescript
import { isUserKYCVerified } from './erc3643-transfer-utils';

const isVerified = await isUserKYCVerified(
  config,
  config.tokenContractAddress,
  userAddress
);

// Show verification badge if isVerified === true
```

## 🔧 Express.js Integration Template

```typescript
import express from 'express';
import { 
  transferTokens, 
  checkTransferCompliance,
  getTokenBalance 
} from './erc3643-transfer-utils';

const app = express();
app.use(express.json());

// Transfer endpoint
app.post('/api/transfer', async (req, res) => {
  const { fromUserId, toAddress, amount } = req.body;
  
  // Get user from database
  const user = await db.users.findOne({ id: fromUserId });
  
  // Pre-check compliance
  const isCompliant = await checkTransferCompliance(
    CONFIG,
    CONFIG.tokenContractAddress,
    user.walletAddress,
    toAddress,
    amount
  );
  
  if (!isCompliant) {
    return res.status(400).json({ error: 'Not compliant' });
  }
  
  // Execute transfer
  const wallet = {
    address: user.walletAddress,
    privateKey: user.privateKey, // from secure storage
  };
  
  const result = await transferTokens(CONFIG, wallet, toAddress, amount);
  
  if (result.success) {
    // Save to database
    await db.transactions.create({
      userId: fromUserId,
      txHash: result.transactionHash,
      to: toAddress,
      amount,
    });
    
    return res.json({ 
      success: true, 
      txHash: result.transactionHash 
    });
  }
  
  return res.status(500).json({ error: result.error });
});

// Balance endpoint
app.get('/api/balance/:address', async (req, res) => {
  const balance = await getTokenBalance(
    CONFIG,
    CONFIG.tokenContractAddress,
    req.params.address
  );
  
  res.json({ balance });
});

app.listen(3000);
```

## 🧪 Test Commands

```bash
npm test                  # Run all tests
npm run test:kyc          # Check KYC status
npm run test:balance      # Check balances
npm run test:transfer     # Test whole token transfer
npm run test:fractional   # Test fractional transfer
npm run test:batch        # Test batch transfer
npm run test:compliance   # Test compliance checks
```

## 🔍 Verify Transactions on Explorer

After transfer, check on PolygonScan:

```
https://amoy.polygonscan.com/tx/TRANSACTION_HASH
```

Or check user balance:

```
https://amoy.polygonscan.com/token/TOKEN_ADDRESS?a=USER_ADDRESS
```

## ⚠️ Common Errors & Solutions

| Error | Cause | Solution |
|-------|-------|----------|
| "Transfer not compliant" | User not KYC verified | Verify user in Identity Registry |
| "Insufficient balance" | Not enough tokens | Check balance with `getTokenBalance()` |
| "Transaction reverted" | Contract error | Check transaction on PolygonScan |
| "Nonce too low" | Concurrent transactions | Add delay between transactions |

## 🔐 Security Checklist

- [ ] Never hardcode private keys
- [ ] Store private keys encrypted in database
- [ ] Use environment variables for sensitive data
- [ ] Validate all user inputs
- [ ] Check KYC before every transfer
- [ ] Log all transactions to database
- [ ] Test thoroughly on Amoy testnet first

## 💡 Pro Tips

1. **Always check compliance BEFORE transfer** - saves gas on failed transactions
2. **Store transaction hashes** - essential for audit trail
3. **Add delays in batch transfers** - prevents nonce issues
4. **Show explorer links to users** - increases transparency
5. **Cache KYC status** - but refresh periodically

## 📊 Database Schema (Minimal)

```sql
-- Users table
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  wallet_address VARCHAR(42) UNIQUE,
  encrypted_private_key TEXT,
  kyc_verified BOOLEAN
);

-- Transactions table
CREATE TABLE transactions (
  id SERIAL PRIMARY KEY,
  tx_hash VARCHAR(66) UNIQUE,
  from_address VARCHAR(42),
  to_address VARCHAR(42),
  amount DECIMAL(36, 18),
  created_at TIMESTAMP DEFAULT NOW()
);
```

## 📱 React Component Example

```tsx
function TransferForm({ userId }) {
  const [amount, setAmount] = useState('');
  const [recipient, setRecipient] = useState('');
  const [loading, setLoading] = useState(false);
  
  const handleTransfer = async () => {
    setLoading(true);
    
    const response = await fetch('/api/transfer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        fromUserId: userId, 
        toAddress: recipient, 
        amount 
      }),
    });
    
    const data = await response.json();
    
    if (data.success) {
      alert(`Success! TX: ${data.txHash}`);
    } else {
      alert(`Failed: ${data.error}`);
    }
    
    setLoading(false);
  };
  
  return (
    <div>
      <input 
        value={recipient} 
        onChange={(e) => setRecipient(e.target.value)}
        placeholder="Recipient address"
      />
      <input 
        value={amount} 
        onChange={(e) => setAmount(e.target.value)}
        placeholder="Amount"
      />
      <button onClick={handleTransfer} disabled={loading}>
        {loading ? 'Processing...' : 'Transfer'}
      </button>
    </div>
  );
}
```

## 📞 Support Resources

- `README.md` - Complete documentation
- `INTEGRATION_GUIDE.md` - Detailed integration patterns
- `EXPLORER_TESTING_GUIDE.md` - How to verify on blockchain
- Run `npm test` - See example outputs

---

**Remember**: Test everything on Amoy testnet before going to mainnet! 🚀
