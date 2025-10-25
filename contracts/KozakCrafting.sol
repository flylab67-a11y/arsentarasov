// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Kozak Crafting contract for Kosak Business Game
/// @notice Handles resource searching and item crafting
/// @dev Uses AccessControl for recipe management

import "@openzeppelin/contracts/access/AccessControl.sol";
import "./KozakResourceNFT.sol";
import "./KozakItemNFT.sol";

contract KozakCrafting is AccessControl {
    /// @notice Reference to ResourceNFT contract
    KozakResourceNFT public immutable resourceContract;
    /// @notice Reference to ItemNFT contract
    KozakItemNFT public immutable itemContract;

    /// @notice Cooldown time between searches
    uint256 public constant SEARCH_COOLDOWN = 60 seconds;

    /// @notice Track last search time per player
    mapping(address => uint256) public lastSearchTime;

    /// @notice Item crafting recipes
    struct Recipe {
        uint256[] requiredResourceIds;
        uint256[] requiredAmounts;
        string name;
        string metadataURI;
    }

    /// @notice Mapping from item type ID to recipe
    mapping(uint8 => Recipe) public recipes;

    /// @notice Event for when a new recipe is set
    event RecipeSet(
        uint8 indexed itemType,
        string name,
        uint256[] resourceIds,
        uint256[] amounts
    );

    /// @notice Initialize with references to resource & item contracts
    /// @param admin The address that will receive admin privileges
    /// @param _resource Address of the KozakResourceNFT contract
    /// @param _item Address of the KozakItemNFT contract
    constructor(address admin, address _resource, address _item) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        resourceContract = KozakResourceNFT(_resource);
        itemContract = KozakItemNFT(_item);
    }

    /// @notice Allow admin to define crafting recipes
    /// @param itemType A unique ID for the recipe (e.g., 1 for Sabre, 2 for Staff)
    /// @param resourceIds Array of resource IDs (0=Wood, 1=Iron, etc.)
    /// @param amounts Array of corresponding resource amounts
    /// @param name The name of the item (e.g., "Sabre")
    /// @param metadataURI The IPFS or HTTP link to the item's metadata
    function setRecipe(
        uint8 itemType,
        uint256[] memory resourceIds,
        uint256[] memory amounts,
        string memory name,
        string memory metadataURI
    ) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(resourceIds.length == amounts.length, "Arrays mismatch");
        require(itemType != 0, "Item type 0 is reserved");

        recipes[itemType] = Recipe(resourceIds, amounts, name, metadataURI);
        emit RecipeSet(itemType, name, resourceIds, amounts);
    }

    /// @notice Player searches for random resources (once per SEARCH_COOLDOWN)
    function searchResources() external {
        require(
            block.timestamp - lastSearchTime[msg.sender] >= SEARCH_COOLDOWN,
            "Search cooldown active"
        );
        lastSearchTime[msg.sender] = block.timestamp;

        // Generate 3 random resources (pseudo-randomly)
        // (0=Wood, 1=Iron, 2=Gold, 3=Leather, 4=Stone, 5=Diamond)
        for (uint256 i = 0; i < 3; i++) {
            uint256 randomHash = uint256(
                keccak256(abi.encodePacked(block.timestamp, msg.sender, i))
            );
            uint256 resourceId = randomHash % 6; // Modulo 6 for 6 resource types
            uint256 amount = 1; // Always find 1 resource at a time

            resourceContract.mintResource(msg.sender, resourceId, amount);
        }
    }

    /// @notice Craft item from resources based on a recipe
    /// @param itemType Index of recipe
    function craftItem(uint8 itemType) external {
        Recipe storage recipe = recipes[itemType];
        require(recipe.requiredResourceIds.length > 0, "Recipe not found");

        // Burn required resources
        for (uint256 i = 0; i < recipe.requiredResourceIds.length; i++) {
            resourceContract.burnResource(
                msg.sender,
                recipe.requiredResourceIds[i],
                recipe.requiredAmounts[i]
            );
        }

        // Mint new item NFT
        itemContract.mintItem(
            msg.sender,
            recipe.name,
            recipe.metadataURI
        );
    }
}