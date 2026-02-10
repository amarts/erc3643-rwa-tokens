// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "./interfaces/IIdentityRegistry.sol";
import "./interfaces/ICompliance.sol";

contract ERC3643Token is ERC20, Ownable {
    // Identity Registry
    IIdentityRegistry public identityRegistry;
    
    // Compliance contract
    ICompliance public compliance;
    
    // Token information
    string private _tokenName;
    string private _tokenSymbol;
    uint8 private _tokenDecimals;
    
    // Frozen tokens mapping
    mapping(address => bool) private _frozen;
    mapping(address => uint256) private _frozenTokens;
    
    // Paused state
    bool private _paused;

    // Events
    event IdentityRegistrySet(address indexed identityRegistry);
    event ComplianceSet(address indexed compliance);
    event AddressFrozen(address indexed addr, bool indexed isFrozen);
    event TokensFrozen(address indexed addr, uint256 amount);
    event TokensUnfrozen(address indexed addr, uint256 amount);
    event Paused(address account);
    event Unpaused(address account);
    event Minted(address indexed to, uint256 amount);
    event Burned(address indexed from, uint256 amount);

    modifier whenNotPaused() {
        require(!_paused, "Token is paused");
        _;
    }

    modifier whenPaused() {
        require(_paused, "Token is not paused");
        _;
    }

    constructor(
        string memory name_,
        string memory symbol_,
        uint8 decimals_,
        address _identityRegistry,
        address _compliance
    ) ERC20(name_, symbol_) Ownable(msg.sender) {
        _tokenName = name_;
        _tokenSymbol = symbol_;
        _tokenDecimals = decimals_;
        identityRegistry = IIdentityRegistry(_identityRegistry);
        compliance = ICompliance(_compliance);
        _paused = false;
    }

    function decimals() public view virtual override returns (uint8) {
        return _tokenDecimals;
    }

    function setIdentityRegistry(address _identityRegistry) external onlyOwner {
        require(_identityRegistry != address(0), "Invalid identity registry");
        identityRegistry = IIdentityRegistry(_identityRegistry);
        emit IdentityRegistrySet(_identityRegistry);
    }

    function setCompliance(address _compliance) external onlyOwner {
        require(_compliance != address(0), "Invalid compliance");
        compliance = ICompliance(_compliance);
        emit ComplianceSet(_compliance);
    }

    function pause() external onlyOwner whenNotPaused {
        _paused = true;
        emit Paused(msg.sender);
    }

    function unpause() external onlyOwner whenPaused {
        _paused = false;
        emit Unpaused(msg.sender);
    }

    function mint(address to, uint256 amount) external onlyOwner {
        require(identityRegistry.isVerified(to), "Identity not verified");
        _mint(to, amount);
        compliance.created(to, amount);
        emit Minted(to, amount);
    }

    function burn(address from, uint256 amount) external onlyOwner {
        _burn(from, amount);
        compliance.destroyed(from, amount);
        emit Burned(from, amount);
    }

    function freezePartialTokens(address addr, uint256 amount) external onlyOwner {
        require(balanceOf(addr) >= _frozenTokens[addr] + amount, "Insufficient balance");
        _frozenTokens[addr] += amount;
        emit TokensFrozen(addr, amount);
    }

    function unfreezePartialTokens(address addr, uint256 amount) external onlyOwner {
        require(_frozenTokens[addr] >= amount, "Insufficient frozen tokens");
        _frozenTokens[addr] -= amount;
        emit TokensUnfrozen(addr, amount);
    }

    function setAddressFrozen(address addr, bool freeze) external onlyOwner {
        _frozen[addr] = freeze;
        emit AddressFrozen(addr, freeze);
    }

    function isFrozen(address addr) external view returns (bool) {
        return _frozen[addr];
    }

    function getFrozenTokens(address addr) external view returns (uint256) {
        return _frozenTokens[addr];
    }

    function transfer(address to, uint256 amount) public virtual override whenNotPaused returns (bool) {
        address from = msg.sender;
        require(!_frozen[from], "Sender address is frozen");
        require(!_frozen[to], "Recipient address is frozen");
        require(identityRegistry.isVerified(from), "Sender identity not verified");
        require(identityRegistry.isVerified(to), "Recipient identity not verified");
        require(balanceOf(from) >= _frozenTokens[from] + amount, "Insufficient unfrozen balance");
        require(compliance.canTransfer(from, to, amount), "Transfer not compliant");

        _transfer(from, to, amount);
        compliance.transferred(from, to, amount);
        return true;
    }

    function transferFrom(
        address from,
        address to,
        uint256 amount
    ) public virtual override whenNotPaused returns (bool) {
        require(!_frozen[from], "Sender address is frozen");
        require(!_frozen[to], "Recipient address is frozen");
        require(identityRegistry.isVerified(from), "Sender identity not verified");
        require(identityRegistry.isVerified(to), "Recipient identity not verified");
        require(balanceOf(from) >= _frozenTokens[from] + amount, "Insufficient unfrozen balance");
        require(compliance.canTransfer(from, to, amount), "Transfer not compliant");

        _spendAllowance(from, msg.sender, amount);
        _transfer(from, to, amount);
        compliance.transferred(from, to, amount);
        return true;
    }

    function forcedTransfer(
        address from,
        address to,
        uint256 amount
    ) external onlyOwner returns (bool) {
        require(identityRegistry.isVerified(to), "Recipient identity not verified");
        
        _transfer(from, to, amount);
        compliance.transferred(from, to, amount);
        return true;
    }

    function batchTransfer(
        address[] calldata recipients,
        uint256[] calldata amounts
    ) external whenNotPaused {
        require(recipients.length == amounts.length, "Array length mismatch");
        require(!_frozen[msg.sender], "Sender address is frozen");
        require(identityRegistry.isVerified(msg.sender), "Sender identity not verified");

        for (uint256 i = 0; i < recipients.length; i++) {
            require(!_frozen[recipients[i]], "Recipient address is frozen");
            require(identityRegistry.isVerified(recipients[i]), "Recipient identity not verified");
            require(compliance.canTransfer(msg.sender, recipients[i], amounts[i]), "Transfer not compliant");
            
            _transfer(msg.sender, recipients[i], amounts[i]);
            compliance.transferred(msg.sender, recipients[i], amounts[i]);
        }
    }

    function paused() external view returns (bool) {
        return _paused;
    }
}
