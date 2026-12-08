// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "../libraries/DataTypes.sol";

/**
 * @title IWalletRegistry
 * @notice Interface for wallet registration and wallet metadata management.
 */
interface IWalletRegistry {
    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------

    event WalletRegistered(address indexed wallet);

    event WalletBlocked(address indexed wallet);

    event WalletUnblocked(address indexed wallet);

    event WalletRiskUpdated(
        address indexed wallet,
        uint8 previousRiskScore,
        uint8 newRiskScore
    );

    event TransactionCountIncremented(
        address indexed wallet,
        uint64 newTransactionCount
    );

    // -------------------------------------------------------------------------
    // External State-Changing Functions
    // -------------------------------------------------------------------------

    /**
     * @notice Register a wallet.
     * @param wallet Wallet address.
     */
    function registerWallet(address wallet) external;

    /**
     * @notice Block a wallet.
     * @param wallet Wallet address.
     */
    function blockWallet(address wallet) external;

    /**
     * @notice Unblock a wallet.
     * @param wallet Wallet address.
     */
    function unblockWallet(address wallet) external;

    /**
     * @notice Update wallet risk score.
     * @param wallet Wallet address.
     * @param riskScore New risk score (0-100).
     */
    function updateRiskScore(
        address wallet,
        uint8 riskScore
    ) external;

    /**
     * @notice Increment transaction count for a wallet.
     * @param wallet Wallet address.
     */
    function incrementTransactionCount(address wallet) external;

    // -------------------------------------------------------------------------
    // View Functions
    // -------------------------------------------------------------------------

    /**
     * @notice Get wallet information.
     * @param wallet Wallet address.
     * @return WalletInfo structure.
     */
    function getWallet(
        address wallet
    ) external view returns (DataTypes.WalletInfo memory);

    /**
     * @notice Check whether a wallet is registered.
     * @param wallet Wallet address.
     * @return True if registered.
     */
    function isRegistered(
        address wallet
    ) external view returns (bool);

    /**
     * @notice Get wallet status.
     * @param wallet Wallet address.
     * @return Wallet status.
     */
    function getWalletStatus(
        address wallet
    ) external view returns (DataTypes.WalletStatus);

    /**
     * @notice Get wallet risk score.
     * @param wallet Wallet address.
     * @return Current risk score.
     */
    function getRiskScore(
        address wallet
    ) external view returns (uint8);

    /**
     * @notice Get wallet transaction count.
     * @param wallet Wallet address.
     * @return Transaction count.
     */
    function getTransactionCount(
        address wallet
    ) external view returns (uint64);
}