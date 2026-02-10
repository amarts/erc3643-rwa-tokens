// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "./interfaces/ICompliance.sol";

contract Compliance is ICompliance, Ownable {
    // Array of bound compliance modules
    address[] private _modules;
    
    // Mapping to check if module is bound
    mapping(address => bool) private _moduleBound;

    constructor() Ownable(msg.sender) {}

    function canTransfer(
        address _from,
        address _to,
        uint256 _amount
    ) external view override returns (bool) {
        // Basic checks
        if (_from == address(0) || _to == address(0)) {
            return false;
        }
        
        if (_amount == 0) {
            return false;
        }

        // Check all bound modules
        for (uint256 i = 0; i < _modules.length; i++) {
            // In a real implementation, you would call module's canTransfer
            // For this basic implementation, we assume all modules approve
        }

        return true;
    }

    function transferred(
        address _from,
        address _to,
        uint256 _amount
    ) external override {
        // Notify all bound modules about the transfer
        for (uint256 i = 0; i < _modules.length; i++) {
            // In a real implementation, you would call module's transferred
        }
    }

    function created(address _to, uint256 _amount) external override {
        // Notify all bound modules about token creation
        for (uint256 i = 0; i < _modules.length; i++) {
            // In a real implementation, you would call module's created
        }
    }

    function destroyed(address _from, uint256 _amount) external override {
        // Notify all bound modules about token destruction
        for (uint256 i = 0; i < _modules.length; i++) {
            // In a real implementation, you would call module's destroyed
        }
    }

    function addModule(address _module) external override onlyOwner {
        require(_module != address(0), "Invalid module address");
        require(!_moduleBound[_module], "Module already bound");

        _modules.push(_module);
        _moduleBound[_module] = true;

        emit ComplianceModuleAdded(_module);
    }

    function removeModule(address _module) external override onlyOwner {
        require(_moduleBound[_module], "Module not bound");

        for (uint256 i = 0; i < _modules.length; i++) {
            if (_modules[i] == _module) {
                _modules[i] = _modules[_modules.length - 1];
                _modules.pop();
                break;
            }
        }

        _moduleBound[_module] = false;

        emit ComplianceModuleRemoved(_module);
    }

    function isModuleBound(address _module) external view override returns (bool) {
        return _moduleBound[_module];
    }

    function getModules() external view returns (address[] memory) {
        return _modules;
    }
}
