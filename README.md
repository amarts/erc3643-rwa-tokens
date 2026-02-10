# ERC3643 Real-World Asset (RWA) Token Implementation

A TypeScript-based implementation of ERC3643 (T-REX) security tokens for tokenizing real-world assets on Polygon and Arbitrum networks.

## Overview

This project provides a complete implementation of the ERC3643 standard, which is specifically designed for security tokens with built-in compliance and identity verification features. It's ideal for tokenizing real-world assets such as:

- Real Estate
- Fine Art
- Commodities
- Private Equity
- Bonds
- Any other regulated securities

## Features

- ✅ **ERC3643 Compliance**: Full implementation of the T-REX security token standard
- ✅ **Identity Registry**: Built-in KYC/AML compliance through identity verification
- ✅ **Compliance Module**: Customizable transfer restrictions and rules
- ✅ **Token Factory**: Deploy multiple RWA tokens for different assets
- ✅ **Freezing Mechanism**: Freeze entire addresses or partial token amounts
- ✅ **Batch Operations**: Efficient batch transfers and identity registration
- ✅ **Pause Functionality**: Emergency pause mechanism for security
- ✅ **Multi-Network Support**: Deploy on Polygon, Arbitrum, or any EVM chain

## Project Structure

```
erc3643-rwa-tokens/
├── contracts/
│   ├── ERC3643Token.sol          # Main token contract
│   ├── IdentityRegistry.sol      # Identity management
│   ├── Compliance.sol            # Compliance rules
│   ├── TokenFactory.sol          # Factory for deploying multiple tokens
│   └── interfaces/
│       ├── IIdentityRegistry.sol
│       └── ICompliance.sol
├── scripts/
│   ├── deploy.ts                 # Deployment script
│   └── interact.ts               # Interaction examples
├── test/
│   └── ERC3643Token.test.ts      # Comprehensive tests
├── hardhat.config.ts
├── package.json
└── tsconfig.json
```

## Installation

1. Clone the repository and navigate to the project directory:

```bash
cd erc3643-rwa-tokens
```

2. Install dependencies:

```bash
npm install
```

3. Create a `.env` file based on `.env.example`:

```bash
cp .env.example .env
```

4. Configure your `.env` file with your private key and RPC URLs:

```env
POLYGON_RPC_URL=https://polygon-rpc.com
ARBITRUM_RPC_URL=https://arb1.arbitrum.io/rpc
PRIVATE_KEY=your_private_key_here
POLYGONSCAN_API_KEY=your_api_key
ARBISCAN_API_KEY=your_api_key
```

## Compile Contracts

```bash
npm run compile
```

## Run Tests

```bash
npm test
```

## Deployment

### Deploy to Local Hardhat Network

1. Start local node:
```bash
npx hardhat node
```

2. Deploy contracts:
```bash
npm run deploy:local
```

### Deploy to Polygon

```bash
npm run deploy:polygon
```

### Deploy to Arbitrum

```bash
npm run deploy:arbitrum
```

The deployment script will:
1. Deploy the Token Factory
2. Deploy three example tokens (Real Estate, Art, Gold)
3. Each token gets its own Identity Registry and Compliance module
4. Output all contract addresses

## Usage Examples

### 1. Deploy a New RWA Token

```typescript
import { ethers } from "hardhat";

const tokenFactory = await ethers.getContractAt("TokenFactory", FACTORY_ADDRESS);

// Deploy a new token for a specific real-world asset
const tx = await tokenFactory.deployToken(
  "Real Estate Token - Luxury Apartment NYC",  // Token name
  "RET-NYC-001",                                // Token symbol
  18,                                           // Decimals
  "real-estate"                                 // Asset type
);

await tx.wait();
const allTokens = await tokenFactory.getAllTokens();
const newToken = allTokens[allTokens.length - 1];

console.log("New token deployed at:", newToken.tokenAddress);
```

### 2. Register Investor Identity (KYC)

```typescript
const identityRegistry = await ethers.getContractAt(
  "IdentityRegistry",
  IDENTITY_REGISTRY_ADDRESS
);

// Register a single investor
await identityRegistry.registerIdentity(
  investorAddress,        // Investor's wallet address
  identityContractAddr,   // Identity contract (or wallet for simplicity)
  840                     // Country code (840 = USA)
);

// Batch register multiple investors
await identityRegistry.batchRegisterIdentity(
  [investor1, investor2, investor3],
  [identity1, identity2, identity3],
  [840, 826, 276]  // USA, UK, Germany
);
```

### 3. Mint Tokens

```typescript
const token = await ethers.getContractAt("ERC3643Token", TOKEN_ADDRESS);

// Mint tokens to a verified investor
const amount = ethers.parseEther("1000");
await token.mint(investorAddress, amount);
```

### 4. Transfer Tokens

```typescript
// Regular transfer (both parties must be verified)
const amount = ethers.parseEther("100");
await token.connect(investor).transfer(recipientAddress, amount);

// Batch transfer to multiple recipients
const recipients = [addr1, addr2, addr3];
const amounts = [
  ethers.parseEther("100"),
  ethers.parseEther("200"),
  ethers.parseEther("150")
];
await token.connect(investor).batchTransfer(recipients, amounts);

// Forced transfer (admin only, bypasses some checks)
await token.forcedTransfer(fromAddress, toAddress, amount);
```

### 5. Freeze Tokens

```typescript
// Freeze partial tokens (investor can't transfer these)
const freezeAmount = ethers.parseEther("500");
await token.freezePartialTokens(investorAddress, freezeAmount);

// Unfreeze tokens
await token.unfreezePartialTokens(investorAddress, ethers.parseEther("200"));

// Freeze entire address
await token.setAddressFrozen(investorAddress, true);

// Unfreeze address
await token.setAddressFrozen(investorAddress, false);
```

### 6. Pause Token Transfers

```typescript
// Pause all transfers (emergency)
await token.pause();

// Resume transfers
await token.unpause();
```

### 7. Query Token Information

```typescript
// Get balance
const balance = await token.balanceOf(investorAddress);

// Check if address is verified
const isVerified = await identityRegistry.isVerified(investorAddress);

// Get frozen tokens
const frozenAmount = await token.getFrozenTokens(investorAddress);

// Check if address is frozen
const isFrozen = await token.isFrozen(investorAddress);

// Get investor country
const country = await identityRegistry.investorCountry(investorAddress);
```

### 8. Get All Deployed Tokens

```typescript
// Get all tokens from factory
const allTokens = await tokenFactory.getAllTokens();

// Get tokens by asset type
const realEstateTokens = await tokenFactory.getTokensByAssetType("real-estate");
const artTokens = await tokenFactory.getTokensByAssetType("art");

// Get token info
const tokenInfo = await tokenFactory.getTokenInfo(tokenAddress);
console.log(tokenInfo.name, tokenInfo.symbol);
```

## Key Features Explained

### Identity Registry
The Identity Registry manages KYC/AML compliance by:
- Registering verified investor addresses
- Linking addresses to identity contracts
- Tracking investor country/jurisdiction
- Enabling batch registration for efficiency

### Compliance Module
The Compliance module ensures:
- Only verified investors can hold/transfer tokens
- Custom transfer restrictions can be added
- All transfers are checked for compliance before execution
- Hooks for tracking token creation and destruction

### Token Freezing
Two types of freezing:
1. **Address Freeze**: Completely prevents an address from transferring
2. **Partial Freeze**: Locks specific token amounts while allowing transfers of unfrozen balance

### Multi-Token Architecture
The TokenFactory allows you to:
- Deploy separate tokens for each real-world asset
- Each token has its own identity registry and compliance rules
- Users can own multiple different RWA tokens
- Organize tokens by asset type (real-estate, art, commodities, etc.)

## Network Support

### Polygon Mainnet
- Chain ID: 137
- RPC: https://polygon-rpc.com
- Block Explorer: https://polygonscan.com

### Arbitrum One
- Chain ID: 42161
- RPC: https://arb1.arbitrum.io/rpc
- Block Explorer: https://arbiscan.io

### Testnets
- Polygon Mumbai (Chain ID: 80001)
- Arbitrum Goerli (Chain ID: 421613)

## Country Codes Reference

Common country codes for investor registration:
- 🇺🇸 USA: 840
- 🇬🇧 UK: 826
- 🇩🇪 Germany: 276
- 🇫🇷 France: 250
- 🇯🇵 Japan: 392
- 🇨🇳 China: 156
- 🇮🇳 India: 356
- 🇨🇦 Canada: 124
- 🇦🇺 Australia: 036

[Full list: ISO 3166-1 numeric codes](https://en.wikipedia.org/wiki/ISO_3166-1_numeric)

## Security Considerations

1. **Private Key Management**: Never commit private keys to version control
2. **Admin Controls**: The token owner has significant powers (minting, freezing, pausing)
3. **Identity Verification**: Implement proper KYC/AML procedures before registering identities
4. **Audit**: Consider auditing contracts before mainnet deployment
5. **Compliance**: Ensure your token complies with local securities regulations

## Testing

The test suite includes comprehensive tests for:
- Token deployment and configuration
- Identity registration (single and batch)
- Minting and burning
- Transfers (regular, batch, forced)
- Freezing mechanisms
- Pause functionality
- Token factory operations

Run tests with:
```bash
npm test
```

## Interacting with Deployed Contracts

After deployment, update the addresses in `scripts/interact.ts` and run:

```bash
npx hardhat run scripts/interact.ts --network polygon
```

This will demonstrate:
- Registering investor identities
- Minting tokens
- Transferring tokens
- Freezing tokens
- Batch operations

## License

MIT

## Support

For questions or issues, please open an issue on the repository.

## Disclaimer

This is example code for educational purposes. Ensure proper legal and technical review before using for production, especially for regulated securities.
