// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "../libraries/DataTypes.sol";

/**
 * @title ISecurityManager
 * @notice Coordinates wallet security actions and immutable transaction
 *         recording. Intended to be called by the OracleController.
 */
interface ISecurityManager {
    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------

    event TransactionProcessed(
        bytes32 indexed txId,
        address indexed sender,
        address indexed receiver,
        DataTypes.OracleDecision decision,
        DataTypes.TransactionStatus status
    );

    event WalletRiskUpdated(
        address indexed wallet,
        uint8 newRiskScore
    );

    event WalletBlocked(
        address indexed wallet
    );

    event WalletUnblocked(
        address indexed wallet
    );

    // -------------------------------------------------------------------------
    // External Functions
    // -------------------------------------------------------------------------

    /**
     * @notice Processes a transaction according to the Oracle decision.
     * @param txId Unique transaction identifier.
     * @param sender Sender wallet.
     * @param receiver Receiver wallet.
     * @param amount Transaction amount.
     * @param pqVerified Result of PQ signature verification.
     * @param decision Oracle decision.
     */
    function processTransaction(
        bytes32 txId,
        address sender,
        address receiver,
        uint256 amount,
        bool pqVerified,
        DataTypes.OracleDecision decision
    ) external;

    /**
     * @notice Blocks a registered wallet.
     * @param wallet Wallet address.
     */
    function blockWallet(
        address wallet
    ) external;

    /**
     * @notice Unblocks a blocked wallet.
     * @param wallet Wallet address.
     */
    function unblockWallet(
        address wallet
    ) external;

    /**
     * @notice Updates a wallet's risk score.
     * @param wallet Wallet address.
     * @param riskScore New risk score (0-100).
     */
    function updateWalletRisk(
        address wallet,
        uint8 riskScore
    ) external;
}