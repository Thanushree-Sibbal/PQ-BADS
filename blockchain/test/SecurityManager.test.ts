import { expect } from "chai";
import { ethers } from "hardhat";

describe("SecurityManager", function () {
  let walletRegistry: any;
  let transactionLedger: any;
  let securityManager: any;

  let owner: any;
  let oracle: any;
  let sender: any;
  let receiver: any;

  beforeEach(async function () {
    [owner, oracle, sender, receiver] = await ethers.getSigners();

    const WalletRegistry = await ethers.getContractFactory("WalletRegistry");
    walletRegistry = await WalletRegistry.deploy(owner.address);
    await walletRegistry.waitForDeployment();

    const TransactionLedger = await ethers.getContractFactory("TransactionLedger");
    transactionLedger = await TransactionLedger.deploy(owner.address);
    await transactionLedger.waitForDeployment();

    const SecurityManager = await ethers.getContractFactory("SecurityManager");
    securityManager = await SecurityManager.deploy(
      owner.address,
      await walletRegistry.getAddress(),
      await transactionLedger.getAddress()
    );
    await securityManager.waitForDeployment();

    const walletRole = await walletRegistry.SECURITY_MANAGER_ROLE();
    await walletRegistry.grantRole(
      walletRole,
      await securityManager.getAddress()
    );

    const ledgerRole = await transactionLedger.SECURITY_MANAGER_ROLE();
    await transactionLedger.grantRole(
      ledgerRole,
      await securityManager.getAddress()
    );

    const oracleRole = await securityManager.ORACLE_ROLE();
    await securityManager.grantRole(
      oracleRole,
      oracle.address
    );
  });

  it("processes an approved transaction", async function () {
    const txId = ethers.id("SEC-APPROVE");

    await securityManager.connect(oracle).processTransaction(
      txId,
      sender.address,
      receiver.address,
      1000,
      true,
      1 // APPROVE
    );

    expect(
      await transactionLedger.transactionExists(txId)
    ).to.equal(true);

    expect(
      await walletRegistry.isRegistered(sender.address)
    ).to.equal(true);

    expect(
      await walletRegistry.isRegistered(receiver.address)
    ).to.equal(true);
  });

  it("processes a rejected transaction", async function () {
    const txId = ethers.id("SEC-REJECT");

    await securityManager.connect(oracle).processTransaction(
      txId,
      sender.address,
      receiver.address,
      200,
      false,
      2 // REJECT
    );

    const tx = await transactionLedger.getTransaction(txId);

    expect(tx.status).to.equal(2);
  });

  it("blocks and unblocks wallets", async function () {
    await securityManager.connect(oracle).processTransaction(
      ethers.id("REGISTER"),
      sender.address,
      receiver.address,
      100,
      true,
      1
    );

    await securityManager.connect(oracle).blockWallet(sender.address);

    expect(
      await walletRegistry.getWalletStatus(sender.address)
    ).to.equal(2);

    await securityManager.connect(oracle).unblockWallet(sender.address);

    expect(
      await walletRegistry.getWalletStatus(sender.address)
    ).to.equal(1);
  });

  it("updates wallet risk", async function () {
    await securityManager.connect(oracle).processTransaction(
      ethers.id("RISK"),
      sender.address,
      receiver.address,
      100,
      true,
      1
    );

    await securityManager
      .connect(oracle)
      .updateWalletRisk(sender.address, 88);

    expect(
      await walletRegistry.getRiskScore(sender.address)
    ).to.equal(88);
  });

  it("rejects non-oracle callers", async function () {
    await expect(
      securityManager.processTransaction(
        ethers.id("FAIL"),
        sender.address,
        receiver.address,
        100,
        true,
        1
      )
    ).to.be.reverted;
  });
});