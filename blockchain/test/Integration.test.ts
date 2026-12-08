import { expect } from "chai";
import { ethers } from "hardhat";

describe("Blockchain Module Integration", function () {
  let walletRegistry: any;
  let transactionLedger: any;
  let securityManager: any;
  let oracleController: any;

  let owner: any;
  let backendOracle: any;
  let alice: any;
  let bob: any;

  beforeEach(async function () {
    [owner, backendOracle, alice, bob] = await ethers.getSigners();

    // -------------------------------------------------------------------------
    // Deploy Contracts
    // -------------------------------------------------------------------------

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

    const OracleController = await ethers.getContractFactory("OracleController");
    oracleController = await OracleController.deploy(
      owner.address,
      await securityManager.getAddress()
    );
    await oracleController.waitForDeployment();

    // -------------------------------------------------------------------------
    // Configure Roles
    // -------------------------------------------------------------------------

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

    const securityOracleRole = await securityManager.ORACLE_ROLE();
    await securityManager.grantRole(
      securityOracleRole,
      await oracleController.getAddress()
    );

    const controllerOracleRole = await oracleController.ORACLE_ROLE();
    await oracleController.grantRole(
      controllerOracleRole,
      backendOracle.address
    );
  });

  it("executes the complete blockchain workflow", async function () {
    const txId = ethers.id("FULL-WORKFLOW");

    // Backend submits Oracle decision
    await oracleController
      .connect(backendOracle)
      .submitOracleDecision(
        txId,
        alice.address,
        bob.address,
        ethers.parseEther("5"),
        true,
        1 // APPROVE
      );

    // Wallets registered
    expect(await walletRegistry.isRegistered(alice.address)).to.equal(true);
    expect(await walletRegistry.isRegistered(bob.address)).to.equal(true);

    // Transaction counts updated
    expect(await walletRegistry.getTransactionCount(alice.address)).to.equal(1);
    expect(await walletRegistry.getTransactionCount(bob.address)).to.equal(1);

    // Ledger updated
    expect(await transactionLedger.transactionExists(txId)).to.equal(true);

    const tx = await transactionLedger.getTransaction(txId);

    expect(tx.sender).to.equal(alice.address);
    expect(tx.receiver).to.equal(bob.address);
    expect(tx.amount).to.equal(ethers.parseEther("5"));
    expect(tx.pqVerified).to.equal(true);
    expect(tx.status).to.equal(1); // APPROVED
  });

  it("updates wallet risk through the controller", async function () {
    await oracleController
      .connect(backendOracle)
      .submitOracleDecision(
        ethers.id("REGISTER"),
        alice.address,
        bob.address,
        100,
        true,
        1
      );

    await oracleController
      .connect(backendOracle)
      .updateWalletRisk(alice.address, 80);

    expect(await walletRegistry.getRiskScore(alice.address)).to.equal(80);
  });

  it("blocks and unblocks a wallet", async function () {
    await oracleController
      .connect(backendOracle)
      .submitOracleDecision(
        ethers.id("REGISTER2"),
        alice.address,
        bob.address,
        100,
        true,
        1
      );

    await oracleController
      .connect(backendOracle)
      .blockWallet(alice.address);

    expect(await walletRegistry.getWalletStatus(alice.address)).to.equal(2);

    await oracleController
      .connect(backendOracle)
      .unblockWallet(alice.address);

    expect(await walletRegistry.getWalletStatus(alice.address)).to.equal(1);
  });

  it("stores rejected transactions", async function () {
    const txId = ethers.id("REJECTED");

    await oracleController
      .connect(backendOracle)
      .submitOracleDecision(
        txId,
        alice.address,
        bob.address,
        500,
        false,
        2 // REJECT
      );

    const tx = await transactionLedger.getTransaction(txId);

    expect(tx.status).to.equal(2);
    expect(tx.decision).to.equal(2);
    expect(tx.pqVerified).to.equal(false);
  });

  it("stores quarantined transactions", async function () {
    const txId = ethers.id("QUARANTINED");

    await oracleController
      .connect(backendOracle)
      .submitOracleDecision(
        txId,
        alice.address,
        bob.address,
        250,
        true,
        3 // QUARANTINE
      );

    const tx = await transactionLedger.getTransaction(txId);

    expect(tx.status).to.equal(3);
    expect(tx.decision).to.equal(3);
  });
});