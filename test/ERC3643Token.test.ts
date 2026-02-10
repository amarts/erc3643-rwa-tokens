import { expect } from "chai";
import { ethers } from "hardhat";
import { ERC3643Token, IdentityRegistry, Compliance, TokenFactory } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("ERC3643 Token System", function () {
  let token: ERC3643Token;
  let identityRegistry: IdentityRegistry;
  let compliance: Compliance;
  let tokenFactory: TokenFactory;
  let owner: SignerWithAddress;
  let investor1: SignerWithAddress;
  let investor2: SignerWithAddress;
  let unverified: SignerWithAddress;

  beforeEach(async function () {
    [owner, investor1, investor2, unverified] = await ethers.getSigners();

    // Deploy Identity Registry
    const IdentityRegistry = await ethers.getContractFactory("IdentityRegistry");
    identityRegistry = await IdentityRegistry.deploy();
    await identityRegistry.waitForDeployment();

    // Deploy Compliance
    const Compliance = await ethers.getContractFactory("Compliance");
    compliance = await Compliance.deploy();
    await compliance.waitForDeployment();

    // Deploy Token
    const Token = await ethers.getContractFactory("ERC3643Token");
    token = await Token.deploy(
      "Test Real Estate Token",
      "TRET",
      18,
      await identityRegistry.getAddress(),
      await compliance.getAddress()
    );
    await token.waitForDeployment();

    // Register verified investors
    await identityRegistry.registerIdentity(investor1.address, investor1.address, 840);
    await identityRegistry.registerIdentity(investor2.address, investor2.address, 826);
  });

  describe("Deployment", function () {
    it("Should set the correct token name and symbol", async function () {
      expect(await token.name()).to.equal("Test Real Estate Token");
      expect(await token.symbol()).to.equal("TRET");
      expect(await token.decimals()).to.equal(18);
    });

    it("Should set the correct identity registry", async function () {
      expect(await token.identityRegistry()).to.equal(await identityRegistry.getAddress());
    });

    it("Should set the correct compliance contract", async function () {
      expect(await token.compliance()).to.equal(await compliance.getAddress());
    });
  });

  describe("Identity Registry", function () {
    it("Should register investor identity", async function () {
      expect(await identityRegistry.isVerified(investor1.address)).to.be.true;
      expect(await identityRegistry.investorCountry(investor1.address)).to.equal(840);
    });

    it("Should not allow unverified addresses", async function () {
      expect(await identityRegistry.isVerified(unverified.address)).to.be.false;
    });

    it("Should allow batch registration", async function () {
      const newInvestors = [ethers.Wallet.createRandom().address, ethers.Wallet.createRandom().address];
      const identities = [newInvestors[0], newInvestors[1]];
      const countries = [840, 826];

      await identityRegistry.batchRegisterIdentity(newInvestors, identities, countries);

      expect(await identityRegistry.isVerified(newInvestors[0])).to.be.true;
      expect(await identityRegistry.isVerified(newInvestors[1])).to.be.true;
    });
  });

  describe("Minting", function () {
    it("Should mint tokens to verified investor", async function () {
      const amount = ethers.parseEther("1000");
      await token.mint(investor1.address, amount);
      expect(await token.balanceOf(investor1.address)).to.equal(amount);
    });

    it("Should not mint to unverified investor", async function () {
      const amount = ethers.parseEther("1000");
      await expect(token.mint(unverified.address, amount)).to.be.revertedWith(
        "Identity not verified"
      );
    });

    it("Should emit Minted event", async function () {
      const amount = ethers.parseEther("1000");
      await expect(token.mint(investor1.address, amount))
        .to.emit(token, "Minted")
        .withArgs(investor1.address, amount);
    });
  });

  describe("Transfers", function () {
    beforeEach(async function () {
      await token.mint(investor1.address, ethers.parseEther("1000"));
    });

    it("Should transfer tokens between verified investors", async function () {
      const amount = ethers.parseEther("100");
      await token.connect(investor1).transfer(investor2.address, amount);
      
      expect(await token.balanceOf(investor1.address)).to.equal(ethers.parseEther("900"));
      expect(await token.balanceOf(investor2.address)).to.equal(amount);
    });

    it("Should not transfer to unverified address", async function () {
      const amount = ethers.parseEther("100");
      await expect(
        token.connect(investor1).transfer(unverified.address, amount)
      ).to.be.revertedWith("Recipient identity not verified");
    });

    it("Should not transfer from frozen address", async function () {
      await token.setAddressFrozen(investor1.address, true);
      const amount = ethers.parseEther("100");
      
      await expect(
        token.connect(investor1).transfer(investor2.address, amount)
      ).to.be.revertedWith("Sender address is frozen");
    });

    it("Should not transfer frozen tokens", async function () {
      const freezeAmount = ethers.parseEther("900");
      await token.freezePartialTokens(investor1.address, freezeAmount);
      
      const amount = ethers.parseEther("200");
      await expect(
        token.connect(investor1).transfer(investor2.address, amount)
      ).to.be.revertedWith("Insufficient unfrozen balance");
    });
  });

  describe("Batch Transfer", function () {
    beforeEach(async function () {
      await token.mint(investor1.address, ethers.parseEther("1000"));
      await identityRegistry.registerIdentity(owner.address, owner.address, 840);
    });

    it("Should perform batch transfer", async function () {
      const recipients = [investor2.address, owner.address];
      const amounts = [ethers.parseEther("100"), ethers.parseEther("200")];

      await token.connect(investor1).batchTransfer(recipients, amounts);

      expect(await token.balanceOf(investor1.address)).to.equal(ethers.parseEther("700"));
      expect(await token.balanceOf(investor2.address)).to.equal(ethers.parseEther("100"));
      expect(await token.balanceOf(owner.address)).to.equal(ethers.parseEther("200"));
    });
  });

  describe("Freezing", function () {
    beforeEach(async function () {
      await token.mint(investor1.address, ethers.parseEther("1000"));
    });

    it("Should freeze partial tokens", async function () {
      const freezeAmount = ethers.parseEther("500");
      await token.freezePartialTokens(investor1.address, freezeAmount);
      
      expect(await token.getFrozenTokens(investor1.address)).to.equal(freezeAmount);
    });

    it("Should unfreeze partial tokens", async function () {
      const freezeAmount = ethers.parseEther("500");
      await token.freezePartialTokens(investor1.address, freezeAmount);
      await token.unfreezePartialTokens(investor1.address, ethers.parseEther("200"));
      
      expect(await token.getFrozenTokens(investor1.address)).to.equal(ethers.parseEther("300"));
    });

    it("Should freeze entire address", async function () {
      await token.setAddressFrozen(investor1.address, true);
      expect(await token.isFrozen(investor1.address)).to.be.true;
    });
  });

  describe("Pause", function () {
    beforeEach(async function () {
      await token.mint(investor1.address, ethers.parseEther("1000"));
    });

    it("Should pause token transfers", async function () {
      await token.pause();
      
      await expect(
        token.connect(investor1).transfer(investor2.address, ethers.parseEther("100"))
      ).to.be.revertedWith("Token is paused");
    });

    it("Should unpause token transfers", async function () {
      await token.pause();
      await token.unpause();
      
      await token.connect(investor1).transfer(investor2.address, ethers.parseEther("100"));
      expect(await token.balanceOf(investor2.address)).to.equal(ethers.parseEther("100"));
    });
  });

  describe("Token Factory", function () {
    beforeEach(async function () {
      const TokenFactory = await ethers.getContractFactory("TokenFactory");
      tokenFactory = await TokenFactory.deploy();
      await tokenFactory.waitForDeployment();
    });

    it("Should deploy new token", async function () {
      const tx = await tokenFactory.deployToken(
        "Real Estate Token A",
        "RET-A",
        18,
        "real-estate"
      );
      await tx.wait();

      const tokens = await tokenFactory.getAllTokens();
      expect(tokens.length).to.equal(1);
      expect(tokens[0].name).to.equal("Real Estate Token A");
      expect(tokens[0].symbol).to.equal("RET-A");
    });

    it("Should track multiple tokens", async function () {
      await tokenFactory.deployToken("Token A", "TKA", 18, "real-estate");
      await tokenFactory.deployToken("Token B", "TKB", 18, "art");
      await tokenFactory.deployToken("Token C", "TKC", 18, "real-estate");

      const allTokens = await tokenFactory.getAllTokens();
      expect(allTokens.length).to.equal(3);

      const realEstateTokens = await tokenFactory.getTokensByAssetType("real-estate");
      expect(realEstateTokens.length).to.equal(2);
    });
  });

  describe("Burning", function () {
    beforeEach(async function () {
      await token.mint(investor1.address, ethers.parseEther("1000"));
    });

    it("Should burn tokens", async function () {
      const burnAmount = ethers.parseEther("100");
      await token.burn(investor1.address, burnAmount);
      
      expect(await token.balanceOf(investor1.address)).to.equal(ethers.parseEther("900"));
    });

    it("Should emit Burned event", async function () {
      const burnAmount = ethers.parseEther("100");
      await expect(token.burn(investor1.address, burnAmount))
        .to.emit(token, "Burned")
        .withArgs(investor1.address, burnAmount);
    });
  });
});
