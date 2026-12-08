// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "../libraries/DataTypes.sol";

/**
 * @title ITransactionLedger
 * @notice Interface for immutable transaction storage.
 */
interface ITransactionLedger {
    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------

    event TransactionRecorded(
        bytes32 indexed txId,
        address indexed sender,
        address indexed receiver,
        uint256 amount
    );

    // -------------------------------------------------------------------------
    // External State-Changing Functions
    // -------------------------------------------------------------------------

    /**
     * @notice Record a new immutable transaction.
     * @param txId Unique transaction identifier.
     * @param sender Sender wallet.
     * @param receiver Receiver wallet.
     * @param amount Transaction amount.
     * @param pqVerified PQ verification result.
     * @param decision Oracle decision.
     * @param status Final transaction status.
     */
    function recordTransaction(
        bytes32 txId,
        address sender,
        address receiver,
        uint256 amount,
        bool pqVerified,
        DataTypes.OracleDecision decision,
        DataTypes.TransactionStatus status
    ) external;

    // -------------------------------------------------------------------------
    // View Functions
    // -------------------------------------------------------------------------

    /**
     * @notice Returns whether a transaction exists.
     * @param txId Transaction identifier.
     */
    function transactionExists(
        bytes32 txId
    ) external view returns (bool);

    /**
     * @notice Get a complete transaction record.
     * @param txId Transaction identifier.
     */
    function getTransaction(
        bytes32 txId
    ) external view returns (DataTypes.TransactionRecord memory);

    /**
     * @notice Get transaction sender.
     * @param txId Transaction identifier.
     */
    function getSender(
        bytes32 txId
    ) external view returns (address);

    /**
     * @notice Get transaction receiver.
     * @param txId Transaction identifier.
     */
    function getReceiver(
        bytes32 txId
    ) external view returns (address);

    /**
     * @notice Get transaction amount.
     * @param txId Transaction identifier.
     */
    function getAmount(
        bytes32 txId
    ) external view returns (uint256);

    /**
     * @notice Get PQ verification status.
     * @param txId Transaction identifier.
     */
    function isPQVerified(
        bytes32 txId
    ) external view returns (bool);

    /**
     * @notice Get oracle decision.
     * @param txId Transaction identifier.
     */
    function getOracleDecision(
        bytes32 txId
    ) external view returns (DataTypes.OracleDecision);

    /**
     * @notice Get final transaction status.
     * @param txId Transaction identifier.
     */
    function getTransactionStatus(
        bytes32 txId
    ) external view returns (DataTypes.TransactionStatus);

    /**
     * @notice Get transaction timestamp.
     * @param txId Transaction identifier.
     */
    function getTimestamp(
        bytes32 txId
    ) external view returns (uint64);
}