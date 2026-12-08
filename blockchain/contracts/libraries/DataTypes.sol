// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title DataTypes
 * @notice Shared data structures used across the Post Quantum Blockchain
 *         Anomaly Oracle smart contract system.
 */
library DataTypes {
    /**
     * @notice Current lifecycle state of a wallet.
     */
    enum WalletStatus {
        UNREGISTERED,
        ACTIVE,
        BLOCKED
    }

    /**
     * @notice Oracle decision for a transaction.
     */
    enum OracleDecision {
        NONE,
        APPROVE,
        REJECT,
        QUARANTINE
    }

    /**
     * @notice Final transaction status stored on-chain.
     */
    enum TransactionStatus {
        PENDING,
        APPROVED,
        REJECTED,
        QUARANTINED
    }

    /**
     * @notice Wallet metadata.
     * @param isRegistered Whether the wallet has been registered.
     * @param status Current wallet status.
     * @param riskScore Current wallet risk score (0-100).
     * @param transactionCount Total recorded transactions.
     */
    struct WalletInfo {
        bool isRegistered;
        WalletStatus status;
        uint8 riskScore;
        uint64 transactionCount;
    }

    /**
     * @notice Immutable transaction record.
     * @param txId Unique transaction identifier.
     * @param sender Sender wallet.
     * @param receiver Receiver wallet.
     * @param amount Transaction amount.
     * @param pqVerified Post-Quantum signature verification result.
     * @param decision Oracle decision.
     * @param status Final transaction status.
     * @param timestamp Block timestamp when recorded.
     */
    struct TransactionRecord {
        bytes32 txId;
        address sender;
        address receiver;
        uint256 amount;
        bool pqVerified;
        OracleDecision decision;
        TransactionStatus status;
        uint64 timestamp;
    }
}