// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IIdentityRegistry {
    // Events
    event IdentityRegistered(address indexed investorAddress, address indexed identity);
    event IdentityRemoved(address indexed investorAddress, address indexed identity);
    event IdentityUpdated(address indexed investorAddress, address indexed oldIdentity, address indexed newIdentity);
    event CountryUpdated(address indexed investorAddress, uint16 country);

    // Functions
    function registerIdentity(
        address _userAddress,
        address _identity,
        uint16 _country
    ) external;

    function deleteIdentity(address _userAddress) external;

    function updateIdentity(address _userAddress, address _identity) external;

    function updateCountry(address _userAddress, uint16 _country) external;

    function isVerified(address _userAddress) external view returns (bool);

    function identity(address _userAddress) external view returns (address);

    function investorCountry(address _userAddress) external view returns (uint16);

    function batchRegisterIdentity(
        address[] calldata _userAddresses,
        address[] calldata identityAddresses,
        uint16[] calldata countryCodes
    ) external;
}
