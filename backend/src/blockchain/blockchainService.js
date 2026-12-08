import { ethers } from "ethers";

import oracleManager from "./contracts/oracleManager.js";
import walletRegistry from "./contracts/walletRegistry.js";
import transactionLedger from "./contracts/transactionLedger.js";

import { signer, provider } from "./provider.js";

import env from "../config/env.js";

/**
 * @file blockchainService.js
 * @description
 * Service layer for interacting with blockchain smart contracts.
 */
class BlockchainService {

    /**
     * -------------------------------------------------------
     * Register Wallet
     * -------------------------------------------------------
     */
    async registerWallet(walletAddress) {

        const txId = ethers.id(
            `REGISTER-${walletAddress}-${Date.now()}`
        );

        const tx =
            await oracleManager.submitOracleDecision(

                txId,

                walletAddress,

                walletAddress,

                1,

                true,

                1

            );

        const receipt =
            await tx.wait();

        return {

            transactionHash:
                receipt.hash,

            blockNumber:
                receipt.blockNumber

        };

    }

    /**
     * -------------------------------------------------------
     * Fund Newly Created Wallet
     * -------------------------------------------------------
     */
    async fundWallet(walletAddress) {

        const tx =
            await signer.sendTransaction({

                to: walletAddress,

                value: ethers.parseEther(
                    env.blockchain.initialWalletFunding
                )

            });

        const receipt =
            await tx.wait();

        return {

            transactionHash:
                receipt.hash,

            blockNumber:
                receipt.blockNumber,

            status:
                receipt.status

        };

    }

    /**
     * -------------------------------------------------------
     * Submit Oracle Decision
     * -------------------------------------------------------
     */
    async submitOracleDecision({

        txId,

        sender,

        receiver,

        amount,

        pqVerified,

        decision

    }) {

        const amountWei =
            ethers.parseEther(
                amount.toString()
            );

        const tx =
            await oracleManager.submitOracleDecision(

                txId,

                sender,

                receiver,

                amountWei,

                pqVerified,

                decision

            );

        const receipt =
            await tx.wait();

        return {

            transactionHash:
                receipt.hash,

            blockNumber:
                receipt.blockNumber

        };

    }

    /**
     * -------------------------------------------------------
     * Transfer Ether
     * -------------------------------------------------------
     * Executed ONLY if AI Oracle approves.
     */
    async transferEther({

        privateKey,

        receiver,

        amount

    }) {

        const wallet = new ethers.Wallet(

            privateKey,

            provider

        );

        const tx =
            await wallet.sendTransaction({

                to: receiver,

                value: ethers.parseEther(
                    amount.toString()
                )

            });

        const receipt =
            await tx.wait();

        return {

            transactionHash:
                receipt.hash,

            blockNumber:
                receipt.blockNumber,

            status:
                receipt.status

        };

    }

    /**
     * -------------------------------------------------------
     * Record Transaction in Ledger
     * -------------------------------------------------------
     *
     * OracleDecision
     * 0 = UNKNOWN
     * 1 = APPROVED
     * 2 = REJECTED
     *
     * TransactionStatus
     * 0 = PENDING
     * 1 = COMPLETED
     * 2 = FAILED
     */
    async recordTransaction({

        transactionId,

        sender,

        receiver,

        amount,

        pqVerified,

        decision,

        status

    }) {

        const oracleDecisionMap = {

            NONE: 0,

            APPROVE: 1,

            REJECT: 2,

            QUARANTINE: 3

        };

        const transactionStatusMap = {

            PENDING: 0,

            APPROVED: 1,

            REJECTED: 2,

            QUARANTINED: 3

        };
        console.log("recordTransaction params:", {
            transactionId,
            sender,
            receiver,
            amount,
            pqVerified,
            decision,
            status,
            hashedTxId: transactionId ? ethers.id(transactionId) : undefined,
            oracleDecision: oracleDecisionMap[decision],
            transactionStatus: transactionStatusMap[status]
        });

        const tx =
            await transactionLedger.recordTransaction(

                ethers.id(transactionId),

                sender,

                receiver,

                ethers.parseEther(
                    amount.toString()
                ),

                pqVerified,

                oracleDecisionMap[decision],

                transactionStatusMap[status]

            );

        const receipt =
            await tx.wait();

        return {

            transactionHash:
                receipt.hash,

            blockNumber:
                receipt.blockNumber,

            status:
                receipt.status

        };

    }

    /**
     * -------------------------------------------------------
     * Wallet Details
     * -------------------------------------------------------
     */
    async getWallet(address) {

        const wallet =
            await walletRegistry.getWallet(address);

        const statuses = [

            "UNREGISTERED",

            "ACTIVE",

            "BLOCKED"

        ];

        return {

            isRegistered:
                wallet.isRegistered,

            status:
                statuses[
                Number(wallet.status)
                ],

            riskScore:
                Number(wallet.riskScore),

            transactionCount:
                Number(wallet.transactionCount)

        };

    }

    /**
     * -------------------------------------------------------
     * Transaction Details
     * -------------------------------------------------------
     */
    async getTransaction(txId) {

        const tx =
            await transactionLedger.getTransaction(txId);

        const oracleDecisions = [

            "NONE",

            "APPROVE",

            "REJECT",

            "QUARANTINE"

        ];

        const transactionStatuses = [

            "PENDING",

            "APPROVED",

            "REJECTED",

            "QUARANTINED"

        ];

        return {

            txId:
                tx.txId,

            sender:
                tx.sender,

            receiver:
                tx.receiver,

            amount:
                Number(
                    ethers.formatEther(tx.amount)
                ),

            pqVerified:
                tx.pqVerified,

            oracleDecision:
                oracleDecisions[
                Number(tx.decision)
                ],

            status:
                transactionStatuses[
                Number(tx.status)
                ],

            timestamp:
                Number(tx.timestamp)

        };

    }

    /**
     * -------------------------------------------------------
     * Wallet Registered?
     * -------------------------------------------------------
     */
    async isWalletRegistered(address) {

        const wallet =
            await this.getWallet(address);

        return wallet.isRegistered;

    }

    /**
     * -------------------------------------------------------
     * Wallet Blocked?
     * -------------------------------------------------------
     */
    async isWalletBlocked(address) {

        const wallet = await this.getWallet(address);

        console.log("Blockchain Wallet:", wallet);

        return wallet.status === "BLOCKED";

    }

    /**
     * -------------------------------------------------------
     * Wallet Risk Score
     * -------------------------------------------------------
     */
    async getWalletRiskScore(address) {

        const wallet =
            await this.getWallet(address);

        return wallet.riskScore;

    }

}

const blockchainService =
    new BlockchainService();

export default blockchainService;