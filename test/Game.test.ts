import {
  loadFixture,
  time,
} from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { expect } from "chai";
import { ethers } from "hardhat";

describe("Kosak Business Game Full Flow", function () {
  // --- Fixture to deploy all contracts and set roles ---
  async function deployGameFixture() {
    const [admin, playerA, playerB] = await ethers.getSigners();

    // 1. Deploy Contracts
    const KozakToken = await ethers.getContractFactory("KozakToken");
    const kozakToken = await KozakToken.deploy(admin.address);

    const KozakResourceNFT = await ethers.getContractFactory(
      "KozakResourceNFT"
    );
    const kozakResourceNFT = await KozakResourceNFT.deploy(admin.address);

    const KozakItemNFT = await ethers.getContractFactory("KozakItemNFT");
    const kozakItemNFT = await KozakItemNFT.deploy(admin.address);

    const KozakCrafting = await ethers.getContractFactory("KozakCrafting");
    const kozakCrafting = await KozakCrafting.deploy(
      admin.address,
      kozakResourceNFT.target,
      kozakItemNFT.target
    );

    const KozakMarketplace = await ethers.getContractFactory(
      "KozakMarketplace"
    );
    const kozakMarketplace = await KozakMarketplace.deploy(
      kozakItemNFT.target,
      kozakToken.target
    );

    // 2. Grant Roles
    await kozakToken.grantMinterRole(kozakMarketplace.target);
    await kozakResourceNFT.grantOperatorRole(kozakCrafting.target);
    await kozakItemNFT.grantMinterRole(kozakCrafting.target);
    await kozakItemNFT.grantBurnerRole(kozakMarketplace.target);

    // 3. Set Recipes (0:Wood, 1:Iron, 2:Gold, 3:Leather, 4:Stone, 5:Diamond)
    // Recipe 1: Sabre (3 Iron, 1 Wood, 1 Leather)
    await kozakCrafting.setRecipe(
      1,
      [1, 0, 3],
      [3, 1, 1],
      "Sabre",
      "ipfs://sabre.json"
    );

    // --- Helper function to manually mint resources for testing ---
    const mintTestResources = async (player: any) => {
      // Give Player A 3 Iron, 1 Wood, 1 Leather
      await kozakResourceNFT
        .connect(admin)
        .grantOperatorRole(admin.address); // Admin grants itself role to mint
      await kozakResourceNFT.mintResource(player.address, 1, 3); // 3 Iron
      await kozakResourceNFT.mintResource(player.address, 0, 1); // 1 Wood
      await kozakResourceNFT.mintResource(player.address, 3, 1); // 1 Leather
    };

    return {
      admin,
      playerA,
      playerB,
      kozakToken,
      kozakResourceNFT,
      kozakItemNFT,
      kozakCrafting,
      kozakMarketplace,
      mintTestResources,
    };
  }

  // --- Test Suites ---

  describe("Deployment and Access Control", function () {
    it("Should deploy and set admin roles correctly", async function () {
      const { admin, kozakToken, kozakResourceNFT, kozakItemNFT } =
        await loadFixture(deployGameFixture);
      const ADMIN_ROLE = await kozakToken.DEFAULT_ADMIN_ROLE();

      expect(await kozakToken.hasRole(ADMIN_ROLE, admin.address)).to.be.true;
      expect(await kozakResourceNFT.hasRole(ADMIN_ROLE, admin.address)).to.be
        .true;
      expect(await kozakItemNFT.hasRole(ADMIN_ROLE, admin.address)).to.be.true;
    });

    it("Should set contract roles correctly", async function () {
      const {
        kozakToken,
        kozakResourceNFT,
        kozakItemNFT,
        kozakCrafting,
        kozakMarketplace,
      } = await loadFixture(deployGameFixture);

      const TOKEN_MINTER_ROLE = await kozakToken.MINTER_ROLE();
      expect(
        await kozakToken.hasRole(TOKEN_MINTER_ROLE, kozakMarketplace.target)
      ).to.be.true;

      const RES_OPERATOR_ROLE = await kozakResourceNFT.OPERATOR_ROLE();
      expect(
        await kozakResourceNFT.hasRole(RES_OPERATOR_ROLE, kozakCrafting.target)
      ).to.be.true;

      const ITEM_MINTER_ROLE = await kozakItemNFT.MINTER_ROLE();
      const ITEM_BURNER_ROLE = await kozakItemNFT.BURNER_ROLE();
      expect(await kozakItemNFT.hasRole(ITEM_MINTER_ROLE, kozakCrafting.target))
        .to.be.true;
      expect(
        await kozakItemNFT.hasRole(ITEM_BURNER_ROLE, kozakMarketplace.target)
      ).to.be.true;
    });

    it("Should prevent non-admins from setting roles", async function () {
      const { kozakToken, playerA, playerB } = await loadFixture(
        deployGameFixture
      );
      await expect(
        kozakToken.connect(playerA).grantMinterRole(playerB.address)
      ).to.be.revertedWithCustomError(
        kozakToken,
        "AccessControlUnauthorizedAccount"
      );
    });
  });

  describe("Crafting (Search and Craft)", function () {
    it("Should allow player to search for resources", async function () {
      const { playerA, kozakCrafting, kozakResourceNFT } = await loadFixture(
        deployGameFixture
      );
      await kozakCrafting.connect(playerA).searchResources();

      // Player should receive 3 NFTs (total balance)
      const balance0 = await kozakResourceNFT.balanceOf(playerA.address, 0);
      const balance1 = await kozakResourceNFT.balanceOf(playerA.address, 1);
      const balance2 = await kozakResourceNFT.balanceOf(playerA.address, 2);
      const balance3 = await kozakResourceNFT.balanceOf(playerA.address, 3);
      const balance4 = await kozakResourceNFT.balanceOf(playerA.address, 4);
      const balance5 = await kozakResourceNFT.balanceOf(playerA.address, 5);
      const totalBalance =
        balance0 + balance1 + balance2 + balance3 + balance4 + balance5;
      
      expect(totalBalance).to.equal(3);
    });

    it("Should respect search cooldown", async function () {
      const { playerA, kozakCrafting } = await loadFixture(deployGameFixture);
      await kozakCrafting.connect(playerA).searchResources();

      // Immediately searching again should fail
      await expect(
        kozakCrafting.connect(playerA).searchResources()
      ).to.be.revertedWith("Search cooldown active");

      // Advancing time past cooldown should allow searching
      await time.increase(60); // Increase time by 60 seconds
      await expect(kozakCrafting.connect(playerA).searchResources()).to.not.be
        .reverted;
    });

    it("Should fail to craft if resources are missing", async function () {
      const { playerA, kozakCrafting } = await loadFixture(deployGameFixture);
      // Player A has no resources yet
      await expect(
        kozakCrafting.connect(playerA).craftItem(1) // Recipe 1: Sabre
      ).to.be.revertedWith("ERC1155: burn amount exceeds balance");
    });

    it("Should successfully craft an item (Sabre)", async function () {
      const { playerA, kozakCrafting, kozakResourceNFT, kozakItemNFT, mintTestResources } =
        await loadFixture(deployGameFixture);

      // Give playerA the required resources
      await mintTestResources(playerA);
      
      // Check initial balances
      expect(await kozakResourceNFT.balanceOf(playerA.address, 1)).to.equal(3); // Iron
      expect(await kozakItemNFT.balanceOf(playerA.address)).to.equal(0); // Sabre

      // Craft the item
      await expect(kozakCrafting.connect(playerA).craftItem(1)).to.not.be.reverted;

      // Check final balances
      // Resources should be burned
      expect(await kozakResourceNFT.balanceOf(playerA.address, 1)).to.equal(0); // Iron
      expect(await kozakResourceNFT.balanceOf(playerA.address, 0)).to.equal(0); // Wood
      expect(await kozakResourceNFT.balanceOf(playerA.address, 3)).to.equal(0); // Leather
      
      // Item should be minted
      expect(await kozakItemNFT.balanceOf(playerA.address)).to.equal(1);
      
      // Check item details
      const tokenId = 1; // First item minted
      expect(await kozakItemNFT.ownerOf(tokenId)).to.equal(playerA.address);
      expect(await kozakItemNFT.tokenURI(tokenId)).to.equal("ipfs://sabre.json");
    });
  });

  describe("Marketplace (List, Buy, Cancel)", function () {
    
    // Helper fixture to get a crafted item
    async function fixtureWithCraftedItem() {
      const base = await loadFixture(deployGameFixture);
      await base.mintTestResources(base.playerA);
      await base.kozakCrafting.connect(base.playerA).craftItem(1); // Craft Sabre (ID 1)
      const itemId = 1;
      const price = ethers.parseEther("100"); // 100 KOZAK
      return { ...base, itemId, price };
    }

    it("Should allow player to list an item", async function () {
      const { playerA, kozakMarketplace, kozakItemNFT, itemId, price } =
        await loadFixture(fixtureWithCraftedItem);

      await expect(kozakMarketplace.connect(playerA).listItem(itemId, price))
        .to.emit(kozakMarketplace, "ItemListed")
        .withArgs(itemId, playerA.address, price);

      // Check listing
      const listing = await kozakMarketplace.listings(itemId);
      expect(listing.seller).to.equal(playerA.address);
      expect(listing.price).to.equal(price);
      expect(listing.active).to.be.true;

      // Check approval
      expect(await kozakItemNFT.getApproved(itemId)).to.equal(
        kozakMarketplace.target
      );
    });

    it("Should prevent listing with price 0", async function () {
      const { playerA, kozakMarketplace, itemId } = await loadFixture(
        fixtureWithCraftedItem
      );
      await expect(
        kozakMarketplace.connect(playerA).listItem(itemId, 0)
      ).to.be.revertedWith("Price must be positive");
    });

    it("Should prevent non-owner from listing", async function () {
      const { playerB, kozakMarketplace, itemId, price } = await loadFixture(
        fixtureWithCraftedItem
      );
      await expect(
        kozakMarketplace.connect(playerB).listItem(itemId, price)
      ).to.be.revertedWith("Not item owner");
    });

    it("Should allow seller to cancel listing", async function () {
      const { playerA, kozakMarketplace, kozakItemNFT, itemId, price } =
        await loadFixture(fixtureWithCraftedItem);
      await kozakMarketplace.connect(playerA).listItem(itemId, price);

      await expect(kozakMarketplace.connect(playerA).cancelListing(itemId))
        .to.emit(kozakMarketplace, "ListingCancelled")
        .withArgs(itemId);
      
      const listing = await kozakMarketplace.listings(itemId);
      expect(listing.active).to.be.false;

      // Approval should be removed
      expect(await kozakItemNFT.getApproved(itemId)).to.equal(ethers.ZeroAddress);
    });

    it("Should prevent non-seller from cancelling", async function () {
      const { playerA, playerB, kozakMarketplace, itemId, price } =
        await loadFixture(fixtureWithCraftedItem);
      await kozakMarketplace.connect(playerA).listItem(itemId, price);

      await expect(
        kozakMarketplace.connect(playerB).cancelListing(itemId)
      ).to.be.revertedWith("Not your listing");
    });

    it("Should allow player to buy an item", async function () {
      const { admin, playerA, playerB, kozakToken, kozakItemNFT, kozakMarketplace, itemId, price } =
        await loadFixture(fixtureWithCraftedItem);
      
      // List item
      await kozakMarketplace.connect(playerA).listItem(itemId, price);

      // --- Setup Buyer (Player B) ---
      // 1. Give Player B tokens to buy (Admin mints)
      await kozakToken.connect(admin).grantMinterRole(admin.address);
      await kozakToken.mint(playerB.address, price);
      expect(await kozakToken.balanceOf(playerB.address)).to.equal(price);

      // 2. Player B approves Marketplace to spend tokens
      await kozakToken
        .connect(playerB)
        .approve(kozakMarketplace.target, price);

      // --- Execute Buy ---
      await expect(kozakMarketplace.connect(playerB).buyItem(itemId))
        .to.emit(kozakMarketplace, "ItemSold")
        .withArgs(itemId, playerB.address, price);

      // --- Verify States ---
      // 1. Seller (Player A) received tokens
      expect(await kozakToken.balanceOf(playerA.address)).to.equal(price);
      
      // 2. Buyer (Player B) spent tokens
      expect(await kozakToken.balanceOf(playerB.address)).to.equal(0);

      // 3. Item NFT is burned
      expect(await kozakItemNFT.balanceOf(playerA.address)).to.equal(0);
      await expect(kozakItemNFT.ownerOf(itemId)).to.be.revertedWith("ERC721: invalid token ID");

      // 4. Listing is inactive
      const listing = await kozakMarketplace.listings(itemId);
      expect(listing.active).to.be.false;
    });

    it("Should fail buy if item is not listed", async function () {
        const { playerB, kozakMarketplace, itemId } = await loadFixture(fixtureWithCraftedItem);
        await expect(kozakMarketplace.connect(playerB).buyItem(itemId))
            .to.be.revertedWith("Item not listed");
    });

    it("Should fail buy if buyer lacks token approval", async function () {
        const { admin, playerA, playerB, kozakToken, kozakMarketplace, itemId, price } =
            await loadFixture(fixtureWithCraftedItem);
        
        await kozakMarketplace.connect(playerA).listItem(itemId, price);
        
        // Give tokens, but NO approval
        await kozakToken.connect(admin).grantMinterRole(admin.address);
        await kozakToken.mint(playerB.address, price);
        
        await expect(kozakMarketplace.connect(playerB).buyItem(itemId))
            .to.be.revertedWith("ERC20: insufficient allowance");
    });
  });
});