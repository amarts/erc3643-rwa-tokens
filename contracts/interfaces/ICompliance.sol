// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface ICompliance {
    // Events
    event ComplianceModuleAdded(address indexed module);
    event ComplianceModuleRemoved(address indexed module);

    // Functions
    function canTransfer(
        address _from,
        address _to,
        uint256 _amount
    ) external view returns (bool);

    function transferred(
        address _from,
        address _to,
        uint256 _amount
    ) external;

    function created(address _to, uint256 _amount) external;

    function destroyed(address _from, uint256 _amount) external;

    function addModule(address _module) external;

    function removeModule(address _module) external;

    function isModuleBound(address _module) external view returns (bool);
}
