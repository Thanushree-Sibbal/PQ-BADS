// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

import "./libraries/DataTypes.sol";
import "./libraries/Errors.sol";
import "./interfaces/ISecurityManager.sol";

/**
 * @title OracleController
 * @notice Single blockchain entry point for the backend Oracle.
 * @dev This contract intentionally contains no business logic. It validates
 *      basic input and forwards requests to the SecurityManager.
 */
contract OracleController is
    AccessControl,
    Pausable,
    ReentrancyGuard
{
    bytes32 public constant ORACLE_ROLE =
        keccak256("ORACLE_ROLE");

    bytes32 public constant PAUSER_ROLE =
        keccak256("PAUSER_ROLE");

    ISecurityManager public immutable securityManager;

    /**
     * @notice Initializes the controller.
     * @param admin Address receiving the admin role.
     * @param securityManagerAddress Deployed SecurityManager contract.
     */
    constructor(
        address admin,
        address securityManagerAddress
    ) {
        if (
            admin == address(0) ||
            securityManagerAddress == address(0)
        ) {
            revert Errors.InvalidAddress();
        }

        securityManager = ISecurityManager(
            securityManagerAddress
        );

        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(PAUSER_ROLE, admin);
        _grantRole(ORACLE_ROLE, admin);
    }

    /**
     * @notice Pause the contract.
     */
    function pause()
        external
        onlyRole(PAUSER_ROLE)
    {
        _pause();
    }

    /**
     * @notice Unpause the contract.
     */
    function unpause()
        external
        onlyRole(PAUSER_ROLE)
    {
        _unpause();
    }

    /**
     * @notice Submit an Oracle decision for a transaction.
     * @param txId Unique transaction identifier.
     * @param sender Sender wallet.
     * @param receiver Receiver wallet.
     * @param amount Transaction amount.
     * @param pqVerified PQ signature verification result.
     * @param decision Oracle decision.
     */
    function submitOracleDecision(
        bytes32 txId,
        address sender,
        address receiver,
        uint256 amount,
        bool pqVerified,
        DataTypes.OracleDecision decision
    )
        external
        onlyRole(ORACLE_ROLE)
        whenNotPaused
        nonReentrant
    {
        if (sender == address(0) || receiver == address(0)) {
            revert Errors.InvalidAddress();
        }

        if (amount == 0) {
            revert Errors.InvalidAmount();
        }

        securityManager.processTransaction(
            txId,
            sender,
            receiver,
            amount,
            pqVerified,
            decision
        );
    }

    /**
     * @notice Block a wallet through the SecurityManager.
     * @param wallet Wallet address.
     */
    function blockWallet(
        address wallet
    )
        external
        onlyRole(ORACLE_ROLE)
        whenNotPaused
    {
        if (wallet == address(0)) {
            revert Errors.InvalidAddress();
        }

        securityManager.blockWallet(wallet);
    }

    /**
     * @notice Unblock a wallet through the SecurityManager.
     * @param wallet Wallet address.
     */
    function unblockWallet(
        address wallet
    )
        external
        onlyRole(ORACLE_ROLE)
        whenNotPaused
    {
        if (wallet == address(0)) {
            revert Errors.InvalidAddress();
        }

        securityManager.unblockWallet(wallet);
    }

    /**
     * @notice Update the risk score of a wallet.
     * @param wallet Wallet address.
     * @param riskScore New risk score (0-100).
     */
    function updateWalletRisk(
        address wallet,
        uint8 riskScore
    )
        external
        onlyRole(ORACLE_ROLE)
        whenNotPaused
    {
        if (wallet == address(0)) {
            revert Errors.InvalidAddress();
        }

        securityManager.updateWalletRisk(
            wallet,
            riskScore
        );
    }
}