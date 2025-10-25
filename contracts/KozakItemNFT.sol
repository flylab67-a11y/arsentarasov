// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Kozak Item NFT (ERC721) for Kosak Business Game
/// @notice Represents unique crafted items (Sabre, Staff, etc.)
/// @dev Minting restricted to MINTER_ROLE (Crafting), burning to BURNER_ROLE (Marketplace)

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

contract KozakItemNFT is ERC721, AccessControl {
    /// @notice Role identifier for accounts allowed to mint items
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    /// @notice Role identifier for accounts allowed to burn items
    bytes32 public constant BURNER_ROLE = keccak256("BURNER_ROLE");

    /// @notice Counter for token IDs
    uint256 private _tokenIdCounter;

    /// @notice Struct describing item info
    struct ItemData {
        string name;
        string metadataURI;
    }

    /// @notice Mapping from token ID to item data
    mapping(uint256 => ItemData) public itemDetails;

    /// @notice Constructor assigns admin role
    /// @param admin The address that will receive admin privileges
    constructor(address admin) ERC721("KozakItem", "KITEM") {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
    }

    /// @notice Grant minter role (e.g., to Crafting contract)
    function grantMinterRole(address minter) external onlyRole(DEFAULT_ADMIN_ROLE) {
        _grantRole(MINTER_ROLE, minter);
    }

    /// @notice Grant burner role (e.g., to Marketplace contract)
    function grantBurnerRole(address burner) external onlyRole(DEFAULT_ADMIN_ROLE) {
        _grantRole(BURNER_ROLE, burner);
    }

    /// @notice Mint a new unique item (only from MINTER_ROLE)
    function mintItem(address to, string memory name, string memory metadataURI)
        external
        returns (uint256)
    {
        require(hasRole(MINTER_ROLE, msg.sender), "Caller is not a minter");
        _tokenIdCounter++;
        uint256 newItemId = _tokenIdCounter;
        _safeMint(to, newItemId);

        itemDetails[newItemId] = ItemData(name, metadataURI);

        return newItemId;
    }

    /// @notice Burn an item (only from BURNER_ROLE, e.g., Marketplace sale)
    function burnItem(uint256 tokenId) external {
        require(hasRole(BURNER_ROLE, msg.sender), "Caller is not a burner");
        _burn(tokenId);
        delete itemDetails[tokenId];
    }

    /// @notice Return metadata URI for a given token
    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        require(_exists(tokenId), "Item does not exist");
        return itemDetails[tokenId].metadataURI;
    }
}