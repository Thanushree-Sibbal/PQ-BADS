import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

const BlockchainModule = buildModule("BlockchainModule", (m) => {
  // ---------------------------------------------------------------------------
  // Accounts
  // ---------------------------------------------------------------------------

  const admin = m.getAccount(0);

  // ---------------------------------------------------------------------------
  // Deploy Core Contracts
  // ---------------------------------------------------------------------------

  const walletRegistry = m.contract("WalletRegistry", [admin]);

  const transactionLedger = m.contract("TransactionLedger", [admin]);

  const securityManager = m.contract("SecurityManager", [
    admin,
    walletRegistry,
    transactionLedger,
  ]);

  const oracleController = m.contract("OracleController", [
    admin,
    securityManager,
  ]);

  // ---------------------------------------------------------------------------
  // Role Identifiers
  // ---------------------------------------------------------------------------

  const SECURITY_MANAGER_ROLE = m.staticCall(
    walletRegistry,
    "SECURITY_MANAGER_ROLE",
    []
  );

  const LEDGER_SECURITY_MANAGER_ROLE = m.staticCall(
    transactionLedger,
    "SECURITY_MANAGER_ROLE",
    []
  );

  const ORACLE_ROLE = m.staticCall(
    securityManager,
    "ORACLE_ROLE",
    []
  );

  // ---------------------------------------------------------------------------
  // Grant Roles
  // ---------------------------------------------------------------------------

  m.call(
    walletRegistry,
    "grantRole",
    [SECURITY_MANAGER_ROLE, securityManager]
  );

  m.call(
    transactionLedger,
    "grantRole",
    [LEDGER_SECURITY_MANAGER_ROLE, securityManager]
  );

  m.call(
    securityManager,
    "grantRole",
    [ORACLE_ROLE, oracleController]
  );

  return {
    walletRegistry,
    transactionLedger,
    securityManager,
    oracleController,
  };
});

export default BlockchainModule;