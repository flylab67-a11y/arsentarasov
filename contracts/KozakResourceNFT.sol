// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Kozak Resource NFT (ERC1155) for Kosak Business Game
/// @notice Represents basic resources (Wood, Iron, Gold, etc.)
/// @dev Minting/burning restricted to OPERATOR_ROLE (Crafting contract)

import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

contract KozakResourceNFT is ERC1155, AccessControl {
    /// @notice Role identifier for accounts allowed to mint/burn resources
    bytes32 public constant OPERATOR_ROLE = keccak256("OPERATOR_ROLE");

    /// @notice Enum of available resource types (as per TZ)
    /// @dev 0:Wood, 1:Iron, 2:Gold, 3:Leather, 4:Stone, 5:Diamond
    enum ResourceType { Wood, Iron, Gold, Leather, Stone, Diamond }

    /// @notice Constructor assigns admin role and sets URI template
    /// @param admin The address that will receive admin privileges
    constructor(address admin) ERC1155("ipfs://kozak-resources/{id}.json") {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
    }

    /// @notice Grant operator permission to a contract (e.g., Crafting)
    /// @param operator The address to grant the operator role
    function grantOperatorRole(address operator) external onlyRole(DEFAULT_ADMIN_ROLE) {
        _grantRole(OPERATOR_ROLE, operator);
    }

    /// @notice Mint resource NFT to player (only from allowed operators)
    /// @param to Player's address
    /// @param id Resource ID (e.g., 0 for Wood)
    /// @param amount Quantity to mint
    function mintResource(address to, uint256 id, uint256 amount) external {
        require(hasRole(OPERATOR_ROLE, msg.sender), "Caller is not an operator");
        _mint(to, id, amount, "");
    }

    /// @notice Burn resource NFT (used during crafting)
    /// @param from Player's address
    /// @param id Resource ID
    /// @param amount Quantity to burn
    function burnResource(address from, uint256 id, uint256 amount) external {
        require(hasRole(OPERATOR_ROLE, msg.sender), "Caller is not an operator");
        _burn(from, id, amount);
    }
}