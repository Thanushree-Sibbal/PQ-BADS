import crypto from "crypto";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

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

const QUANTUMSHIELD_DATASET_PATH =
    path.resolve(
        path.dirname(fileURLToPath(import.meta.url)),
        "../../data/quantumshield-transactions.csv"
    );

const QUANTUMSHIELD_SOURCE =
    "QUANTUMSHIELD_HISTORICAL_REPLAY";

const QUANTUMSHIELD_SNAPSHOT_BLOCK =
    25533210;

let quantumShieldReplayIterator = null;


async function* readQuantumShieldTransactions() {

    while (true) {

        if (!fs.existsSync(QUANTUMSHIELD_DATASET_PATH)) {
            throw new Error(
                "QuantumShield replay dataset is missing. Run `node scripts/downloadQuantumShieldTransactions.js` from the backend directory."
            );
        }

        const input =
            fs.createReadStream(
                QUANTUMSHIELD_DATASET_PATH,
                {
                    encoding: "utf8"
                }
            );

        const lines =
            readline.createInterface({
                input,
                crlfDelay: Infinity
            });

        let isHeader = true;
        let rowCount = 0;

        for await (const line of lines) {

            if (isHeader) {
                isHeader = false;

                if (
                    line !==
                    "tx_hash,block_number,timestamp,from_address,to_address,value_wei,gas,gas_price,nonce"
                ) {
                    throw new Error(
                        "QuantumShield replay dataset has an unexpected CSV header."
                    );
                }

                continue;
            }

            if (!line.trim()) {
                continue;
            }

            const [
                transactionHash,
                blockNumber,
                timestamp,
                sender,
                receiver,
                valueWei,
                gas,
                gasPrice,
                nonce
            ] = line.split(",");

            if (
                !/^[a-fA-F0-9]{64}$/.test(transactionHash || "") ||
                !/^0x[a-fA-F0-9]{40}$/.test(sender || "") ||
                !/^0x[a-fA-F0-9]{40}$/.test(receiver || "") ||
                !Number.isFinite(Number(timestamp)) ||
                !Number.isFinite(Number(valueWei))
            ) {
                throw new Error(
                    `QuantumShield replay dataset contains an invalid transaction row at row ${rowCount + 2}.`
                );
            }

            rowCount += 1;

            yield {
                transactionId:
                    `quantumshield-${transactionHash.toLowerCase()}`,
                blockchainTxHash:
                    `0x${transactionHash.toLowerCase()}`,
                sender:
                    sender.toLowerCase(),
                receiver:
                    receiver.toLowerCase(),
                senderName:
                    "Ethereum wallet",
                receiverName:
                    "Ethereum wallet",
                amount:
                    Number(valueWei) / 1e18,
                blockNumber:
                    Number(blockNumber),
                timestamp:
                    new Date(Number(timestamp) * 1000).toISOString(),
                gas:
                    Number(gas),
                gasPrice:
                    Number(gasPrice),
                nonce:
                    Number(nonce),
                oracleDecision:
                    null,
                securityStatus:
                    null,
                processingStatus:
                    "HISTORICAL_REPLAY",
                source:
                    QUANTUMSHIELD_SOURCE,
                sourceLabel:
                    "QuantumShield historical replay",
                snapshotBlock:
                    QUANTUMSHIELD_SNAPSHOT_BLOCK
            };
        }

        if (rowCount === 0) {
            throw new Error(
                "QuantumShield replay dataset has no transaction rows."
            );
        }

        lines.close();
        input.destroy();
    }

}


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

                    isDemo:
                        Boolean(
                            senderWallet.isDemo &&
                            receiverWallet.isDemo
                        ),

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

                    securityStatus:
                        oracle.securityStatus || "NORMAL",

                    attackType:
                        oracle.attackType || "normal",

                    modelClassProbabilities:
                        oracle.classProbabilities || {},

                    securitySignals:
                        oracle.securitySignals || {},

                    inferenceLatencyMs:
                        oracle.inferenceLatencyMs || 0,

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

                securityStatus:
                    oracle.securityStatus,

                attackType:
                    oracle.attackType,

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

                    isDemo:
                        Boolean(
                            senderWallet.isDemo &&
                            receiverWallet.isDemo
                        ),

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

                    securityStatus:
                        oracle.securityStatus || "MALICIOUS",

                    attackType:
                        oracle.attackType || "abnormal_behavior",

                    modelClassProbabilities:
                        oracle.classProbabilities || {},

                    securitySignals:
                        oracle.securitySignals || {},

                    inferenceLatencyMs:
                        oracle.inferenceLatencyMs || 0,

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

                    securityStatus:
                        oracle.securityStatus,

                    attackType:
                        oracle.attackType,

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

                isDemo:
                    Boolean(
                        senderWallet.isDemo &&
                        receiverWallet.isDemo
                    ),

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

                securityStatus:
                    oracle.securityStatus || "NORMAL",

                attackType:
                    oracle.attackType || "normal",

                modelClassProbabilities:
                    oracle.classProbabilities || {},

                securitySignals:
                    oracle.securitySignals || {},

                inferenceLatencyMs:
                    oracle.inferenceLatencyMs || 0,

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

            securityStatus:
                oracle.securityStatus,

            attackType:
                oracle.attackType,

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

    async getRecentNetworkTransactions(limit = 30) {

        const safeLimit =
            Math.min(
                Math.max(Number(limit) || 30, 1),
                50
            );

        const transactions =
            await TransactionLog
                .find({
                    sender: {
                        $exists: true
                    },
                    receiver: {
                        $exists: true
                    }
                })
                .sort({
                    createdAt: -1
                })
                .limit(safeLimit)
                .lean();

        const addresses =
            [...new Set(
                transactions.flatMap((transaction) => [
                    transaction.sender,
                    transaction.receiver
                ])
            )];

        const wallets =
            await Wallet.find({
                walletAddress: {
                    $in: addresses
                }
            })
                .select("walletAddress owner")
                .populate("owner", "fullName")
                .lean();

        const walletByAddress =
            new Map(
                wallets.map((wallet) => [
                    wallet.walletAddress.toLowerCase(),
                    wallet.owner?.fullName || null
                ])
            );

        const applicationTransactions =
            transactions.map((transaction) => ({
            ...transaction,
            source:
                "APPLICATION",
            senderName:
                walletByAddress.get(transaction.sender.toLowerCase()) ||
                "External wallet",
            receiverName:
                walletByAddress.get(transaction.receiver.toLowerCase()) ||
                "External wallet"
            }));

        quantumShieldReplayIterator ??=
            readQuantumShieldTransactions();

        const quantumShieldTransactions = [];

        for (let index = 0; index < 8; index += 1) {
            const next =
                await quantumShieldReplayIterator.next();

            if (next.done) {
                quantumShieldReplayIterator =
                    readQuantumShieldTransactions();

                const first =
                    await quantumShieldReplayIterator.next();

                if (first.done) {
                    throw new Error(
                        "QuantumShield replay dataset ended before a transaction could be read."
                    );
                }

                quantumShieldTransactions.push(
                    {
                        ...first.value,
                        streamedAt:
                            new Date(Date.now() + index).toISOString()
                    }
                );
            } else {
                quantumShieldTransactions.push(
                    {
                        ...next.value,
                        streamedAt:
                            new Date(Date.now() + index).toISOString()
                    }
                );
            }
        }

        return [
            ...quantumShieldTransactions,
            ...applicationTransactions
        ]
            .slice(0, safeLimit);

    }

}


const transactionService =
    new TransactionService();


export default transactionService;