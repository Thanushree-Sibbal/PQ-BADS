import { ethers } from "hardhat";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import * as dotenv from "dotenv";

function saveBackendContractAddresses(addresses: Record<string, string>) {
  const envPath = resolve(process.cwd(), "../backend/.env");
  if (!existsSync(envPath)) {
    throw new Error(
      "backend/.env is missing. Copy backend/.env.example to backend/.env before deploying."
    );
  }

  let contents = readFileSync(envPath, "utf8");
  for (const [key, value] of Object.entries(addresses)) {
    const matchingLines = contents
      .split(/\r?\n/)
      .filter((line) => line.startsWith(`${key}=`));
    if (matchingLines.length > 1) {
      throw new Error(
        `backend/.env contains duplicate ${key} settings; remove duplicates and deploy again.`
      );
    }
    if (matchingLines.length === 1) {
      contents = contents.replace(
        new RegExp(`^${key}=.*$`, "m"),
        `${key}=${value}`
      );
    } else {
      contents += `${contents.endsWith("\n") || contents.length === 0 ? "" : "\n"}${key}=${value}\n`;
    }
  }
  writeFileSync(envPath, contents, "utf8");
  console.log("Updated deployed contract addresses in backend/.env.");
}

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

  const backendEnvPath = resolve(process.cwd(), "../backend/.env");
  if (!existsSync(backendEnvPath)) {
    throw new Error(
      "backend/.env is missing. Configure the backend before deploying."
    );
  }

  const backendEnvironment = dotenv.parse(
    readFileSync(backendEnvPath, "utf8")
  );
  const backendPrivateKey =
    backendEnvironment.BLOCKCHAIN_PRIVATE_KEY;

  if (!backendPrivateKey) {
    throw new Error(
      "BLOCKCHAIN_PRIVATE_KEY is missing from backend/.env."
    );
  }

  const backendSignerAddress =
    new ethers.Wallet(backendPrivateKey).address;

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

  const controllerOracleRole =
    await oracleController.ORACLE_ROLE();

  await oracleController.grantRole(
    controllerOracleRole,
    backendSignerAddress
  );

  console.log("Roles granted successfully.");

  saveBackendContractAddresses({
    WALLET_REGISTRY_ADDRESS: await walletRegistry.getAddress(),
    TRANSACTION_LEDGER_ADDRESS: await transactionLedger.getAddress(),
    SECURITY_MANAGER_ADDRESS: await securityManager.getAddress(),
    ORACLE_CONTROLLER_ADDRESS: await oracleController.getAddress(),
  });

  console.log("Deployment complete.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});