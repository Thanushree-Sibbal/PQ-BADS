import TransactionLog
    from "../models/TransactionLog.js";

import Wallet
    from "../models/Wallet.js";

import blockchainService
    from "../blockchain/blockchainService.js";

import {
    decrypt
} from "../utils/encryption.js";


class AdminReviewService {

    /**
     * =====================================================
     * GET PENDING REVIEWS
     * =====================================================
     */
    async getPendingReviews() {

        return TransactionLog
            .find({
                oracleDecision: "REVIEW",
                processingStatus: "UNDER_REVIEW",
                "adminReview.status": "PENDING"
            })
            .populate(
                "initiatedBy",
                "fullName email walletAddress"
            )
            .sort({
                createdAt: -1
            });

    }


    /**
     * =====================================================
     * GET REVIEW HISTORY
     * =====================================================
     */
    async getReviewHistory() {

        return TransactionLog
            .find({
                oracleDecision: "REVIEW",

                "adminReview.status": {
                    $in: [
                        "APPROVED",
                        "REJECTED"
                    ]
                }
            })
            .populate(
                "initiatedBy",
                "fullName email walletAddress"
            )
            .populate(
                "adminReview.reviewedBy",
                "fullName email"
            )
            .sort({
                "adminReview.reviewedAt": -1
            });

    }


    /**
     * =====================================================
     * GET REVIEW DETAILS
     * =====================================================
     */
    async getReviewById(
        transactionId
    ) {

        if (!transactionId) {

            throw new Error(
                "Transaction ID is required."
            );

        }


        const transaction =
            await TransactionLog
                .findOne({
                    transactionId
                })
                .populate(
                    "initiatedBy",
                    "fullName email walletAddress createdAt"
                )
                .populate(
                    "adminReview.reviewedBy",
                    "fullName email"
                );


        if (!transaction) {

            throw new Error(
                "Transaction not found."
            );

        }


        if (
            transaction.oracleDecision !==
            "REVIEW"
        ) {

            throw new Error(
                "Transaction does not require administrator review."
            );

        }


        return transaction;

    }


    /**
     * =====================================================
     * APPROVE REVIEW
     * =====================================================
     *
     * IMPORTANT:
     *
     * The atomic findOneAndUpdate below claims the
     * transaction before blockchain execution.
     *
     * Therefore two administrators cannot execute
     * the same pending payment simultaneously.
     */
    async approve(
        transactionId,
        admin,
        note = null
    ) {

        if (!transactionId) {

            throw new Error(
                "Transaction ID is required."
            );

        }


        const adminId =
            admin?._id ||
            admin?.id;


        if (!adminId) {

            throw new Error(
                "Administrator identity is required."
            );

        }


        // =================================================
        // ATOMICALLY CLAIM REVIEW
        // =================================================

        const transaction =
            await TransactionLog
                .findOneAndUpdate(
                    {
                        transactionId,

                        oracleDecision:
                            "REVIEW",

                        processingStatus:
                            "UNDER_REVIEW",

                        "adminReview.status":
                            "PENDING"
                    },
                    {
                        $set: {

                            processingStatus:
                                "ADMIN_APPROVED",

                            "adminReview.status":
                                "APPROVED",

                            "adminReview.reviewedBy":
                                adminId,

                            "adminReview.reviewedAt":
                                new Date(),

                            "adminReview.note":
                                note?.trim() || null

                        }
                    },
                    {
                        new: true
                    }
                );


        if (!transaction) {

            const existing =
                await TransactionLog
                    .findOne({
                        transactionId
                    });


            if (!existing) {

                throw new Error(
                    "Transaction not found."
                );

            }


            if (
                existing.processingStatus ===
                "COMPLETED"
            ) {

                throw new Error(
                    "Transaction has already been executed."
                );

            }


            if (
                existing.adminReview?.status ===
                "REJECTED"
            ) {

                throw new Error(
                    "Transaction has already been rejected."
                );

            }


            throw new Error(
                "Transaction has already been reviewed or is not awaiting administrator review."
            );

        }


        try {

            // =================================================
            // LOAD SENDER WALLET
            // =================================================

            const senderWallet =
                await Wallet.findOne({

                    walletAddress:
                        transaction.sender

                });


            if (!senderWallet) {

                throw new Error(
                    "Sender wallet not found."
                );

            }


            // =================================================
            // LOAD RECEIVER WALLET
            // =================================================

            const receiverWallet =
                await Wallet.findOne({

                    walletAddress:
                        transaction.receiver

                });


            if (!receiverWallet) {

                throw new Error(
                    "Receiver wallet not found."
                );

            }


            // =================================================
            // VERIFY PQ STATE
            // =================================================

            if (
                transaction.pqStatus !==
                "VALID"
            ) {

                throw new Error(
                    "Transaction cannot be approved because its Post-Quantum signature is not valid."
                );

            }


            if (
                senderWallet.pqVerified !==
                true
            ) {

                throw new Error(
                    "Sender wallet does not have verified Post-Quantum credentials."
                );

            }


            // =================================================
            // RECHECK BLOCKCHAIN SECURITY
            // =================================================

            const senderBlocked =
                await blockchainService
                    .isWalletBlocked(
                        senderWallet.walletAddress
                    );


            if (senderBlocked) {

                throw new Error(
                    "Sender wallet is currently blocked."
                );

            }


            const receiverBlocked =
                await blockchainService
                    .isWalletBlocked(
                        receiverWallet.walletAddress
                    );


            if (receiverBlocked) {

                throw new Error(
                    "Receiver wallet is currently blocked."
                );

            }


            // =================================================
            // DECRYPT ETHEREUM PRIVATE KEY
            // =================================================

            const ethPrivateKey =
                decrypt(
                    senderWallet
                        .encryptedEthPrivateKey
                );


            if (!ethPrivateKey) {

                throw new Error(
                    "Unable to recover sender signing key."
                );

            }


            // =================================================
            // EXECUTE PAYMENT
            // =================================================

            console.log(
                "========================================="
            );

            console.log(
                "ADMIN APPROVED TRANSACTION"
            );

            console.log({
                transactionId:
                    transaction.transactionId,

                sender:
                    transaction.sender,

                receiver:
                    transaction.receiver,

                amount:
                    transaction.amount,

                riskScore:
                    transaction.riskScore
            });

            console.log(
                "Executing blockchain transfer..."
            );


            const transfer =
                await blockchainService
                    .transferEther({

                        privateKey:
                            ethPrivateKey,

                        receiver:
                            transaction.receiver,

                        amount:
                            Number(
                                transaction.amount
                            )

                    });


            if (
                !transfer ||
                !transfer.transactionHash
            ) {

                throw new Error(
                    "Blockchain transfer did not return a transaction hash."
                );

            }


            console.log(
                "ETH transfer successful:"
            );

            console.log(
                transfer.transactionHash
            );


            // =================================================
            // RECORD FINAL TRANSACTION ON LEDGER
            // =================================================

            await blockchainService
                .recordTransaction({

                    transactionId:
                        transaction.transactionId,

                    sender:
                        transaction.sender,

                    receiver:
                        transaction.receiver,

                    amount:
                        Number(
                            transaction.amount
                        ),

                    pqVerified:
                        true,

                    decision:
                        "APPROVE",

                    status:
                        "APPROVED"

                });


            // =================================================
            // MARK COMPLETED
            // =================================================

            transaction.blockchainTxHash =
                transfer.transactionHash;

            transaction.processingStatus =
                "COMPLETED";

            transaction.errorMessage =
                null;


            await transaction.save();


            console.log(
                "Admin-approved transaction completed."
            );

            console.log({
                transactionId:
                    transaction.transactionId,

                blockchainTxHash:
                    transaction.blockchainTxHash,

                processingStatus:
                    transaction.processingStatus,

                adminReview:
                    transaction.adminReview.status
            });

            console.log(
                "========================================="
            );


            return {

                transactionId:
                    transaction.transactionId,

                blockchainTxHash:
                    transaction.blockchainTxHash,

                oracleDecision:
                    transaction.oracleDecision,

                processingStatus:
                    transaction.processingStatus,

                adminReviewStatus:
                    transaction
                        .adminReview
                        .status,

                reviewedAt:
                    transaction
                        .adminReview
                        .reviewedAt,

                amount:
                    transaction.amount,

                sender:
                    transaction.sender,

                receiver:
                    transaction.receiver,

                fundsTransferred:
                    true,

                message:
                    "Transaction approved and executed successfully."

            };

        }

        catch (error) {

            console.error(
                "ADMIN APPROVED TRANSACTION EXECUTION FAILED:"
            );

            console.error(
                error
            );


            /*
             * Do NOT restore UNDER_REVIEW automatically.
             *
             * If sendTransaction() reached Ganache but
             * the application failed afterward, blindly
             * retrying could result in a duplicate payment.
             */

            await TransactionLog
                .updateOne(
                    {
                        _id:
                            transaction._id,

                        processingStatus:
                            "ADMIN_APPROVED"
                    },
                    {
                        $set: {

                            processingStatus:
                                "FAILED",

                            errorMessage:
                                error.message

                        }
                    }
                );


            throw error;

        }

    }


    /**
     * =====================================================
     * REJECT REVIEW
     * =====================================================
     */
    async reject(
        transactionId,
        admin,
        note = null
    ) {

        if (!transactionId) {

            throw new Error(
                "Transaction ID is required."
            );

        }


        const adminId =
            admin?._id ||
            admin?.id;


        if (!adminId) {

            throw new Error(
                "Administrator identity is required."
            );

        }


        const transaction =
            await TransactionLog
                .findOneAndUpdate(
                    {
                        transactionId,

                        oracleDecision:
                            "REVIEW",

                        processingStatus:
                            "UNDER_REVIEW",

                        "adminReview.status":
                            "PENDING"
                    },
                    {
                        $set: {

                            processingStatus:
                                "ADMIN_REJECTED",

                            "adminReview.status":
                                "REJECTED",

                            "adminReview.reviewedBy":
                                adminId,

                            "adminReview.reviewedAt":
                                new Date(),

                            "adminReview.note":
                                note?.trim() || null,

                            errorMessage:
                                "Transaction rejected by administrator."

                        }
                    },
                    {
                        new: true
                    }
                );


        if (!transaction) {

            const existing =
                await TransactionLog
                    .findOne({
                        transactionId
                    });


            if (!existing) {

                throw new Error(
                    "Transaction not found."
                );

            }


            if (
                existing.processingStatus ===
                "COMPLETED"
            ) {

                throw new Error(
                    "Transaction has already been executed."
                );

            }


            if (
                existing.adminReview?.status ===
                "APPROVED"
            ) {

                throw new Error(
                    "Transaction has already been approved."
                );

            }


            throw new Error(
                "Transaction has already been reviewed or is not awaiting administrator review."
            );

        }


        console.log(
            "========================================="
        );

        console.log(
            "ADMIN REJECTED TRANSACTION"
        );

        console.log({

            transactionId:
                transaction.transactionId,

            sender:
                transaction.sender,

            receiver:
                transaction.receiver,

            amount:
                transaction.amount,

            riskScore:
                transaction.riskScore,

            note:
                transaction.adminReview.note

        });

        console.log(
            "No ETH transfer performed."
        );

        console.log(
            "========================================="
        );


        return {

            transactionId:
                transaction.transactionId,

            blockchainTxHash:
                null,

            oracleDecision:
                transaction.oracleDecision,

            processingStatus:
                transaction.processingStatus,

            adminReviewStatus:
                transaction
                    .adminReview
                    .status,

            reviewedAt:
                transaction
                    .adminReview
                    .reviewedAt,

            amount:
                transaction.amount,

            sender:
                transaction.sender,

            receiver:
                transaction.receiver,

            fundsTransferred:
                false,

            message:
                "Transaction rejected by administrator."

        };

    }


    /**
     * =====================================================
     * ADMIN REVIEW STATISTICS
     * =====================================================
     */
    async getStats() {

        const [
            pending,
            approved,
            rejected,
            failed,
            total
        ] =
            await Promise.all([

                TransactionLog.countDocuments({

                    oracleDecision:
                        "REVIEW",

                    processingStatus:
                        "UNDER_REVIEW",

                    "adminReview.status":
                        "PENDING"

                }),


                TransactionLog.countDocuments({

                    oracleDecision:
                        "REVIEW",

                    processingStatus:
                        "COMPLETED",

                    "adminReview.status":
                        "APPROVED"

                }),


                TransactionLog.countDocuments({

                    oracleDecision:
                        "REVIEW",

                    processingStatus:
                        "ADMIN_REJECTED",

                    "adminReview.status":
                        "REJECTED"

                }),


                TransactionLog.countDocuments({

                    oracleDecision:
                        "REVIEW",

                    processingStatus:
                        "FAILED",

                    "adminReview.status":
                        "APPROVED"

                }),


                TransactionLog.countDocuments({

                    oracleDecision:
                        "REVIEW"

                })

            ]);


        return {

            pending,

            approved,

            rejected,

            failed,

            total

        };

    }

}


export default new AdminReviewService();