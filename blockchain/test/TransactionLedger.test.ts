import { expect } from "chai";
import { ethers } from "hardhat";

describe("TransactionLedger", function () {
  let ledger: any;
  let owner: any;
  let securityManager: any;
  let sender: any;
  let receiver: any;

  beforeEach(async function () {
    [owner, securityManager, sender, receiver] =
      await ethers.getSigners();

    const Factory = await ethers.getContractFactory("TransactionLedger");
    ledger = await Factory.deploy(owner.address);
    await ledger.waitForDeployment();

    const role = await ledger.SECURITY_MANAGER_ROLE();
    await ledger.grantRole(role, securityManager.address);
  });

  it("records a transaction", async function () {
    const txId = ethers.id("TX-001");

    await ledger
      .connect(securityManager)
      .recordTransaction(
        txId,
        sender.address,
        receiver.address,
        ethers.parseEther("1"),
        true,
        1, // APPROVE
        1  // APPROVED
      );

    expect(await ledger.transactionExists(txId)).to.equal(true);

    const tx = await ledger.getTransaction(txId);

    expect(tx.sender).to.equal(sender.address);
    expect(tx.receiver).to.equal(receiver.address);
    expect(tx.amount).to.equal(ethers.parseEther("1"));
    expect(tx.pqVerified).to.equal(true);
  });

  it("prevents duplicate transaction ids", async function () {
    const txId = ethers.id("TX-002");

    await ledger
      .connect(securityManager)
      .recordTransaction(
        txId,
        sender.address,
        receiver.address,
        100,
        true,
        1,
        1
      );

    await expect(
      ledger
        .connect(securityManager)
        .recordTransaction(
          txId,
          sender.address,
          receiver.address,
          100,
          true,
          1,
          1
        )
    ).to.be.reverted;
  });

  it("returns stored transaction data", async function () {
    const txId = ethers.id("TX-003");

    await ledger
      .connect(securityManager)
      .recordTransaction(
        txId,
        sender.address,
        receiver.address,
        250,
        false,
        2, // REJECT
        2  // REJECTED
      );

    expect(await ledger.getSender(txId)).to.equal(sender.address);
    expect(await ledger.getReceiver(txId)).to.equal(receiver.address);
    expect(await ledger.getAmount(txId)).to.equal(250);
    expect(await ledger.isPQVerified(txId)).to.equal(false);
    expect(await ledger.getOracleDecision(txId)).to.equal(2);
    expect(await ledger.getTransactionStatus(txId)).to.equal(2);
  });

  it("reverts for missing transaction", async function () {
    const txId = ethers.id("UNKNOWN");

    await expect(
      ledger.getTransaction(txId)
    ).to.be.reverted;
  });

  it("rejects unauthorized recorder", async function () {
    const txId = ethers.id("TX-004");

    await expect(
      ledger.recordTransaction(
        txId,
        sender.address,
        receiver.address,
        1,
        true,
        1,
        1
      )
    ).to.be.reverted;
  });
});