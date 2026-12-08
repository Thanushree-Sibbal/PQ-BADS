// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

import "./libraries/DataTypes.sol";
import "./libraries/Errors.sol";

import "./interfaces/IWalletRegistry.sol";
import "./interfaces/ITransactionLedger.sol";
import "./interfaces/ISecurityManager.sol";

/**
 * @title SecurityManager
 * @notice Coordinates wallet management and immutable transaction recording.
 */
contract SecurityManager is
    AccessControl,
    Pausable,
    ReentrancyGuard,
    ISecurityManager
{
    bytes32 public constant ORACLE_ROLE =
        keccak256("ORACLE_ROLE");

    bytes32 public constant PAUSER_ROLE =
        keccak256("PAUSER_ROLE");

    IWalletRegistry public immutable walletRegistry;
    ITransactionLedger public immutable transactionLedger;

    /**
     * @notice Constructor.
     * @param admin Administrator address.
     * @param walletRegistryAddress WalletRegistry contract.
     * @param transactionLedgerAddress TransactionLedger contract.
     */
    constructor(
        address admin,
        address walletRegistryAddress,
        address transactionLedgerAddress
    ) {
        if (
            admin == address(0) ||
            walletRegistryAddress == address(0) ||
            transactionLedgerAddress == address(0)
        ) {
            revert Errors.InvalidAddress();
        }

        walletRegistry = IWalletRegistry(walletRegistryAddress);
        transactionLedger = ITransactionLedger(transactionLedgerAddress);

        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(PAUSER_ROLE, admin);
    }

    modifier onlyOracle() {
        if (!hasRole(ORACLE_ROLE, msg.sender)) {
            revert Errors.Unauthorized();
        }
        _;
    }

    /**
     * @notice Pause contract.
     */
    function pause()
        external
        onlyRole(PAUSER_ROLE)
    {
        _pause();
    }

    /**
     * @notice Unpause contract.
     */
    function unpause()
        external
        onlyRole(PAUSER_ROLE)
    {
        _unpause();
    }

    /**
     * @inheritdoc ISecurityManager
     */
    function processTransaction(
        bytes32 txId,
        address sender,
        address receiver,
        uint256 amount,
        bool pqVerified,
        DataTypes.OracleDecision decision
    )
        external
        override
        onlyOracle
        whenNotPaused
        nonReentrant
    {
        if (sender == address(0) || receiver == address(0)) {
            revert Errors.InvalidAddress();
        }

        if (amount == 0) {
            revert Errors.InvalidAmount();
        }

        if (!walletRegistry.isRegistered(sender)) {
            walletRegistry.registerWallet(sender);
        }

        if (!walletRegistry.isRegistered(receiver)) {
            walletRegistry.registerWallet(receiver);
        }

        walletRegistry.incrementTransactionCount(sender);
        walletRegistry.incrementTransactionCount(receiver);

        DataTypes.TransactionStatus status;

        if (decision == DataTypes.OracleDecision.APPROVE) {
            status = DataTypes.TransactionStatus.APPROVED;
        } else if (decision == DataTypes.OracleDecision.REJECT) {
            status = DataTypes.TransactionStatus.REJECTED;
        } else if (decision == DataTypes.OracleDecision.QUARANTINE) {
            status = DataTypes.TransactionStatus.QUARANTINED;
        } else {
            revert Errors.InvalidOracleDecision();
        }

        transactionLedger.recordTransaction(
            txId,
            sender,
            receiver,
            amount,
            pqVerified,
            decision,
            status
        );

        emit TransactionProcessed(
            txId,
            sender,
            receiver,
            decision,
            status
        );
    }
/**
 * @inheritdoc ISecurityManager
 */
function blockWallet(
    address wallet
)
    external
    override
    onlyOracle
    whenNotPaused
{
    walletRegistry.blockWallet(wallet);

    emit WalletBlocked(wallet);
}

/**
 * @inheritdoc ISecurityManager
 */
function unblockWallet(
    address wallet
)
    external
    override
    onlyOracle
    whenNotPaused
{
    walletRegistry.unblockWallet(wallet);

    emit WalletUnblocked(wallet);
}

/**
 * @inheritdoc ISecurityManager
 */
function updateWalletRisk(
    address wallet,
    uint8 riskScore
)
    external
    override
    onlyOracle
    whenNotPaused
{
    walletRegistry.updateRiskScore(
        wallet,
        riskScore
    );

    emit WalletRiskUpdated(
        wallet,
        riskScore
    );
}
}