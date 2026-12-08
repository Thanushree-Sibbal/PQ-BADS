// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

import "./libraries/DataTypes.sol";
import "./libraries/Errors.sol";
import "./interfaces/ITransactionLedger.sol";

/**
 * @title TransactionLedger
 * @notice Immutable on-chain transaction ledger.
 */
contract TransactionLedger is
    AccessControl,
    Pausable,
    ITransactionLedger
{
    bytes32 public constant SECURITY_MANAGER_ROLE =
        keccak256("SECURITY_MANAGER_ROLE");

    bytes32 public constant PAUSER_ROLE =
        keccak256("PAUSER_ROLE");

    mapping(bytes32 => DataTypes.TransactionRecord) private transactions;
    mapping(bytes32 => bool) private exists;

    /**
     * @notice Initializes the contract.
     * @param admin Administrator address.
     */
    constructor(address admin) {
        if (admin == address(0)) {
            revert Errors.InvalidAddress();
        }

        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(PAUSER_ROLE, admin);
    }

    modifier onlySecurityManager() {
        if (!hasRole(SECURITY_MANAGER_ROLE, msg.sender)) {
            revert Errors.Unauthorized();
        }
        _;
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
     * @inheritdoc ITransactionLedger
     */
    function recordTransaction(
        bytes32 txId,
        address sender,
        address receiver,
        uint256 amount,
        bool pqVerified,
        DataTypes.OracleDecision decision,
        DataTypes.TransactionStatus status
    )
        external
        override
        onlySecurityManager
        whenNotPaused
    {
        if (exists[txId]) {
            revert Errors.TransactionAlreadyExists(txId);
        }

        if (sender == address(0) || receiver == address(0)) {
            revert Errors.InvalidAddress();
        }

        if (amount == 0) {
            revert Errors.InvalidAmount();
        }

        transactions[txId] = DataTypes.TransactionRecord({
            txId: txId,
            sender: sender,
            receiver: receiver,
            amount: amount,
            pqVerified: pqVerified,
            decision: decision,
            status: status,
            timestamp: uint64(block.timestamp)
        });

        exists[txId] = true;

        emit TransactionRecorded(
            txId,
            sender,
            receiver,
            amount
        );
    }

    /**
     * @inheritdoc ITransactionLedger
     */
    function transactionExists(
        bytes32 txId
    )
        external
        view
        override
        returns (bool)
    {
        return exists[txId];
    }

    /**
     * @inheritdoc ITransactionLedger
     */
    function getTransaction(
        bytes32 txId
    )
        external
        view
        override
        returns (DataTypes.TransactionRecord memory)
    {
        if (!exists[txId]) {
            revert Errors.TransactionNotFound(txId);
        }

        return transactions[txId];
    }

    /**
     * @inheritdoc ITransactionLedger
     */
    function getSender(
        bytes32 txId
    )
        external
        view
        override
        returns (address)
    {
        if (!exists[txId]) {
            revert Errors.TransactionNotFound(txId);
        }

        return transactions[txId].sender;
    }

    /**
     * @inheritdoc ITransactionLedger
     */
    function getReceiver(
        bytes32 txId
    )
        external
        view
        override
        returns (address)
    {
        if (!exists[txId]) {
            revert Errors.TransactionNotFound(txId);
        }

        return transactions[txId].receiver;
    }

    /**
     * @inheritdoc ITransactionLedger
     */
    function getAmount(
        bytes32 txId
    )
        external
        view
        override
        returns (uint256)
    {
        if (!exists[txId]) {
            revert Errors.TransactionNotFound(txId);
        }

        return transactions[txId].amount;
    }

    /**
     * @inheritdoc ITransactionLedger
     */
    function isPQVerified(
        bytes32 txId
    )
        external
        view
        override
        returns (bool)
    {
        if (!exists[txId]) {
            revert Errors.TransactionNotFound(txId);
        }

        return transactions[txId].pqVerified;
    }

    /**
     * @inheritdoc ITransactionLedger
     */
    function getOracleDecision(
        bytes32 txId
    )
        external
        view
        override
        returns (DataTypes.OracleDecision)
    {
        if (!exists[txId]) {
            revert Errors.TransactionNotFound(txId);
        }

        return transactions[txId].decision;
    }

    /**
     * @inheritdoc ITransactionLedger
     */
    function getTransactionStatus(
        bytes32 txId
    )
        external
        view
        override
        returns (DataTypes.TransactionStatus)
    {
        if (!exists[txId]) {
            revert Errors.TransactionNotFound(txId);
        }

        return transactions[txId].status;
    }

    /**
     * @inheritdoc ITransactionLedger
     */
    function getTimestamp(
        bytes32 txId
    )
        external
        view
        override
        returns (uint64)
    {
        if (!exists[txId]) {
            revert Errors.TransactionNotFound(txId);
        }

        return transactions[txId].timestamp;
    }
}