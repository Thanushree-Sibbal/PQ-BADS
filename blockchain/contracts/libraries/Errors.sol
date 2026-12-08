// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title Errors
 * @notice Custom errors used throughout the Post Quantum Blockchain
 *         Anomaly Oracle smart contract system.
 */
library Errors {
    // -------------------------------------------------------------------------
    // Access Control
    // -------------------------------------------------------------------------

    error Unauthorized();

    // -------------------------------------------------------------------------
    // Wallet Errors
    // -------------------------------------------------------------------------

    error WalletAlreadyRegistered(address wallet);
    error WalletNotRegistered(address wallet);
    error WalletAlreadyBlocked(address wallet);
    error WalletNotBlocked(address wallet);
    error InvalidWallet(address wallet);

    // -------------------------------------------------------------------------
    // Transaction Errors
    // -------------------------------------------------------------------------

    error TransactionAlreadyExists(bytes32 txId);
    error TransactionNotFound(bytes32 txId);
    error InvalidTransactionStatus(bytes32 txId);

    // -------------------------------------------------------------------------
    // Validation Errors
    // -------------------------------------------------------------------------

    error InvalidRiskScore(uint8 riskScore);
    error InvalidOracleDecision();
    error InvalidAddress();
    error InvalidAmount();
    error InvalidInput();

    // -------------------------------------------------------------------------
    // System Errors
    // -------------------------------------------------------------------------

    error ContractPaused();
}