import dotenv from "dotenv";

dotenv.config();

/**
 * @file env.js
 * @description Centralized environment configuration.
 */

const required = [
  "PORT",
  "MONGODB_URI",
  "JWT_SECRET",
  "JWT_EXPIRES_IN",
  "BLOCKCHAIN_RPC_URL",
  "BLOCKCHAIN_PRIVATE_KEY",
  "CHAIN_ID",
  "WALLET_REGISTRY_ADDRESS",
  "TRANSACTION_LEDGER_ADDRESS",
  "SECURITY_MANAGER_ADDRESS",
  "ORACLE_CONTROLLER_ADDRESS",
  "AI_ORACLE_BASE_URL",
  "PQ_SERVICE_BASE_URL",
  "INITIAL_WALLET_FUNDING",
  "CORS_ORIGIN"
];

for (const variable of required) {
  if (!process.env[variable]) {
    throw new Error(
      `Missing required environment variable: ${variable}`
    );
  }
}

const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV || "development",

  port: Number(process.env.PORT),

  apiPrefix: process.env.API_PREFIX || "/api",

  mongodbUri: process.env.MONGODB_URI,

  jwt: Object.freeze({
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN
  }),

  blockchain: Object.freeze({
    rpcUrl: process.env.BLOCKCHAIN_RPC_URL,
    privateKey: process.env.BLOCKCHAIN_PRIVATE_KEY,
    chainId: Number(process.env.CHAIN_ID),

    walletRegistry:
      process.env.WALLET_REGISTRY_ADDRESS,

    transactionLedger:
      process.env.TRANSACTION_LEDGER_ADDRESS,

    initialWalletFunding:
    process.env.INITIAL_WALLET_FUNDING,
    
    securityManager:
      process.env.SECURITY_MANAGER_ADDRESS,

    oracleController:
      process.env.ORACLE_CONTROLLER_ADDRESS
  }),

  ai: Object.freeze({
    baseUrl: process.env.AI_ORACLE_BASE_URL
  }),

  pq: Object.freeze({
    baseUrl: process.env.PQ_SERVICE_BASE_URL
  }),

  cors: Object.freeze({
    origin: process.env.CORS_ORIGIN
  }),

  logLevel: process.env.LOG_LEVEL || "info"
});

export default env;