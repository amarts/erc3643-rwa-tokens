// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "./interfaces/IIdentityRegistry.sol";

contract IdentityRegistry is IIdentityRegistry, Ownable {
    // Mapping from user address to identity contract address
    mapping(address => address) private _identities;
    
    // Mapping from user address to country code
    mapping(address => uint16) private _countries;
    
    // Mapping to track registered addresses
    mapping(address => bool) private _registered;

    constructor() Ownable(msg.sender) {}

    function registerIdentity(
        address _userAddress,
        address _identity,
        uint16 _country
    ) external override onlyOwner {
        require(_userAddress != address(0), "Invalid user address");
        require(_identity != address(0), "Invalid identity address");
        require(!_registered[_userAddress], "Identity already registered");

        _identities[_userAddress] = _identity;
        _countries[_userAddress] = _country;
        _registered[_userAddress] = true;

        emit IdentityRegistered(_userAddress, _identity);
        emit CountryUpdated(_userAddress, _country);
    }

    function deleteIdentity(address _userAddress) external override onlyOwner {
        require(_registered[_userAddress], "Identity not registered");

        address oldIdentity = _identities[_userAddress];
        delete _identities[_userAddress];
        delete _countries[_userAddress];
        delete _registered[_userAddress];

        emit IdentityRemoved(_userAddress, oldIdentity);
    }

    function updateIdentity(address _userAddress, address _identity) external override onlyOwner {
        require(_registered[_userAddress], "Identity not registered");
        require(_identity != address(0), "Invalid identity address");

        address oldIdentity = _identities[_userAddress];
        _identities[_userAddress] = _identity;

        emit IdentityUpdated(_userAddress, oldIdentity, _identity);
    }

    function updateCountry(address _userAddress, uint16 _country) external override onlyOwner {
        require(_registered[_userAddress], "Identity not registered");

        _countries[_userAddress] = _country;

        emit CountryUpdated(_userAddress, _country);
    }

    function isVerified(address _userAddress) external view override returns (bool) {
        return _registered[_userAddress] && _identities[_userAddress] != address(0);
    }

    function identity(address _userAddress) external view override returns (address) {
        return _identities[_userAddress];
    }

    function investorCountry(address _userAddress) external view override returns (uint16) {
        return _countries[_userAddress];
    }

    function batchRegisterIdentity(
        address[] calldata _userAddresses,
        address[] calldata identityAddresses,
        uint16[] calldata countryCodes
    ) external override onlyOwner {
        require(
            _userAddresses.length == identityAddresses.length &&
            _userAddresses.length == countryCodes.length,
            "Array length mismatch"
        );

        for (uint256 i = 0; i < _userAddresses.length; i++) {
            if (!_registered[_userAddresses[i]] && 
                _userAddresses[i] != address(0) && 
                identityAddresses[i] != address(0)) {
                
                _identities[_userAddresses[i]] = identityAddresses[i];
                _countries[_userAddresses[i]] = countryCodes[i];
                _registered[_userAddresses[i]] = true;

                emit IdentityRegistered(_userAddresses[i], identityAddresses[i]);
                emit CountryUpdated(_userAddresses[i], countryCodes[i]);
            }
        }
    }
}
