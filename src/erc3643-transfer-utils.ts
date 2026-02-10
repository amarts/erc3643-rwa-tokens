/**
 * ERC3643 Token Transfer Utilities
 * 
 * This file contains TypeScript methods for transferring ERC3643 compliant tokens
 * with KYC verification. All transactions are signed using backend-stored private keys.
 * 
 * Integration Points:
 * - Import these methods into your RealEstate management application
 * - Use transferTokens() for ownership transfers
 * - Use transferFractionalTokens() for fractional asset transfers
 * - All KYC checks are performed on-chain via Identity Registry
 */

import { ethers } from 'ethers';

// Contract ABIs (minimal required functions)
const TOKEN_ABI = [
  'function transfer(address to, uint256 amount) returns (bool)',
  'function balanceOf(address account) view returns (uint256)',
  'function decimals() view returns (uint8)',
  'function identityRegistry() view returns (address)',
  'function compliance() view returns (address)',
];

const IDENTITY_REGISTRY_ABI = [
  'function isVerified(address userAddress) view returns (bool)',
  'function identity(address userAddress) view returns (address)',
];

const COMPLIANCE_ABI = [
  'function canTransfer(address from, address to, uint256 amount) view returns (bool)',
];

/**
 * Configuration interface for the transfer system
 */
interface TransferConfig {
  rpcUrl: string;              // Amoy RPC endpoint
  tokenContractAddress: string; // Deployed ERC3643 token contract
  chainId: number;              // 80002 for Amoy testnet
}

/**
 * User wallet information managed by backend
 */
interface UserWallet {
  address: string;
  privateKey: string;  // Stored securely in your backend
}

/**
 * Transfer result with transaction details
 */
interface TransferResult {
  success: boolean;
  transactionHash?: string;
  blockNumber?: number;
  error?: string;
  gasUsed?: string;
}

/**
 * Initialize provider and signer from backend-stored private key
 * 
 * @param config - Network configuration
 * @param privateKey - User's private key (from backend storage)
 * @returns Ethers wallet instance
 */
export function createWalletFromPrivateKey(
  config: TransferConfig,
  privateKey: string
): ethers.Wallet {
  const provider = new ethers.JsonRpcProvider(config.rpcUrl);
  const wallet = new ethers.Wallet(privateKey, provider);
  return wallet;
}

/**
 * Check if a user has completed KYC verification
 * 
 * This queries the on-chain Identity Registry to verify KYC status.
 * In your UI, you can show this status before allowing transfers.
 * 
 * @param config - Network configuration
 * @param tokenAddress - ERC3643 token contract address
 * @param userAddress - Address to check
 * @returns true if user is KYC verified
 */
export async function isUserKYCVerified(
  config: TransferConfig,
  tokenAddress: string,
  userAddress: string
): Promise<boolean> {
  try {
    // Validate addresses
    if (!ethers.isAddress(userAddress)) {
      throw new Error(`Invalid user address: ${userAddress}`);
    }
    if (!ethers.isAddress(tokenAddress)) {
      throw new Error(`Invalid token address: ${tokenAddress}`);
    }
    
    const provider = new ethers.JsonRpcProvider(config.rpcUrl);
    const tokenContract = new ethers.Contract(tokenAddress, TOKEN_ABI, provider);
    
    // Get the Identity Registry address from the token
    const identityRegistryAddress = await tokenContract.identityRegistry();
    
    const identityRegistry = new ethers.Contract(
      identityRegistryAddress,
      IDENTITY_REGISTRY_ABI,
      provider
    );
    
    // Check if user is verified in the registry
    const isVerified = await identityRegistry.isVerified(userAddress);
    
    console.log(`KYC Status for ${userAddress}: ${isVerified ? 'VERIFIED' : 'NOT VERIFIED'}`);
    return isVerified;
  } catch (error) {
    console.error('Error checking KYC status:', error);
    throw new Error(`Failed to check KYC status: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Check if a transfer is compliant (includes KYC and compliance module checks)
 * 
 * This performs all on-chain compliance checks before attempting a transfer.
 * Use this in your UI to show whether a transfer will succeed.
 * 
 * @param config - Network configuration
 * @param tokenAddress - ERC3643 token contract address
 * @param fromAddress - Sender address
 * @param toAddress - Recipient address
 * @param amount - Amount to transfer (in token units, not wei)
 * @returns true if transfer is compliant
 */
export async function checkTransferCompliance(
  config: TransferConfig,
  tokenAddress: string,
  fromAddress: string,
  toAddress: string,
  amount: string
): Promise<boolean> {
  try {
    // Validate addresses
    if (!ethers.isAddress(fromAddress)) {
      throw new Error(`Invalid sender address: ${fromAddress}`);
    }
    if (!ethers.isAddress(toAddress)) {
      throw new Error(`Invalid recipient address: ${toAddress}`);
    }
    if (!ethers.isAddress(tokenAddress)) {
      throw new Error(`Invalid token address: ${tokenAddress}`);
    }
    
    const provider = new ethers.JsonRpcProvider(config.rpcUrl);
    const tokenContract = new ethers.Contract(tokenAddress, TOKEN_ABI, provider);
    
    // Get contract addresses
    const identityRegistryAddress = await tokenContract.identityRegistry();
    const complianceAddress = await tokenContract.compliance();
    const decimals = await tokenContract.decimals();
    
    // Convert amount to wei
    const amountInWei = ethers.parseUnits(amount, decimals);
    
    // Check KYC for both sender and recipient
    const identityRegistry = new ethers.Contract(
      identityRegistryAddress,
      IDENTITY_REGISTRY_ABI,
      provider
    );
    
    const senderVerified = await identityRegistry.isVerified(fromAddress);
    const recipientVerified = await identityRegistry.isVerified(toAddress);
    
    if (!senderVerified) {
      console.log(`❌ Sender ${fromAddress} is not KYC verified`);
      return false;
    }
    
    if (!recipientVerified) {
      console.log(`❌ Recipient ${toAddress} is not KYC verified`);
      return false;
    }
    
    // Check compliance module
    const complianceContract = new ethers.Contract(
      complianceAddress,
      COMPLIANCE_ABI,
      provider
    );
    
    const canTransfer = await complianceContract.canTransfer(
      fromAddress,
      toAddress,
      amountInWei
    );
    
    if (!canTransfer) {
      console.log(`❌ Transfer fails compliance checks`);
      return false;
    }
    
    console.log(`✅ Transfer is compliant`);
    return true;
  } catch (error) {
    console.error('Error checking transfer compliance:', error);
    throw new Error(`Failed to check compliance: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Get token balance for a user
 * 
 * @param config - Network configuration
 * @param tokenAddress - ERC3643 token contract address
 * @param userAddress - Address to check balance
 * @returns Balance as a string (in token units, not wei)
 */
export async function getTokenBalance(
  config: TransferConfig,
  tokenAddress: string,
  userAddress: string
): Promise<string> {
  try {
    // Validate addresses
    if (!ethers.isAddress(userAddress)) {
      throw new Error(`Invalid user address: ${userAddress}`);
    }
    if (!ethers.isAddress(tokenAddress)) {
      throw new Error(`Invalid token address: ${tokenAddress}`);
    }
    
    const provider = new ethers.JsonRpcProvider(config.rpcUrl);
    const tokenContract = new ethers.Contract(tokenAddress, TOKEN_ABI, provider);
    
    const decimals = await tokenContract.decimals();
    const balance = await tokenContract.balanceOf(userAddress);
    
    // Convert from wei to token units
    const formattedBalance = ethers.formatUnits(balance, decimals);
    
    console.log(`Balance of ${userAddress}: ${formattedBalance} tokens`);
    return formattedBalance;
  } catch (error) {
    console.error('Error getting balance:', error);
    throw new Error(`Failed to get balance: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Transfer whole tokens between KYC-verified users
 * 
 * INTEGRATION EXAMPLE:
 * ```
 * const result = await transferTokens(config, senderWallet, recipientAddress, "100");
 * if (result.success) {
 *   // Update your database with transaction hash
 *   // Show success message to user
 * }
 * ```
 * 
 * @param config - Network configuration
 * @param senderWallet - Sender's wallet info (from backend)
 * @param recipientAddress - Recipient's address
 * @param amount - Amount to transfer (e.g., "100" for 100 tokens)
 * @returns Transfer result with transaction details
 */
export async function transferTokens(
  config: TransferConfig,
  senderWallet: UserWallet,
  recipientAddress: string,
  amount: string
): Promise<TransferResult> {
  try {
    // Validate addresses
    if (!ethers.isAddress(senderWallet.address)) {
      throw new Error(`Invalid sender address: ${senderWallet.address}`);
    }
    if (!ethers.isAddress(recipientAddress)) {
      throw new Error(`Invalid recipient address: ${recipientAddress}`);
    }
    if (!ethers.isAddress(config.tokenContractAddress)) {
      throw new Error(`Invalid token contract address: ${config.tokenContractAddress}`);
    }
    
    console.log(`\n🔄 Initiating token transfer...`);
    console.log(`From: ${senderWallet.address}`);
    console.log(`To: ${recipientAddress}`);
    console.log(`Amount: ${amount} tokens`);
    
    // Create wallet from private key
    const wallet = createWalletFromPrivateKey(config, senderWallet.privateKey);
    const tokenContract = new ethers.Contract(
      config.tokenContractAddress,
      TOKEN_ABI,
      wallet
    );
    
    // Get decimals for proper amount conversion
    const decimals = await tokenContract.decimals();
    const amountInWei = ethers.parseUnits(amount, decimals);
    
    // Pre-flight compliance check
    const isCompliant = await checkTransferCompliance(
      config,
      config.tokenContractAddress,
      senderWallet.address,
      recipientAddress,
      amount
    );
    
    if (!isCompliant) {
      return {
        success: false,
        error: 'Transfer failed compliance checks (KYC or compliance rules)'
      };
    }
    
    // Execute transfer (signed with backend private key)
    console.log(`\n📝 Signing and sending transaction...`);
    const tx = await tokenContract.transfer(recipientAddress, amountInWei);
    
    console.log(`⏳ Transaction submitted: ${tx.hash}`);
    console.log(`   Waiting for confirmation...`);
    
    // Wait for transaction confirmation
    const receipt = await tx.wait();
    
    console.log(`✅ Transfer successful!`);
    console.log(`   Transaction Hash: ${receipt.hash}`);
    console.log(`   Block Number: ${receipt.blockNumber}`);
    console.log(`   Gas Used: ${receipt.gasUsed.toString()}`);
    
    return {
      success: true,
      transactionHash: receipt.hash,
      blockNumber: receipt.blockNumber,
      gasUsed: receipt.gasUsed.toString()
    };
    
  } catch (error) {
    console.error('❌ Transfer failed:', error);
    
    // Parse error message for common issues
    let errorMessage = error instanceof Error ? error.message : String(error);
    if (errorMessage.includes('insufficient funds')) {
      errorMessage = 'Insufficient token balance';
    } else if (errorMessage.includes('KYC')) {
      errorMessage = 'KYC verification required for sender or recipient';
    }
    
    return {
      success: false,
      error: errorMessage
    };
  }
}

/**
 * Transfer fractional tokens for real estate ownership
 * 
 * This is specifically designed for fractional real estate ownership.
 * Example: Transfer 0.25 tokens representing 25% ownership of a property.
 * 
 * INTEGRATION EXAMPLE:
 * ```
 * // Transfer 25% ownership (0.25 tokens)
 * const result = await transferFractionalTokens(
 *   config, 
 *   sellerWallet, 
 *   buyerAddress, 
 *   "0.25",
 *   "Property-ABC-123"
 * );
 * ```
 * 
 * @param config - Network configuration
 * @param senderWallet - Seller's wallet info
 * @param recipientAddress - Buyer's address
 * @param fractionalAmount - Fractional amount (e.g., "0.25" for 25%)
 * @param propertyId - Property identifier for logging
 * @returns Transfer result with transaction details
 */
export async function transferFractionalTokens(
  config: TransferConfig,
  senderWallet: UserWallet,
  recipientAddress: string,
  fractionalAmount: string,
  propertyId?: string
): Promise<TransferResult> {
  try {
    const propertyLabel = propertyId ? ` for property ${propertyId}` : '';
    console.log(`\n🏠 Initiating fractional ownership transfer${propertyLabel}...`);
    console.log(`From: ${senderWallet.address}`);
    console.log(`To: ${recipientAddress}`);
    console.log(`Fractional Amount: ${fractionalAmount} tokens (${parseFloat(fractionalAmount) * 100}% ownership)`);
    
    // Validate fractional amount
    const fractional = parseFloat(fractionalAmount);
    if (fractional <= 0 || fractional > 1) {
      console.warn(`⚠️  Note: Amount ${fractionalAmount} is outside typical fractional range (0-1)`);
    }
    
    // Use the standard transfer function
    return await transferTokens(
      config,
      senderWallet,
      recipientAddress,
      fractionalAmount
    );
    
  } catch (error) {
    console.error('❌ Fractional transfer failed:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

/**
 * Batch transfer tokens to multiple recipients
 * 
 * Useful for initial distribution or airdrops to KYC-verified investors.
 * 
 * @param config - Network configuration
 * @param senderWallet - Sender's wallet info
 * @param transfers - Array of recipient addresses and amounts
 * @returns Array of transfer results
 */
export async function batchTransferTokens(
  config: TransferConfig,
  senderWallet: UserWallet,
  transfers: Array<{ recipient: string; amount: string }>
): Promise<TransferResult[]> {
  console.log(`\n📦 Initiating batch transfer of ${transfers.length} transactions...`);
  
  const results: TransferResult[] = [];
  
  for (let i = 0; i < transfers.length; i++) {
    const { recipient, amount } = transfers[i];
    console.log(`\n[${i + 1}/${transfers.length}] Processing transfer to ${recipient}...`);
    
    const result = await transferTokens(
      config,
      senderWallet,
      recipient,
      amount
    );
    
    results.push(result);
    
    // Add delay between transactions to avoid nonce issues
    if (i < transfers.length - 1) {
      console.log('   Waiting 2 seconds before next transfer...');
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }
  
  // Summary
  const successful = results.filter(r => r.success).length;
  console.log(`\n📊 Batch Transfer Summary:`);
  console.log(`   Total: ${transfers.length}`);
  console.log(`   Successful: ${successful}`);
  console.log(`   Failed: ${transfers.length - successful}`);
  
  return results;
}

/**
 * Estimate gas for a token transfer
 * 
 * Useful for showing users estimated transaction costs in your UI
 * 
 * @param config - Network configuration
 * @param senderWallet - Sender's wallet info
 * @param recipientAddress - Recipient's address
 * @param amount - Amount to transfer
 * @returns Estimated gas cost in MATIC
 */
export async function estimateTransferGas(
  config: TransferConfig,
  senderWallet: UserWallet,
  recipientAddress: string,
  amount: string
): Promise<string> {
  try {
    // Validate addresses
    if (!ethers.isAddress(senderWallet.address)) {
      throw new Error(`Invalid sender address: ${senderWallet.address}`);
    }
    if (!ethers.isAddress(recipientAddress)) {
      throw new Error(`Invalid recipient address: ${recipientAddress}`);
    }
    if (!ethers.isAddress(config.tokenContractAddress)) {
      throw new Error(`Invalid token contract address: ${config.tokenContractAddress}`);
    }
    
    const wallet = createWalletFromPrivateKey(config, senderWallet.privateKey);
    if (!wallet || !wallet.provider) throw new Error(`wallet/provider null`);

    const tokenContract = new ethers.Contract(
      config.tokenContractAddress,
      TOKEN_ABI,
      wallet
    );
    
    const decimals = await tokenContract.decimals();
    const amountInWei = ethers.parseUnits(amount, decimals);
    
    // Estimate gas
    const gasEstimate = await tokenContract.transfer.estimateGas(
      recipientAddress,
      amountInWei
    );
    
    // Get current gas price
    const feeData = await wallet.provider.getFeeData();
    const gasPrice = feeData.gasPrice;
    if (!gasPrice) throw new Error(`gasPrice null`);
    
    // Calculate total cost in wei
    const gasCostWei = gasEstimate * gasPrice;
    
    // Convert to MATIC
    const gasCostMatic = ethers.formatEther(gasCostWei);
    
    console.log(`⛽ Estimated Gas: ${gasEstimate.toString()} units`);
    console.log(`💰 Estimated Cost: ${gasCostMatic} MATIC`);
    
    return gasCostMatic;
  } catch (error) {
    console.error('Error estimating gas:', error);
    throw new Error(`Failed to estimate gas: ${error instanceof Error ? error.message : String(error)}`);
  }
}
