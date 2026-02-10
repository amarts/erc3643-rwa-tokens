# Quick Start Guide - ERC3643 RWA Tokens

## Common Use Cases

### Use Case 1: Tokenizing a Real Estate Property

```typescript
// Step 1: Deploy a token for the property
const tx = await tokenFactory.deployToken(
  "Manhattan Luxury Apartment - 432 Park Ave",
  "RET-MHT-432",
  18,
  "real-estate"
);
const receipt = await tx.wait();

// Get the deployed token info
const tokens = await tokenFactory.getAllTokens();
const propertyToken = tokens[tokens.length - 1];

// Step 2: Register qualified investors (after KYC)
const identityRegistry = await ethers.getContractAt(
  "IdentityRegistry", 
  propertyToken.identityRegistry
);

await identityRegistry.batchRegisterIdentity(
  [investor1, investor2, investor3],
  [investor1, investor2, investor3], // Using addresses as identity
  [840, 840, 840] // All US investors
);

// Step 3: Mint tokens representing ownership shares
// E.g., property worth $10M, divided into 10,000 tokens = $1000/token
const token = await ethers.getContractAt("ERC3643Token", propertyToken.tokenAddress);

await token.mint(investor1, ethers.parseEther("3000")); // 30% ownership
await token.mint(investor2, ethers.parseEther("5000")); // 50% ownership
await token.mint(investor3, ethers.parseEther("2000")); // 20% ownership
```

### Use Case 2: Managing Multiple Properties

```typescript
// Deploy tokens for different properties
const properties = [
  { name: "NYC Apartment", symbol: "RET-NYC-001", type: "real-estate" },
  { name: "Miami Beach House", symbol: "RET-MIA-001", type: "real-estate" },
  { name: "LA Commercial Building", symbol: "RET-LA-001", type: "real-estate" }
];

for (const property of properties) {
  await tokenFactory.deployToken(property.name, property.symbol, 18, property.type);
}

// Get all real estate tokens
const realEstateTokens = await tokenFactory.getTokensByAssetType("real-estate");
console.log(`Total properties tokenized: ${realEstateTokens.length}`);
```

### Use Case 3: Investor Buying/Selling Tokens

```typescript
// Investor A wants to sell 500 tokens to Investor B
const amount = ethers.parseEther("500");

// Check if both are verified
const isAVerified = await identityRegistry.isVerified(investorA.address);
const isBVerified = await identityRegistry.isVerified(investorB.address);

if (isAVerified && isBVerified) {
  // Perform transfer
  await token.connect(investorA).transfer(investorB.address, amount);
  console.log("Transfer successful!");
}
```

### Use Case 4: Regulatory Action - Freezing Tokens

```typescript
// Scenario: Regulatory investigation requires freezing investor's tokens

// Option 1: Freeze all tokens (investor cannot transfer at all)
await token.setAddressFrozen(investorAddress, true);

// Option 2: Freeze partial tokens (specific amount)
const freezeAmount = ethers.parseEther("1000");
await token.freezePartialTokens(investorAddress, freezeAmount);

// Later, after investigation is resolved
await token.setAddressFrozen(investorAddress, false);
// or
await token.unfreezePartialTokens(investorAddress, freezeAmount);
```

### Use Case 5: Emergency Pause

```typescript
// Scenario: Security threat detected, pause all transfers immediately
await token.pause();
console.log("All transfers paused!");

// After threat is resolved
await token.unpause();
console.log("Transfers resumed");
```

### Use Case 6: Dividend Distribution

```typescript
// Scenario: Property generated $50,000 in rental income to be distributed

// Get all token holders and their balances
const totalSupply = await token.totalSupply();
const dividendPerToken = 50000 / Number(ethers.formatEther(totalSupply));

// In practice, you'd fetch all holder addresses from events or indexer
const holders = [investor1, investor2, investor3];

for (const holder of holders) {
  const balance = await token.balanceOf(holder.address);
  const dividend = Number(ethers.formatEther(balance)) * dividendPerToken;
  
  // Transfer dividend in stablecoin or ETH
  console.log(`${holder.address} receives $${dividend.toFixed(2)}`);
}
```

### Use Case 7: Cross-Asset Portfolio

```typescript
// Check what tokens an investor owns across different asset types

const allTokens = await tokenFactory.getAllTokens();
const investorAddress = "0x...";

console.log("Investor Portfolio:");
for (const tokenInfo of allTokens) {
  const token = await ethers.getContractAt("ERC3643Token", tokenInfo.tokenAddress);
  const balance = await token.balanceOf(investorAddress);
  
  if (balance > 0) {
    console.log(`- ${tokenInfo.name}: ${ethers.formatEther(balance)} tokens`);
  }
}
```

### Use Case 8: Secondary Market Transfer with Approval

```typescript
// Investor A approves a marketplace contract to transfer on their behalf
const marketplaceAddress = "0x...";
const amount = ethers.parseEther("100");

// Step 1: Investor A approves marketplace
await token.connect(investorA).approve(marketplaceAddress, amount);

// Step 2: Marketplace executes transfer (after buyer pays)
// This would be called by the marketplace contract
await token.connect(marketplace).transferFrom(
  investorA.address,
  investorB.address,
  amount
);
```

## Country Code Quick Reference

Most commonly used:

```typescript
const COUNTRIES = {
  USA: 840,
  UK: 826,
  CANADA: 124,
  GERMANY: 276,
  FRANCE: 250,
  JAPAN: 392,
  AUSTRALIA: 36,
  SINGAPORE: 702,
  UAE: 784,
  SWITZERLAND: 756
};

// Register an investor from Singapore
await identityRegistry.registerIdentity(
  investorAddress,
  identityContract,
  COUNTRIES.SINGAPORE
);
```

## Asset Type Categories

```typescript
const ASSET_TYPES = {
  REAL_ESTATE: "real-estate",
  FINE_ART: "art",
  COMMODITIES: "commodities",
  PRIVATE_EQUITY: "private-equity",
  BONDS: "bonds",
  VEHICLES: "vehicles",
  INTELLECTUAL_PROPERTY: "ip",
  COLLECTIBLES: "collectibles"
};

// Deploy different asset tokens
await tokenFactory.deployToken("Gold Bars 1kg", "GOLD-1KG", 18, ASSET_TYPES.COMMODITIES);
await tokenFactory.deployToken("Picasso Painting", "ART-PICASSO", 18, ASSET_TYPES.FINE_ART);
await tokenFactory.deployToken("Series A Shares", "PE-STARTUP", 18, ASSET_TYPES.PRIVATE_EQUITY);
```

## Typical Transaction Flow

```
1. Deploy Token (Admin)
   └─> Token, IdentityRegistry, Compliance created

2. KYC Process (Compliance Team)
   └─> Register investor identities

3. Initial Distribution (Admin)
   └─> Mint tokens to verified investors

4. Secondary Trading (Investors)
   └─> Peer-to-peer transfers
   └─> Marketplace trades

5. Corporate Actions (Admin)
   ├─> Freeze tokens (regulatory)
   ├─> Burn tokens (buyback)
   └─> Mint new tokens (additional offering)

6. Distribution Events (Admin/Smart Contract)
   └─> Calculate and distribute dividends/yields
```

## Gas Optimization Tips

1. **Batch Operations**: Use `batchRegisterIdentity` and `batchTransfer` to save gas
2. **Events**: Listen to events instead of querying state repeatedly
3. **Indexer**: Use The Graph or similar to index token holders and balances

## Integration with Frontend

```typescript
// Example React/Next.js integration
import { ethers } from 'ethers';

async function connectWallet() {
  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();
  return signer;
}

async function getInvestorTokens(factoryAddress: string, investorAddress: string) {
  const signer = await connectWallet();
  const factory = new ethers.Contract(factoryAddress, TokenFactoryABI, signer);
  
  const allTokens = await factory.getAllTokens();
  const portfolio = [];
  
  for (const tokenInfo of allTokens) {
    const token = new ethers.Contract(tokenInfo.tokenAddress, ERC3643TokenABI, signer);
    const balance = await token.balanceOf(investorAddress);
    
    if (balance > 0n) {
      portfolio.push({
        name: tokenInfo.name,
        symbol: tokenInfo.symbol,
        balance: ethers.formatEther(balance),
        address: tokenInfo.tokenAddress
      });
    }
  }
  
  return portfolio;
}
```

## Troubleshooting

### Transfer Failed: "Identity not verified"
**Solution**: Register the recipient's identity first
```typescript
await identityRegistry.registerIdentity(recipientAddress, identityContract, countryCode);
```

### Transfer Failed: "Sender address is frozen"
**Solution**: Check and unfreeze if appropriate
```typescript
const isFrozen = await token.isFrozen(senderAddress);
if (isFrozen) {
  await token.setAddressFrozen(senderAddress, false);
}
```

### Transfer Failed: "Insufficient unfrozen balance"
**Solution**: Check frozen tokens and unfreeze if needed
```typescript
const frozen = await token.getFrozenTokens(senderAddress);
console.log("Frozen tokens:", ethers.formatEther(frozen));
await token.unfreezePartialTokens(senderAddress, frozen);
```

### Cannot Mint: "Identity not verified"
**Solution**: Register identity before minting
```typescript
await identityRegistry.registerIdentity(recipientAddress, identityContract, countryCode);
await token.mint(recipientAddress, amount);
```
