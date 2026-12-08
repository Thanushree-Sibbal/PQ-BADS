import crypto from "crypto";

import SecurityError
    from "../utils/SecurityError.js";

import Wallet
    from "../models/Wallet.js";

import TransactionLog
    from "../models/TransactionLog.js";

import blockchainService
    from "../blockchain/blockchainService.js";

import pqcService
    from "../pqc/pqcService.js";

import oracleService
    from "./oracleService.js";

import featureExtractor
    from "../oracle/featureExtractor.js";

import {
    decrypt
} from "../utils/encryption.js";


class TransactionService {

    /**
     * -------------------------------------------------------
     * Create Transaction
     * -------------------------------------------------------
     */

    async create(data, user) {

        const start = Date.now();


        // =====================================================
        // Sender Wallet
        // =====================================================

        const senderWallet =
            await Wallet.findOne({
                owner: user.id
            });

        if (!senderWallet) {

            throw new Error(
                "Sender wallet not found."
            );

        }


        // =====================================================
        // Receiver Wallet
        // =====================================================

        const receiverWallet =
            await Wallet.findOne({

                walletAddress:
                    data.receiver.toLowerCase()

            });

        if (!receiverWallet) {

            throw new Error(
                "Receiver wallet not found."
            );

        }


        if (
            senderWallet.walletAddress ===
            receiverWallet.walletAddress
        ) {

            throw new Error(
                "Sender and receiver wallets cannot be the same."
            );

        }


        // =====================================================
        // Blockchain Wallet Security
        // =====================================================

        const senderBlocked =
            await blockchainService.isWalletBlocked(
                senderWallet.walletAddress
            );

        console.log(
            "Sender:",
            senderWallet.walletAddress
        );

        console.log(
            "Sender Blocked:",
            senderBlocked
        );


        if (senderBlocked) {

            throw new SecurityError({

                stage:
                    "BLOCKCHAIN_SECURITY",

                code:
                    "SENDER_BLOCKED",

                message:
                    "Your wallet has been blocked.",

                details: {

                    walletAddress:
                        senderWallet.walletAddress

                }

            });

        }


        const receiverBlocked =
            await blockchainService.isWalletBlocked(
                receiverWallet.walletAddress
            );


        if (receiverBlocked) {

            throw new SecurityError({

                stage:
                    "BLOCKCHAIN_SECURITY",

                code:
                    "RECEIVER_BLOCKED",

                message:
                    "Receiver wallet is blocked.",

                details: {

                    walletAddress:
                        receiverWallet.walletAddress

                }

            });

        }


        // =====================================================
        // Decrypt Sender Keys
        // =====================================================

        const ethPrivateKey =
            decrypt(
                senderWallet
                    .encryptedEthPrivateKey
            );


        const pqPrivateKey =
            decrypt(
                senderWallet
                    .encryptedPqcPrivateKey
            );


        // =====================================================
        // Create Signed Transaction Payload
        // =====================================================

        const payload =
            JSON.stringify({

                sender:
                    senderWallet.walletAddress,

                receiver:
                    receiverWallet.walletAddress,

                amount:
                    Number(data.amount),

                timestamp:
                    Date.now()

            });


        const transactionHash =
            crypto
                .createHash("sha256")
                .update(payload)
                .digest("hex");


        // =====================================================
        // Post-Quantum Signature
        // =====================================================

        const signature =
            await pqcService.signPayload(

                transactionHash,

                pqPrivateKey

            );


        // =====================================================
        // Security Test — Payload Tampering
        // =====================================================

        let verificationHash =
            transactionHash;


        if (
            data.securityTest
                ?.tamperPayload === true
        ) {

            console.log(
                "⚠ SECURITY TEST: Payload Tampered"
            );


            verificationHash =
                crypto
                    .createHash("sha256")
                    .update(
                        payload +
                        "-tampered"
                    )
                    .digest("hex");

        }


        // =====================================================
        // PQ Signature Verification
        // =====================================================

        const verification =
            await pqcService.verifySignature({

                payload:
                    verificationHash,

                signature:
                    signature.signature,

                public_key:
                    senderWallet.pqPublicKey

            });


        const pqVerified =
            verification.status ===
            "VALID";


        if (!pqVerified) {

            throw new SecurityError({

                stage:
                    "PQC_VERIFICATION",

                code:
                    "INVALID_SIGNATURE",

                message:
                    "Transaction rejected. Invalid Post-Quantum signature.",

                details: {

                    pqVerified: false

                }

            });

        }


        // =====================================================
        // Temporary Transaction For Feature Extraction
        // =====================================================

        const temporaryTransaction = {

            sender:
                senderWallet.walletAddress,

            receiver:
                receiverWallet.walletAddress,

            amount:
                Number(data.amount),

            pqVerified,

            senderBlocked,

            receiverBlocked,

            blockNumber: 0,

            gasPrice: 0,

            gasUsed: 21000,

            smartContractInteraction:
                false,

            geoRiskScore: 0,

            deviceRiskScore: 0

        };


        // =====================================================
        // Feature Extraction
        // =====================================================

        const features =
            await featureExtractor.extract(
                temporaryTransaction
            );


        console.log(
            "========== AI ORACLE FEATURES =========="
        );

        console.log(
            JSON.stringify(
                features,
                null,
                2
            )
        );

        console.log(
            "Feature Count:",
            Object.keys(features).length
        );

        console.log(
            "========================================="
        );


        // =====================================================
        // Security Test — Force High Risk
        // =====================================================

        if (
            data.securityTest
                ?.forceHighRisk === true
        ) {

            console.log(
                "⚠ SECURITY TEST: High Risk Transaction"
            );


            /*
             * Keep the feature names consistent
             * with the actual 44-feature model.
             */

            features.amount =
                1000000;

            features.walletRiskScore =
                900;

            features.rapidTransactionCount =
                500;

            features.geoRiskScore =
                100;

            features.deviceRiskScore =
                100;

            features.blockedWallet =
                true;

        }


        // =====================================================
        // AI Oracle
        // =====================================================

        const oracle =
            await oracleService
                .evaluateTransaction(
                    features
                );


        console.log(
            "Oracle Response:"
        );

        console.log(
            oracle
        );


        // =====================================================
        // Transaction ID
        // =====================================================

        const transactionId =
            crypto.randomUUID();


        // =====================================================
        // Common Oracle Data
        // =====================================================

        const severity =
            this.getSeverity(
                oracle.riskScore
            );


        const prediction =
            oracle.label
                ?.toUpperCase() ===
                "SUSPICIOUS"

                ? "ANOMALY"

                : oracle.label
                    ?.toUpperCase() ===
                    "ANOMALY"

                    ? "ANOMALY"

                    : "NORMAL";


        // =====================================================
        // REVIEW
        //
        // Human-in-the-loop workflow.
        //
        // IMPORTANT:
        // No ETH transfer.
        // No final blockchain ledger entry.
        // =====================================================

        if (
            oracle.decision ===
            "REVIEW"
        ) {

            const log =
                await TransactionLog.create({

                    transactionId,

                    blockchainTxHash:
                        null,

                    sender:
                        senderWallet.walletAddress,

                    receiver:
                        receiverWallet.walletAddress,

                    amount:
                        Number(data.amount),

                    pqStatus:
                        "VALID",

                    oracleDecision:
                        "REVIEW",

                    prediction,

                    severity,

                    riskScore:
                        oracle.riskScore,

                    confidence:
                        oracle.confidence,

                    anomalyProbability:
                        oracle.probability,

                    topRiskFactors:
                        oracle.reasons || [],

                    processingStatus:
                        "UNDER_REVIEW",

                    adminReview: {

                        status:
                            "PENDING",

                        reviewedBy:
                            null,

                        reviewedAt:
                            null,

                        note:
                            null

                    },

                    initiatedBy:
                        user.id,

                    responseTimeMs:
                        Date.now() - start

                });


            console.log(
                "========================================="
            );

            console.log(
                "TRANSACTION HELD FOR ADMIN REVIEW"
            );

            console.log({
                transactionId:
                    log.transactionId,

                oracleDecision:
                    log.oracleDecision,

                processingStatus:
                    log.processingStatus,

                riskScore:
                    log.riskScore
            });

            console.log(
                "========================================="
            );


            return {

                transactionId:
                    log.transactionId,

                blockchainTxHash:
                    null,

                decision:
                    "REVIEW",

                status:
                    "UNDER_REVIEW",

                adminReviewStatus:
                    "PENDING",

                label:
                    oracle.label,

                riskScore:
                    oracle.riskScore,

                confidence:
                    oracle.confidence,

                probability:
                    oracle.probability,

                pqVerified,

                reasons:
                    oracle.reasons,

                summary:
                    "Transaction is awaiting administrator security review.",

                fundsTransferred:
                    false

            };

        }


        // =====================================================
        // QUARANTINED / REJECTED
        //
        // Persist security event before throwing.
        // =====================================================

        if (
            oracle.decision ===
                "QUARANTINED" ||
            oracle.decision ===
                "REJECTED"
        ) {

            const blockedLog =
                await TransactionLog.create({

                    transactionId,

                    blockchainTxHash:
                        null,

                    sender:
                        senderWallet.walletAddress,

                    receiver:
                        receiverWallet.walletAddress,

                    amount:
                        Number(data.amount),

                    pqStatus:
                        "VALID",

                    oracleDecision:
                        oracle.decision,

                    prediction,

                    severity,

                    riskScore:
                        oracle.riskScore,

                    confidence:
                        oracle.confidence,

                    anomalyProbability:
                        oracle.probability,

                    topRiskFactors:
                        oracle.reasons || [],

                    processingStatus:
                        "FAILED",

                    adminReview: {

                        status:
                            "NOT_REQUIRED"

                    },

                    initiatedBy:
                        user.id,

                    responseTimeMs:
                        Date.now() - start,

                    errorMessage:
                        oracle.decision ===
                        "REJECTED"

                            ? "Transaction rejected by AI Oracle."

                            : "Transaction quarantined by AI Oracle."

                });


            // -------------------------------------------------
            // Update blockchain wallet risk
            // -------------------------------------------------

            try {

                await blockchainService
                    .submitOracleDecision({

                        walletAddress:
                            senderWallet.walletAddress,

                        decision:
                            oracle.decision ===
                            "REJECTED"

                                ? "REJECT"

                                : "QUARANTINE",

                        riskScore:
                            oracle.riskScore

                    });

            } catch (error) {

                console.error(
                    "Oracle decision submission failed:",
                    error.message
                );

            }


            throw new SecurityError({

                stage:
                    "AI_ORACLE",

                code:
                    oracle.decision,

                message:
                    oracle.decision ===
                    "REJECTED"

                        ? "Transaction rejected by AI Oracle."

                        : "Transaction quarantined by AI Oracle.",

                details: {

                    transactionId:
                        blockedLog.transactionId,

                    riskScore:
                        oracle.riskScore,

                    confidence:
                        oracle.confidence,

                    reasons:
                        oracle.reasons,

                    fundsTransferred:
                        false

                }

            });

        }


        // =====================================================
        // Defensive Check
        // =====================================================

        if (
            oracle.decision !==
            "APPROVED"
        ) {

            throw new Error(
                `Unsupported Oracle decision: ${oracle.decision}`
            );

        }


        // =====================================================
        // APPROVED TRANSACTION
        // =====================================================

        const blockchainDecision =
            "APPROVE";

        const blockchainStatus =
            "APPROVED";


        // =====================================================
        // Transfer ETH
        // =====================================================

        const transfer =
            await blockchainService
                .transferEther({

                    privateKey:
                        ethPrivateKey,

                    receiver:
                        receiverWallet.walletAddress,

                    amount:
                        Number(data.amount)

                });


        const blockchainHash =
            transfer.transactionHash;

        const blockNumber =
            transfer.blockNumber;

        const transferStatus =
            transfer.status;


        console.log({

            transactionId,

            blockchainHash,

            blockNumber,

            transferStatus

        });


        // =====================================================
        // Record Approved Transaction On Blockchain Ledger
        // =====================================================

        await blockchainService
            .recordTransaction({

                transactionId,

                sender:
                    senderWallet.walletAddress,

                receiver:
                    receiverWallet.walletAddress,

                amount:
                    Number(data.amount),

                pqVerified,

                decision:
                    blockchainDecision,

                status:
                    blockchainStatus

            });


        // =====================================================
        // Save Approved Transaction
        // =====================================================

        const log =
            await TransactionLog.create({

                transactionId,

                blockchainTxHash:
                    blockchainHash,

                sender:
                    senderWallet.walletAddress,

                receiver:
                    receiverWallet.walletAddress,

                amount:
                    Number(data.amount),

                pqStatus:
                    "VALID",

                oracleDecision:
                    "APPROVED",

                prediction,

                severity,

                riskScore:
                    oracle.riskScore,

                confidence:
                    oracle.confidence,

                anomalyProbability:
                    oracle.probability,

                topRiskFactors:
                    oracle.reasons || [],

                processingStatus:
                    "COMPLETED",

                adminReview: {

                    status:
                        "NOT_REQUIRED"

                },

                initiatedBy:
                    user.id,

                responseTimeMs:
                    Date.now() - start

            });


        

        // =====================================================
        // Response
        // =====================================================

        return {

            transactionId:
                log.transactionId,

            blockchainTxHash:
                blockchainHash,

            decision:
                oracle.decision,

            status:
                "COMPLETED",

            label:
                oracle.label,

            riskScore:
                oracle.riskScore,

            confidence:
                oracle.confidence,

            probability:
                oracle.probability,

            pqVerified,

            reasons:
                oracle.reasons,

            summary:
                oracle.summary,

            fundsTransferred:
                true

        };

    }


    /**
     * -------------------------------------------------------
     * Risk Severity
     * -------------------------------------------------------
     */

    getSeverity(riskScore) {

        if (riskScore >= 850) {
            return "CRITICAL";
        }

        if (riskScore >= 600) {
            return "HIGH";
        }

        if (riskScore >= 300) {
            return "MEDIUM";
        }

        return "LOW";

    }


    /**
     * -------------------------------------------------------
     * Get User Transactions
     * -------------------------------------------------------
     */

    async getUserTransactions(user) {

        const wallet =
            await Wallet.findOne({

                owner:
                    user.id

            });


        if (!wallet) {

            throw new Error(
                "Wallet not found."
            );

        }


        return TransactionLog
            .find({

                $or: [

                    {
                        sender:
                            wallet.walletAddress
                    },

                    {
                        receiver:
                            wallet.walletAddress
                    }

                ]

            })

            .sort({
                createdAt: -1
            });

    }


    /**
     * -------------------------------------------------------
     * Get Transaction By Id
     * -------------------------------------------------------
     */

    async getTransactionById(id) {

        const transaction =
            await TransactionLog
                .findOne({

                    transactionId:
                        id

                });


        if (!transaction) {

            throw new Error(
                "Transaction not found."
            );

        }


        return transaction;

    }


    /**
     * -------------------------------------------------------
     * Dashboard Statistics
     * -------------------------------------------------------
     */

    async getDashboardStats(user) {

        const wallet =
            await Wallet.findOne({

                owner:
                    user.id

            });


        if (!wallet) {

            throw new Error(
                "Wallet not found."
            );

        }


        const transactions =
            await TransactionLog.find({

                $or: [

                    {
                        sender:
                            wallet.walletAddress
                    },

                    {
                        receiver:
                            wallet.walletAddress
                    }

                ]

            });


        const totalTransactions =
            transactions.length;


        const approvedTransactions =
            transactions.filter(

                (tx) =>
                    tx.oracleDecision ===
                    "APPROVED" ||

                    (
                        tx.oracleDecision ===
                        "REVIEW" &&

                        tx.adminReview?.status ===
                        "APPROVED" &&

                        tx.processingStatus ===
                        "COMPLETED"
                    )

            ).length;


        const reviewTransactions =
            transactions.filter(

                (tx) =>
                    tx.processingStatus ===
                    "UNDER_REVIEW" &&

                    tx.adminReview?.status ===
                    "PENDING"

            ).length;


        const rejectedTransactions =
            transactions.filter(

                (tx) =>
                    tx.oracleDecision ===
                    "REJECTED" ||

                    tx.adminReview?.status ===
                    "REJECTED"

            ).length;


        const quarantinedTransactions =
            transactions.filter(

                (tx) =>
                    tx.oracleDecision ===
                    "QUARANTINED"

            ).length;


        /*
         * Count only transactions that actually
         * completed a blockchain transfer.
         */

        const totalTransferred =
            transactions.reduce(

                (sum, tx) => {

                    const completed =
                        tx.processingStatus ===
                        "COMPLETED";

                    const outgoing =
                        tx.sender ===
                        wallet.walletAddress;

                    return (
                        completed &&
                        outgoing
                    )
                        ? sum + tx.amount
                        : sum;

                },

                0

            );


        const averageRiskScore =
            totalTransactions === 0

                ? 0

                : Math.round(

                    transactions.reduce(

                        (sum, tx) =>
                            sum +
                            (tx.riskScore || 0),

                        0

                    ) /
                    totalTransactions

                );


        const walletRisk =
            await blockchainService
                .getWalletRiskScore(
                    wallet.walletAddress
                );


        return {

            walletAddress:
                wallet.walletAddress,

            totalTransactions,

            approvedTransactions,

            reviewTransactions,

            rejectedTransactions,

            quarantinedTransactions,

            totalTransferred,

            averageRiskScore,

            walletRiskScore:
                walletRisk

        };

    }


    /**
     * -------------------------------------------------------
     * Recent Transactions
     * -------------------------------------------------------
     */

    async getRecentTransactions(
        user,
        limit = 10
    ) {

        const wallet =
            await Wallet.findOne({

                owner:
                    user.id

            });


        if (!wallet) {

            throw new Error(
                "Wallet not found."
            );

        }


        return TransactionLog
            .find({

                $or: [

                    {
                        sender:
                            wallet.walletAddress
                    },

                    {
                        receiver:
                            wallet.walletAddress
                    }

                ]

            })

            .sort({
                createdAt: -1
            })

            .limit(limit);

    }

}


const transactionService =
    new TransactionService();


export default transactionService;