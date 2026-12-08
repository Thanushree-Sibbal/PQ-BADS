import { expect } from "chai";
import { ethers } from "hardhat";

describe("OracleController", function () {
  let walletRegistry: any;
  let transactionLedger: any;
  let securityManager: any;
  let oracleController: any;

  let owner: any;
  let backendOracle: any;
  let sender: any;
  let receiver: any;

  beforeEach(async function () {
    [owner, backendOracle, sender, receiver] = await ethers.getSigners();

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

    // Grant SecurityManager access to dependent contracts
    const securityRoleRegistry = await walletRegistry.SECURITY_MANAGER_ROLE();
    await walletRegistry.grantRole(
      securityRoleRegistry,
      await securityManager.getAddress()
    );

    const securityRoleLedger = await transactionLedger.SECURITY_MANAGER_ROLE();
    await transactionLedger.grantRole(
      securityRoleLedger,
      await securityManager.getAddress()
    );

    // Allow OracleController to invoke SecurityManager
    const oracleRole = await securityManager.ORACLE_ROLE();
    await securityManager.grantRole(
      oracleRole,
      await oracleController.getAddress()
    );

    // Allow backend account to invoke OracleController
    const controllerOracleRole = await oracleController.ORACLE_ROLE();
    await oracleController.grantRole(
      controllerOracleRole,
      backendOracle.address
    );
  });

  it("submits an approved transaction", async function () {
    const txId = ethers.id("OC-APPROVE");

    await oracleController
      .connect(backendOracle)
      .submitOracleDecision(
        txId,
        sender.address,
        receiver.address,
        1000,
        true,
        1
      );

    expect(
      await transactionLedger.transactionExists(txId)
    ).to.equal(true);
  });

  it("submits a quarantined transaction", async function () {
    const txId = ethers.id("OC-QUARANTINE");

    await oracleController
      .connect(backendOracle)
      .submitOracleDecision(
        txId,
        sender.address,
        receiver.address,
        250,
        false,
        3
      );

    const tx = await transactionLedger.getTransaction(txId);

    expect(tx.status).to.equal(3);
  });

  it("blocks a wallet", async function () {
    await oracleController
      .connect(backendOracle)
      .submitOracleDecision(
        ethers.id("REGISTER"),
        sender.address,
        receiver.address,
        100,
        true,
        1
      );

    await oracleController
      .connect(backendOracle)
      .blockWallet(sender.address);

    expect(
      await walletRegistry.getWalletStatus(sender.address)
    ).to.equal(2);
  });

  it("updates wallet risk", async function () {
    await oracleController
      .connect(backendOracle)
      .submitOracleDecision(
        ethers.id("REGISTER2"),
        sender.address,
        receiver.address,
        100,
        true,
        1
      );

    await oracleController
      .connect(backendOracle)
      .updateWalletRisk(
        sender.address,
        95
      );

    expect(
      await walletRegistry.getRiskScore(sender.address)
    ).to.equal(95);
  });

  it("rejects callers without ORACLE_ROLE", async function () {
    await expect(
      oracleController
        .connect(sender) // sender has NOT been granted ORACLE_ROLE
        .submitOracleDecision(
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