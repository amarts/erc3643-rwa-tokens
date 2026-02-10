# ERC3643 Token Transfer Integration Guide

## 🎯 Overview

This guide shows how to integrate ERC3643 compliant token transfers into your RealEstate management application where users are created and managed by your backend.

## 📋 Prerequisites

1. ✅ ERC3643 token contract deployed on Amoy testnet
2. ✅ Identity Registry with KYC-verified users
3. ✅ User wallets (address + private key) stored securely in your backend database
4. ✅ Node.js/TypeScript environment

## 🚀 Quick Start

### 1. Installation

```bash
npm install ethers@6
```

### 2. Configuration

Update the configuration in your application:

```typescript
const CONFIG = {
  rpcUrl: 'https://rpc-amoy.polygon.technology/',
  tokenContractAddress: '0xYourDeployedTokenAddress',
  chainId: 80002,
};
```

### 3. Import Utilities

```typescript
import {
  transferTokens,
  transferFractionalTokens,
  checkTransferCompliance,
  isUserKYCVerified,
  getTokenBalance,
} from './erc3643-transfer-utils';
```

## 💼 Integration Patterns

### Pattern 1: Property Purchase (Whole Tokens)

**Scenario**: User buys an entire property represented by 1000 tokens

```typescript
// In your property purchase endpoint
app.post('/api/property/purchase', async (req, res) => {
  const { buyerId, propertyId, amount } = req.body;
  
  try {
    // 1. Fetch user wallet from your database
    const buyer = await db.users.findOne({ id: buyerId });
    const seller = await db.properties.findOne({ id: propertyId }).owner;
    
    // 2. Pre-flight compliance check (optional but recommended)
    const isCompliant = await checkTransferCompliance(
      CONFIG,
      CONFIG.tokenContractAddress,
      seller.walletAddress,
      buyer.walletAddress,
      amount.toString()
    );
    
    if (!isCompliant) {
      return res.status(400).json({
        error: 'Transfer not compliant. User may not be KYC verified.'
      });
    }
    
    // 3. Execute transfer using backend-stored private key
    const sellerWallet = {
      address: seller.walletAddress,
      privateKey: seller.privateKey, // Retrieved from secure storage
    };
    
    const result = await transferTokens(
      CONFIG,
      sellerWallet,
      buyer.walletAddress,
      amount.toString()
    );
    
    if (result.success) {
      // 4. Update your database
      await db.transactions.create({
        propertyId,
        from: seller.walletAddress,
        to: buyer.walletAddress,
        amount,
        txHash: result.transactionHash,
        blockNumber: result.blockNumber,
        type: 'PURCHASE',
        timestamp: new Date(),
      });
      
      await db.properties.update(propertyId, {
        ownerId: buyerId,
      });
      
      return res.json({
        success: true,
        transactionHash: result.transactionHash,
        message: 'Property purchased successfully',
      });
    } else {
      return res.status(500).json({
        error: result.error,
      });
    }
  } catch (error) {
    console.error('Purchase failed:', error);
    return res.status(500).json({ error: error.message });
  }
});
```

### Pattern 2: Fractional Investment

**Scenario**: Investor buys 25% share of a property

```typescript
// In your fractional investment endpoint
app.post('/api/property/invest', async (req, res) => {
  const { investorId, propertyId, percentage } = req.body;
  
  try {
    // 1. Fetch investor and property owner wallets
    const investor = await db.users.findOne({ id: investorId });
    const property = await db.properties.findOne({ id: propertyId });
    const owner = await db.users.findOne({ id: property.ownerId });
    
    // 2. Calculate fractional amount (percentage / 100)
    const fractionalAmount = (percentage / 100).toString();
    
    // 3. Check KYC status for both parties
    const investorKYC = await isUserKYCVerified(
      CONFIG,
      CONFIG.tokenContractAddress,
      investor.walletAddress
    );
    
    if (!investorKYC) {
      return res.status(403).json({
        error: 'Investor must complete KYC verification first'
      });
    }
    
    // 4. Execute fractional transfer
    const ownerWallet = {
      address: owner.walletAddress,
      privateKey: owner.privateKey,
    };
    
    const result = await transferFractionalTokens(
      CONFIG,
      ownerWallet,
      investor.walletAddress,
      fractionalAmount,
      propertyId
    );
    
    if (result.success) {
      // 5. Update ownership records in database
      await db.propertyShares.create({
        propertyId,
        userId: investorId,
        sharePercentage: percentage,
        tokenAmount: fractionalAmount,
        txHash: result.transactionHash,
        acquiredAt: new Date(),
      });
      
      return res.json({
        success: true,
        ownership: `${percentage}%`,
        transactionHash: result.transactionHash,
      });
    } else {
      return res.status(500).json({ error: result.error });
    }
  } catch (error) {
    console.error('Investment failed:', error);
    return res.status(500).json({ error: error.message });
  }
});
```

### Pattern 3: UI Balance Display

**Scenario**: Show user's token balance in dashboard

```typescript
// In your dashboard data endpoint
app.get('/api/user/:userId/portfolio', async (req, res) => {
  const { userId } = req.params;
  
  try {
    const user = await db.users.findOne({ id: userId });
    
    // Get on-chain balance
    const balance = await getTokenBalance(
      CONFIG,
      CONFIG.tokenContractAddress,
      user.walletAddress
    );
    
    // Get KYC status
    const kycVerified = await isUserKYCVerified(
      CONFIG,
      CONFIG.tokenContractAddress,
      user.walletAddress
    );
    
    // Get user's property shares from database
    const shares = await db.propertyShares.find({ userId });
    
    return res.json({
      wallet: user.walletAddress,
      tokenBalance: balance,
      kycVerified,
      properties: shares.map(s => ({
        propertyId: s.propertyId,
        ownership: `${s.sharePercentage}%`,
        tokens: s.tokenAmount,
      })),
    });
  } catch (error) {
    console.error('Portfolio fetch failed:', error);
    return res.status(500).json({ error: error.message });
  }
});
```

### Pattern 4: Transfer Validation Before UI Submission

**Scenario**: Validate transfer before user clicks "Confirm"

```typescript
// In your transfer validation endpoint
app.post('/api/transfer/validate', async (req, res) => {
  const { fromUserId, toAddress, amount } = req.body;
  
  try {
    const fromUser = await db.users.findOne({ id: fromUserId });
    
    // Check if transfer would be compliant
    const isCompliant = await checkTransferCompliance(
      CONFIG,
      CONFIG.tokenContractAddress,
      fromUser.walletAddress,
      toAddress,
      amount
    );
    
    if (!isCompliant) {
      return res.json({
        valid: false,
        reason: 'Recipient is not KYC verified or transfer violates compliance rules',
      });
    }
    
    // Check sender balance
    const balance = await getTokenBalance(
      CONFIG,
      CONFIG.tokenContractAddress,
      fromUser.walletAddress
    );
    
    if (parseFloat(balance) < parseFloat(amount)) {
      return res.json({
        valid: false,
        reason: 'Insufficient balance',
      });
    }
    
    return res.json({
      valid: true,
      message: 'Transfer can proceed',
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});
```

### Pattern 5: Initial Token Distribution

**Scenario**: Distribute tokens to multiple investors at once

```typescript
import { batchTransferTokens } from './erc3643-transfer-utils';

// In your initial distribution script
async function distributeTokensToInvestors() {
  // Fetch platform wallet (token issuer)
  const platformWallet = {
    address: process.env.PLATFORM_WALLET_ADDRESS,
    privateKey: process.env.PLATFORM_WALLET_PRIVATE_KEY,
  };
  
  // Fetch all KYC-verified investors
  const investors = await db.users.find({ 
    kycVerified: true,
    investmentAmount: { $gt: 0 }
  });
  
  // Prepare transfers
  const transfers = investors.map(investor => ({
    recipient: investor.walletAddress,
    amount: investor.allocatedTokens.toString(),
  }));
  
  console.log(`Distributing tokens to ${transfers.length} investors...`);
  
  // Execute batch transfer
  const results = await batchTransferTokens(
    CONFIG,
    platformWallet,
    transfers
  );
  
  // Update database with results
  for (let i = 0; i < results.length; i++) {
    const result = results[i];
    const investor = investors[i];
    
    if (result.success) {
      await db.users.update(investor.id, {
        tokenDistributed: true,
        distributionTxHash: result.transactionHash,
      });
      
      console.log(`✅ Distributed ${transfers[i].amount} tokens to ${investor.email}`);
    } else {
      console.error(`❌ Failed for ${investor.email}: ${result.error}`);
    }
  }
}
```

## 🔒 Security Best Practices

### 1. Private Key Storage

**❌ NEVER do this:**
```typescript
const privateKey = "0x1234567890abcdef..."; // Hardcoded
```

**✅ DO this:**
```typescript
// Store in environment variables
const privateKey = process.env.USER_PRIVATE_KEY;

// Or use secure key management service (AWS KMS, HashiCorp Vault)
const privateKey = await kms.decrypt(user.encryptedPrivateKey);
```

### 2. Database Schema for User Wallets

```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  wallet_address VARCHAR(42) UNIQUE NOT NULL,
  encrypted_private_key TEXT NOT NULL, -- Encrypted with your master key
  kyc_verified BOOLEAN DEFAULT FALSE,
  kyc_verified_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE transactions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  property_id INTEGER REFERENCES properties(id),
  tx_hash VARCHAR(66) UNIQUE NOT NULL,
  from_address VARCHAR(42) NOT NULL,
  to_address VARCHAR(42) NOT NULL,
  amount DECIMAL(36, 18) NOT NULL,
  tx_type VARCHAR(50), -- 'PURCHASE', 'FRACTIONAL_INVESTMENT', 'TRANSFER'
  block_number INTEGER,
  status VARCHAR(20) DEFAULT 'PENDING',
  created_at TIMESTAMP DEFAULT NOW()
);
```

### 3. Error Handling

```typescript
try {
  const result = await transferTokens(CONFIG, wallet, recipient, amount);
  
  if (!result.success) {
    // Log error for debugging
    await db.errorLogs.create({
      userId: user.id,
      action: 'TOKEN_TRANSFER',
      error: result.error,
      timestamp: new Date(),
    });
    
    // Show user-friendly message
    return res.status(400).json({
      error: 'Transfer failed. Please ensure recipient is KYC verified.',
    });
  }
} catch (error) {
  // Log unexpected errors
  console.error('Unexpected error:', error);
  
  // Don't expose internal errors to users
  return res.status(500).json({
    error: 'An unexpected error occurred. Please try again later.',
  });
}
```

## 🧪 Testing Your Integration

### 1. Local Testing

Run the test script:

```bash
# Update test-token-transfers.ts with your addresses
npx ts-node test-token-transfers.ts
```

### 2. Integration Testing

Create integration tests for your endpoints:

```typescript
// test/integration/token-transfer.test.ts
import request from 'supertest';
import app from '../app';

describe('Token Transfer API', () => {
  it('should allow KYC-verified user to purchase property', async () => {
    const response = await request(app)
      .post('/api/property/purchase')
      .send({
        buyerId: 'user-123',
        propertyId: 'prop-456',
        amount: 1000,
      })
      .expect(200);
    
    expect(response.body.success).toBe(true);
    expect(response.body.transactionHash).toMatch(/^0x[a-fA-F0-9]{64}$/);
  });
  
  it('should reject transfer to non-KYC user', async () => {
    const response = await request(app)
      .post('/api/property/purchase')
      .send({
        buyerId: 'non-kyc-user',
        propertyId: 'prop-456',
        amount: 1000,
      })
      .expect(400);
    
    expect(response.body.error).toContain('KYC');
  });
});
```

## 📱 UI Component Examples

### React Component: Transfer Form

```typescript
import React, { useState, useEffect } from 'react';

function TokenTransferForm({ userId, propertyId }) {
  const [amount, setAmount] = useState('');
  const [recipient, setRecipient] = useState('');
  const [isValid, setIsValid] = useState(false);
  const [validationMessage, setValidationMessage] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Validate transfer before submission
  useEffect(() => {
    const validateTransfer = async () => {
      if (!amount || !recipient) return;
      
      const response = await fetch('/api/transfer/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromUserId: userId,
          toAddress: recipient,
          amount,
        }),
      });
      
      const data = await response.json();
      setIsValid(data.valid);
      setValidationMessage(data.valid ? '✅ Ready to transfer' : `❌ ${data.reason}`);
    };
    
    validateTransfer();
  }, [amount, recipient]);
  
  const handleTransfer = async () => {
    setLoading(true);
    
    const response = await fetch('/api/property/transfer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId,
        propertyId,
        recipient,
        amount,
      }),
    });
    
    const data = await response.json();
    
    if (data.success) {
      alert(`Transfer successful! TX: ${data.transactionHash}`);
    } else {
      alert(`Transfer failed: ${data.error}`);
    }
    
    setLoading(false);
  };
  
  return (
    <div className="transfer-form">
      <h3>Transfer Property Tokens</h3>
      
      <input
        type="text"
        placeholder="Recipient Address"
        value={recipient}
        onChange={(e) => setRecipient(e.target.value)}
      />
      
      <input
        type="number"
        placeholder="Amount"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
      />
      
      <p className={isValid ? 'valid' : 'invalid'}>
        {validationMessage}
      </p>
      
      <button
        onClick={handleTransfer}
        disabled={!isValid || loading}
      >
        {loading ? 'Processing...' : 'Transfer Tokens'}
      </button>
    </div>
  );
}
```

## 📊 Monitoring & Analytics

### Track Transfer Metrics

```typescript
// In your analytics service
async function getTransferMetrics(timeRange: string) {
  const transactions = await db.transactions.find({
    created_at: { $gte: new Date(timeRange) },
    status: 'SUCCESS',
  });
  
  return {
    totalTransfers: transactions.length,
    totalVolume: transactions.reduce((sum, tx) => sum + parseFloat(tx.amount), 0),
    averageTransferSize: transactions.reduce((sum, tx) => sum + parseFloat(tx.amount), 0) / transactions.length,
    uniqueUsers: new Set(transactions.map(tx => tx.user_id)).size,
  };
}
```

## 🔍 Troubleshooting

### Common Issues

1. **"Transfer failed compliance checks"**
   - Check if recipient is KYC verified
   - Verify sender has KYC verification
   - Check if compliance rules allow the transfer

2. **"Insufficient balance"**
   - Query on-chain balance using `getTokenBalance()`
   - Ensure database balance matches on-chain balance

3. **"Transaction failed"**
   - Check if sender has enough MATIC for gas
   - Verify contract addresses are correct
   - Check Amoy testnet status

4. **"Nonce too low" errors in batch transfers**
   - Add delays between transactions (2-3 seconds)
   - Or use `nonce` parameter explicitly

## 📚 Additional Resources

- [ERC3643 Specification](https://erc3643.org/)
- [Polygon Amoy Testnet](https://docs.polygon.technology/tools/testnet-faucet/)
- [Ethers.js Documentation](https://docs.ethers.org/v6/)

## 🎓 Next Steps

1. ✅ Test transfers on Amoy testnet
2. ✅ Integrate into your RealEstate application
3. ✅ Add UI components for token transfers
4. ✅ Set up monitoring and alerts
5. ✅ Prepare for mainnet deployment

---

**Need Help?** Check the test script comments or review the utility function documentation.
