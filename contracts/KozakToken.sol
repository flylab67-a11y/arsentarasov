// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title KozakToken (ERC20) for Kosak Business Game
/// @notice Game currency, mintable only by authorized minters (Marketplace)
/// @dev Uses AccessControl for role-based minting permissions

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

contract KozakToken is ERC20, AccessControl {
    /// @notice Role identifier for accounts allowed to mint tokens
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");

    /// @notice Constructor that sets token details and grants admin role
    /// @param admin The address that will receive admin privileges
    constructor(address admin) ERC20("KozakToken", "KOZAK") {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
    }

    /// @notice Grants the minter role to an account (e.g., Marketplace)
    /// @param minter The address to grant the minter role
    function grantMinterRole(address minter) external onlyRole(DEFAULT_ADMIN_ROLE) {
        _grantRole(MINTER_ROLE, minter);
    }

    /// @notice Revokes the minter role from an account
    /// @param minter The address to revoke the minter role from
    function revokeMinterRole(address minter) external onlyRole(DEFAULT_ADMIN_ROLE) {
        _revokeRole(MINTER_ROLE, minter);
    }

    /// @notice Mint new tokens (only callable by accounts with MINTER_ROLE)
    /// @param to Address to receive tokens
    /// @param amount Amount to mint (in wei)
    function mint(address to, uint256 amount) external {
        require(hasRole(MINTER_ROLE, msg.sender), "Caller is not a minter");
        _mint(to, amount);
    }
}