import { expect } from "chai";
import hre from "hardhat";

const { ethers } = hre;

describe("WalletRegistry", function () {
  let registry: any;
  let owner: any;
  let securityManager: any;
  let user: any;

  beforeEach(async function () {
    [owner, securityManager, user] = await ethers.getSigners();

    const Factory = await ethers.getContractFactory("WalletRegistry");
    registry = await Factory.deploy(owner.address);
    await registry.waitForDeployment();

    const role = await registry.SECURITY_MANAGER_ROLE();
    await registry.grantRole(role, securityManager.address);
  });

  it("registers a wallet", async function () {
    await registry.connect(securityManager).registerWallet(user.address);

    expect(await registry.isRegistered(user.address)).to.equal(true);
  });

  it("updates wallet risk", async function () {
    await registry.connect(securityManager).registerWallet(user.address);

    await registry.connect(securityManager).updateRiskScore(user.address, 42);

    expect(await registry.getRiskScore(user.address)).to.equal(42);
  });

  it("blocks and unblocks wallet", async function () {
    await registry.connect(securityManager).registerWallet(user.address);

    await registry.connect(securityManager).blockWallet(user.address);

    expect(await registry.getWalletStatus(user.address)).to.equal(2);

    await registry.connect(securityManager).unblockWallet(user.address);

    expect(await registry.getWalletStatus(user.address)).to.equal(1);
  });

  it("increments transaction count", async function () {
    await registry.connect(securityManager).registerWallet(user.address);

    await registry
      .connect(securityManager)
      .incrementTransactionCount(user.address);

    expect(await registry.getTransactionCount(user.address)).to.equal(1);
  });

  it("rejects unauthorized caller", async function () {
    await expect(
      registry.registerWallet(user.address)
    ).to.be.reverted;
  });
});