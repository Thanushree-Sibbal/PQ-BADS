import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();

  console.log("Deploying with:", deployer.address);

  // WalletRegistry
  const WalletRegistry = await ethers.getContractFactory("WalletRegistry");
  const walletRegistry = await WalletRegistry.deploy(deployer.address);
  await walletRegistry.waitForDeployment();

  console.log(
    "WalletRegistry:",
    await walletRegistry.getAddress()
  );

  // TransactionLedger
  const TransactionLedger = await ethers.getContractFactory(
    "TransactionLedger"
  );

  const transactionLedger =
    await TransactionLedger.deploy(deployer.address);

  await transactionLedger.waitForDeployment();

  console.log(
    "TransactionLedger:",
    await transactionLedger.getAddress()
  );

  // SecurityManager
  const SecurityManager =
    await ethers.getContractFactory("SecurityManager");

  const securityManager =
    await SecurityManager.deploy(
      deployer.address,
      await walletRegistry.getAddress(),
      await transactionLedger.getAddress()
    );

  await securityManager.waitForDeployment();

  console.log(
    "SecurityManager:",
    await securityManager.getAddress()
  );

  // OracleController
  const OracleController =
    await ethers.getContractFactory("OracleController");

  const oracleController =
    await OracleController.deploy(
      deployer.address,
      await securityManager.getAddress()
    );

  await oracleController.waitForDeployment();

  console.log(
    "OracleController:",
    await oracleController.getAddress()
  );

  //
  // Grant roles
  //

  //
  // Grant roles
  //

  // WalletRegistry -> SecurityManager
  const registryRole =
    await walletRegistry.SECURITY_MANAGER_ROLE();

  await walletRegistry.grantRole(
    registryRole,
    await securityManager.getAddress()
  );

  // TransactionLedger -> SecurityManager
  const ledgerRole =
    await transactionLedger.SECURITY_MANAGER_ROLE();

  await transactionLedger.grantRole(
    ledgerRole,
    await securityManager.getAddress()
  );

  // TransactionLedger -> Backend Signer (Deployer)
  // This allows the backend to record transactions directly.
  await transactionLedger.grantRole(
    ledgerRole,
    deployer.address
  );

  // SecurityManager -> OracleController
  const oracleRole =
    await securityManager.ORACLE_ROLE();

  await securityManager.grantRole(
    oracleRole,
    await oracleController.getAddress()
  );

  console.log("Roles granted successfully.");
  console.log("Deployment complete.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});