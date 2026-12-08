import { ethers } from "ethers";

import TransactionLedgerArtifact from "../abi/TransactionLedger.json" with { type: "json" };

import { signer } from "../provider.js";

import env from "../../config/env.js";

/**
 * -------------------------------------------------------
 * Transaction Ledger Contract Instance
 * -------------------------------------------------------
 * Uses signer since recordTransaction()
 * is a state-changing blockchain transaction.
 */

const transactionLedger = new ethers.Contract(
    env.blockchain.transactionLedger,
    TransactionLedgerArtifact.abi,
    signer
);

export default transactionLedger;