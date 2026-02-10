// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "./ERC3643Token.sol";
import "./IdentityRegistry.sol";
import "./Compliance.sol";

contract TokenFactory is Ownable {
    // Struct to store token information
    struct TokenInfo {
        address tokenAddress;
        address identityRegistry;
        address compliance;
        string name;
        string symbol;
        uint256 deployedAt;
    }

    // Array of all deployed tokens
    TokenInfo[] public deployedTokens;
    
    // Mapping from token address to index
    mapping(address => uint256) public tokenIndex;
    
    // Mapping from asset type to token addresses
    mapping(string => address[]) public assetTypeTokens;

    // Events
    event TokenDeployed(
        address indexed tokenAddress,
        address indexed identityRegistry,
        address indexed compliance,
        string name,
        string symbol,
        string assetType
    );

    constructor() Ownable(msg.sender) {}

    /**
     * @dev Deploy a new ERC3643 token for a specific real-world asset
     * @param name Token name (e.g., "Real Estate Token - Property A")
     * @param symbol Token symbol (e.g., "RET-A")
     * @param decimals Token decimals
     * @param assetType Type of asset (e.g., "real-estate", "art", "commodities")
     */
    function deployToken(
        string memory name,
        string memory symbol,
        uint8 decimals,
        string memory assetType
    ) external onlyOwner returns (address, address, address) {
        // Deploy Identity Registry
        IdentityRegistry identityRegistry = new IdentityRegistry();
        
        // Deploy Compliance
        Compliance compliance = new Compliance();
        
        // Deploy Token
        ERC3643Token token = new ERC3643Token(
            name,
            symbol,
            decimals,
            address(identityRegistry),
            address(compliance)
        );

        // Transfer ownership of components to factory owner
        identityRegistry.transferOwnership(owner());
        compliance.transferOwnership(owner());
        token.transferOwnership(owner());

        // Store token info
        TokenInfo memory info = TokenInfo({
            tokenAddress: address(token),
            identityRegistry: address(identityRegistry),
            compliance: address(compliance),
            name: name,
            symbol: symbol,
            deployedAt: block.timestamp
        });

        tokenIndex[address(token)] = deployedTokens.length;
        deployedTokens.push(info);
        assetTypeTokens[assetType].push(address(token));

        emit TokenDeployed(
            address(token),
            address(identityRegistry),
            address(compliance),
            name,
            symbol,
            assetType
        );

        return (address(token), address(identityRegistry), address(compliance));
    }

    /**
     * @dev Get all deployed tokens
     */
    function getAllTokens() external view returns (TokenInfo[] memory) {
        return deployedTokens;
    }

    /**
     * @dev Get tokens by asset type
     */
    function getTokensByAssetType(string memory assetType) external view returns (address[] memory) {
        return assetTypeTokens[assetType];
    }

    /**
     * @dev Get token information
     */
    function getTokenInfo(address tokenAddress) external view returns (TokenInfo memory) {
        uint256 index = tokenIndex[tokenAddress];
        require(deployedTokens[index].tokenAddress == tokenAddress, "Token not found");
        return deployedTokens[index];
    }

    /**
     * @dev Get total number of deployed tokens
     */
    function getTokenCount() external view returns (uint256) {
        return deployedTokens.length;
    }
}
