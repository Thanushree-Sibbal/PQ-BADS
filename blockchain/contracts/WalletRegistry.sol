// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

import "./libraries/DataTypes.sol";
import "./libraries/Errors.sol";
import "./interfaces/IWalletRegistry.sol";

/**
 * @title WalletRegistry
 * @notice Maintains wallet registration, status, risk score and
 *         transaction statistics.
 */
contract WalletRegistry is
    AccessControl,
    Pausable,
    IWalletRegistry
{
    bytes32 public constant SECURITY_MANAGER_ROLE =
        keccak256("SECURITY_MANAGER_ROLE");

    bytes32 public constant PAUSER_ROLE =
        keccak256("PAUSER_ROLE");

    mapping(address => DataTypes.WalletInfo) private wallets;

    /**
     * @notice Initializes the registry.
     * @param admin Address receiving DEFAULT_ADMIN_ROLE.
     */
    constructor(address admin) {
        if (admin == address(0)) {
            revert Errors.InvalidAddress();
        }

        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(PAUSER_ROLE, admin);
    }

    /**
     * @notice Restricts execution to the SecurityManager.
     */
    modifier onlySecurityManager() {
        if (!hasRole(SECURITY_MANAGER_ROLE, msg.sender)) {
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
     * @inheritdoc IWalletRegistry
     */
    function registerWallet(
        address wallet
    )
        external
        override
        onlySecurityManager
        whenNotPaused
    {
        if (wallet == address(0)) {
            revert Errors.InvalidAddress();
        }

        if (wallets[wallet].isRegistered) {
            revert Errors.WalletAlreadyRegistered(wallet);
        }

        wallets[wallet] = DataTypes.WalletInfo({
            isRegistered: true,
            status: DataTypes.WalletStatus.ACTIVE,
            riskScore: 0,
            transactionCount: 0
        });

        emit WalletRegistered(wallet);
    }

    /**
     * @inheritdoc IWalletRegistry
     */
    function blockWallet(
        address wallet
    )
        external
        override
        onlySecurityManager
        whenNotPaused
    {
        DataTypes.WalletInfo storage info = wallets[wallet];

        if (!info.isRegistered) {
            revert Errors.WalletNotRegistered(wallet);
        }

        if (info.status == DataTypes.WalletStatus.BLOCKED) {
            revert Errors.WalletAlreadyBlocked(wallet);
        }

        info.status = DataTypes.WalletStatus.BLOCKED;

        emit WalletBlocked(wallet);
    }

    /**
     * @inheritdoc IWalletRegistry
     */
    function unblockWallet(
        address wallet
    )
        external
        override
        onlySecurityManager
        whenNotPaused
    {
        DataTypes.WalletInfo storage info = wallets[wallet];

        if (!info.isRegistered) {
            revert Errors.WalletNotRegistered(wallet);
        }

        if (info.status != DataTypes.WalletStatus.BLOCKED) {
            revert Errors.WalletNotBlocked(wallet);
        }

        info.status = DataTypes.WalletStatus.ACTIVE;

        emit WalletUnblocked(wallet);
    }

    /**
     * @inheritdoc IWalletRegistry
     */
    function updateRiskScore(
        address wallet,
        uint8 riskScore
    )
        external
        override
        onlySecurityManager
        whenNotPaused
    {
        if (riskScore > 100) {
            revert Errors.InvalidRiskScore(riskScore);
        }

        DataTypes.WalletInfo storage info = wallets[wallet];

        if (!info.isRegistered) {
            revert Errors.WalletNotRegistered(wallet);
        }

        uint8 previousRisk = info.riskScore;
        info.riskScore = riskScore;

        emit WalletRiskUpdated(
            wallet,
            previousRisk,
            riskScore
        );
    }
/**
 * @inheritdoc IWalletRegistry
 */
function incrementTransactionCount(
    address wallet
)
    external
    override
    onlySecurityManager
    whenNotPaused
{
    DataTypes.WalletInfo storage info = wallets[wallet];

    if (!info.isRegistered) {
        revert Errors.WalletNotRegistered(wallet);
    }

    unchecked {
        ++info.transactionCount;
    }

    emit TransactionCountIncremented(
        wallet,
        info.transactionCount
    );
}

/**
 * @inheritdoc IWalletRegistry
 */
function getWallet(
    address wallet
)
    external
    view
    override
    returns (DataTypes.WalletInfo memory)
{
    return wallets[wallet];
}

/**
 * @inheritdoc IWalletRegistry
 */
function isRegistered(
    address wallet
)
    external
    view
    override
    returns (bool)
{
    return wallets[wallet].isRegistered;
}

/**
 * @inheritdoc IWalletRegistry
 */
function getWalletStatus(
    address wallet
)
    external
    view
    override
    returns (DataTypes.WalletStatus)
{
    return wallets[wallet].status;
}

/**
 * @inheritdoc IWalletRegistry
 */
function getRiskScore(
    address wallet
)
    external
    view
    override
    returns (uint8)
{
    return wallets[wallet].riskScore;
}

/**
 * @inheritdoc IWalletRegistry
 */
function getTransactionCount(
    address wallet
)
    external
    view
    override
    returns (uint64)
{
    return wallets[wallet].transactionCount;
}
}