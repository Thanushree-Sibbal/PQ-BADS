import Wallet from "../models/Wallet.js";
import TransactionLog from "../models/TransactionLog.js";
import User from "../models/User.js";


class AdminNetworkService {

    /**
     * =====================================================
     * Get Registered Wallet Security Network
     * =====================================================
     *
     * IMPORTANT:
     *
     * Only wallets stored in the MongoDB Wallet collection
     * are allowed to become graph nodes.
     *
     * TransactionLog is used only for:
     * - transaction statistics
     * - wallet relationships
     * - risk information
     * - review information
     */
    async getNetwork() {

        // =================================================
        // LOAD REGISTERED WALLETS
        // =================================================

        const wallets =
            await Wallet.find({})
                .lean();


        /**
         * Build the authoritative set of wallet addresses.
         *
         * If an address is not present here, it MUST NOT
         * appear anywhere in the network graph.
         */
        const registeredAddresses =
            new Set();


        const walletByAddress =
            new Map();


        for (const wallet of wallets) {

            if (!wallet.walletAddress) {
                continue;
            }


            const address =
                wallet.walletAddress
                    .toLowerCase();


            registeredAddresses.add(
                address
            );


            walletByAddress.set(
                address,
                wallet
            );

        }


        // =================================================
        // LOAD USERS
        // =================================================

        const users =
            await User.find({})
                .select(
                    "fullName email walletAddress role"
                )
                .lean();


        const userByWallet =
            new Map();


        for (const user of users) {

            if (!user.walletAddress) {
                continue;
            }


            const address =
                user.walletAddress
                    .toLowerCase();


            /**
             * Do not map users whose wallet is not
             * registered in the Wallet collection.
             */
            if (
                !registeredAddresses.has(
                    address
                )
            ) {
                continue;
            }


            userByWallet.set(
                address,
                user
            );

        }


        // =================================================
        // LOAD TRANSACTIONS
        // =================================================

        const transactions =
            await TransactionLog.find({})
                .sort({
                    createdAt: -1
                })
                .lean();


        // =================================================
        // WALLET STATISTICS
        // =================================================

        const walletStats =
            new Map();


        /**
         * Statistics are created ONLY for wallets that
         * actually exist in MongoDB.
         */
        function ensureStats(address) {

            if (!address) {
                return null;
            }


            const normalized =
                address.toLowerCase();


            if (
                !registeredAddresses.has(
                    normalized
                )
            ) {

                return null;

            }


            if (
                !walletStats.has(
                    normalized
                )
            ) {

                walletStats.set(
                    normalized,
                    {

                        totalTransactions: 0,

                        approvedTransactions: 0,

                        pendingReviews: 0,

                        adminApproved: 0,

                        adminRejected: 0,

                        rejectedTransactions: 0,

                        quarantinedTransactions: 0,

                        totalRiskScore: 0,

                        riskSamples: 0,

                        connectedWallets:
                            new Set()

                    }
                );

            }


            return walletStats.get(
                normalized
            );

        }


        /**
         * Initialise every registered wallet.
         *
         * This is important because a newly-created wallet
         * with zero transactions should STILL appear in
         * the admin network.
         */
        for (
            const address
            of registeredAddresses
        ) {

            ensureStats(
                address
            );

        }


        // =================================================
        // ANALYSE TRANSACTION HISTORY
        // =================================================

        for (
            const transaction
            of transactions
        ) {

            const sender =
                transaction.sender
                    ?.toLowerCase();


            const receiver =
                transaction.receiver
                    ?.toLowerCase();


            const senderRegistered =
                registeredAddresses.has(
                    sender
                );


            const receiverRegistered =
                registeredAddresses.has(
                    receiver
                );


            /**
             * Completely ignore transactions that have
             * no registered wallet participating.
             */
            if (
                !senderRegistered &&
                !receiverRegistered
            ) {

                continue;

            }


            const senderStats =
                senderRegistered
                    ? ensureStats(sender)
                    : null;


            const receiverStats =
                receiverRegistered
                    ? ensureStats(receiver)
                    : null;


            // ---------------------------------------------
            // Transaction counts
            // ---------------------------------------------

            if (senderStats) {

                senderStats
                    .totalTransactions++;

            }


            if (receiverStats) {

                receiverStats
                    .totalTransactions++;

            }


            /**
             * Connections should only contain another
             * registered wallet.
             */
            if (
                senderStats &&
                receiverRegistered
            ) {

                senderStats
                    .connectedWallets
                    .add(receiver);

            }


            if (
                receiverStats &&
                senderRegistered
            ) {

                receiverStats
                    .connectedWallets
                    .add(sender);

            }


            // ---------------------------------------------
            // Risk
            // ---------------------------------------------

            if (
                senderStats &&
                Number.isFinite(
                    Number(
                        transaction.riskScore
                    )
                )
            ) {

                senderStats.totalRiskScore +=
                    Number(
                        transaction.riskScore
                    );


                senderStats.riskSamples++;

            }


            // ---------------------------------------------
            // Oracle Approved
            // ---------------------------------------------

            if (
                transaction.oracleDecision ===
                "APPROVED"
            ) {

                if (senderStats) {

                    senderStats
                        .approvedTransactions++;

                }


                if (receiverStats) {

                    receiverStats
                        .approvedTransactions++;

                }

            }


            // ---------------------------------------------
            // Oracle Rejected
            // ---------------------------------------------

            if (
                transaction.oracleDecision ===
                "REJECTED"
            ) {

                if (senderStats) {

                    senderStats
                        .rejectedTransactions++;

                }

            }


            // ---------------------------------------------
            // Oracle Quarantined
            // ---------------------------------------------

            if (
                transaction.oracleDecision ===
                "QUARANTINED"
            ) {

                if (senderStats) {

                    senderStats
                        .quarantinedTransactions++;

                }

            }


            // ---------------------------------------------
            // Pending Human Review
            // ---------------------------------------------

            if (
                transaction.adminReview?.status ===
                "PENDING"
            ) {

                if (senderStats) {

                    senderStats
                        .pendingReviews++;

                }


                if (receiverStats) {

                    receiverStats
                        .pendingReviews++;

                }

            }


            // ---------------------------------------------
            // Admin Approved
            // ---------------------------------------------

            if (
                transaction.adminReview?.status ===
                "APPROVED"
            ) {

                if (senderStats) {

                    senderStats
                        .adminApproved++;

                }


                if (receiverStats) {

                    receiverStats
                        .adminApproved++;

                }

            }


            // ---------------------------------------------
            // Admin Rejected
            // ---------------------------------------------

            if (
                transaction.adminReview?.status ===
                "REJECTED"
            ) {

                if (senderStats) {

                    senderStats
                        .adminRejected++;

                }


                if (receiverStats) {

                    receiverStats
                        .adminRejected++;

                }

            }

        }


        // =================================================
        // GENERATE NODES
        // =================================================

        const nodes = [];


        /**
         * CRITICAL:
         *
         * Iterate over registeredAddresses only.
         *
         * Transaction addresses can therefore never
         * create graph nodes.
         */
        for (
            const address
            of registeredAddresses
        ) {

            const wallet =
                walletByAddress.get(
                    address
                );


            const user =
                userByWallet.get(
                    address
                );


            const stats =
                walletStats.get(
                    address
                );


            const walletStatus =
                wallet?.status ||
                "ACTIVE";


            const blocked =
                walletStatus ===
                    "BLOCKED" ||
                wallet?.isBlocked ===
                    true;


            // ---------------------------------------------
            // Security State
            // ---------------------------------------------

            let securityState =
                "ACTIVE";


            if (blocked) {

                securityState =
                    "BLOCKED";

            }
            else if (
                stats.pendingReviews > 0
            ) {

                securityState =
                    "PENDING_REVIEW";

            }
            else if (
                stats.adminApproved > 0
            ) {

                securityState =
                    "REVIEW_APPROVED";

            }


            // ---------------------------------------------
            // Average Risk
            // ---------------------------------------------

            const averageRiskScore =
                stats.riskSamples > 0

                    ? Math.round(

                        stats.totalRiskScore /
                        stats.riskSamples

                    )

                    : 0;


            // ---------------------------------------------
            // Node
            // ---------------------------------------------

            nodes.push({

                id:
                    address,

                walletAddress:
                    address,

                label:
                    user?.fullName ||
                    wallet?.nickname ||
                    `${address.slice(
                        0,
                        6
                    )}...${address.slice(
                        -4
                    )}`,

                owner:
                    user
                        ? {

                            id:
                                user._id
                                    ?.toString(),

                            fullName:
                                user.fullName,

                            email:
                                user.email

                        }
                        : null,

                walletStatus,

                securityState,

                blocked,

                averageRiskScore,

                transactionCount:
                    stats.totalTransactions,

                approvedTransactions:
                    stats.approvedTransactions,

                pendingReviews:
                    stats.pendingReviews,

                adminApprovedTransactions:
                    stats.adminApproved,

                adminRejectedTransactions:
                    stats.adminRejected,

                rejectedTransactions:
                    stats.rejectedTransactions,

                quarantinedTransactions:
                    stats.quarantinedTransactions,

                connectionCount:
                    stats.connectedWallets
                        .size

            });

        }


        // =================================================
        // GENERATE EDGES
        // =================================================

        const edgeMap =
            new Map();


        for (
            const transaction
            of transactions
        ) {

            const source =
                transaction.sender
                    ?.toLowerCase();


            const target =
                transaction.receiver
                    ?.toLowerCase();


            if (
                !source ||
                !target
            ) {

                continue;

            }


            /**
             * CRITICAL:
             *
             * An edge can exist ONLY when BOTH wallets
             * exist in the MongoDB Wallet collection.
             */
            if (
                !registeredAddresses.has(
                    source
                ) ||
                !registeredAddresses.has(
                    target
                )
            ) {

                continue;

            }


            const edgeKey =
                `${source}->${target}`;


            if (
                !edgeMap.has(
                    edgeKey
                )
            ) {

                edgeMap.set(
                    edgeKey,
                    {

                        id:
                            edgeKey,

                        source,

                        target,

                        transactionCount:
                            0,

                        totalAmount:
                            0,

                        approvedCount:
                            0,

                        pendingReviewCount:
                            0,

                        adminApprovedCount:
                            0,

                        adminRejectedCount:
                            0,

                        rejectedCount:
                            0,

                        quarantinedCount:
                            0,

                        latestTransactionId:
                            null,

                        latestTransactionAt:
                            null

                    }
                );

            }


            const edge =
                edgeMap.get(
                    edgeKey
                );


            edge.transactionCount++;


            edge.totalAmount +=
                Number(
                    transaction.amount ||
                    0
                );


            // ---------------------------------------------
            // Oracle states
            // ---------------------------------------------

            if (
                transaction.oracleDecision ===
                "APPROVED"
            ) {

                edge.approvedCount++;

            }


            if (
                transaction.oracleDecision ===
                "REJECTED"
            ) {

                edge.rejectedCount++;

            }


            if (
                transaction.oracleDecision ===
                "QUARANTINED"
            ) {

                edge.quarantinedCount++;

            }


            // ---------------------------------------------
            // Admin states
            // ---------------------------------------------

            if (
                transaction.adminReview?.status ===
                "PENDING"
            ) {

                edge.pendingReviewCount++;

            }


            if (
                transaction.adminReview?.status ===
                "APPROVED"
            ) {

                edge.adminApprovedCount++;

            }


            if (
                transaction.adminReview?.status ===
                "REJECTED"
            ) {

                edge.adminRejectedCount++;

            }


            // ---------------------------------------------
            // Latest transaction
            // ---------------------------------------------

            if (
                !edge.latestTransactionId
            ) {

                edge.latestTransactionId =
                    transaction.transactionId;


                edge.latestTransactionAt =
                    transaction.createdAt;

            }

        }


        const edges =
            Array.from(
                edgeMap.values()
            )
                .map(
                    edge => ({

                        ...edge,

                        totalAmount:
                            Number(
                                edge.totalAmount
                                    .toFixed(6)
                            ),

                        securityState:
                            this
                                .getEdgeSecurityState(
                                    edge
                                )

                    })
                );


        // =================================================
        // NETWORK STATISTICS
        // =================================================

        const totalWallets =
            nodes.length;


        const blockedWallets =
            nodes.filter(
                node =>
                    node.securityState ===
                    "BLOCKED"
            ).length;


        const pendingReviewWallets =
            nodes.filter(
                node =>
                    node.securityState ===
                    "PENDING_REVIEW"
            ).length;


        const reviewApprovedWallets =
            nodes.filter(
                node =>
                    node.securityState ===
                    "REVIEW_APPROVED"
            ).length;


        const activeWallets =
            nodes.filter(
                node =>
                    node.securityState ===
                    "ACTIVE"
            ).length;


        const averageNetworkRisk =
            totalWallets > 0

                ? Math.round(

                    nodes.reduce(
                        (
                            total,
                            node
                        ) =>
                            total +
                            node.averageRiskScore,
                        0
                    ) /
                    totalWallets

                )

                : 0;


        /**
         * Count only transactions where BOTH endpoints
         * are registered application wallets.
         */
        const registeredTransactions =
            transactions.filter(
                transaction => {

                    const sender =
                        transaction.sender
                            ?.toLowerCase();


                    const receiver =
                        transaction.receiver
                            ?.toLowerCase();


                    return (
                        registeredAddresses.has(
                            sender
                        ) &&
                        registeredAddresses.has(
                            receiver
                        )
                    );

                }
            );


        return {

            stats: {

                totalWallets,

                activeWallets,

                blockedWallets,

                pendingReviewWallets,

                reviewApprovedWallets,

                totalConnections:
                    edges.length,

                totalTransactions:
                    registeredTransactions
                        .length,

                averageNetworkRisk

            },

            nodes,

            edges

        };

    }


    /**
     * =====================================================
     * Edge Security State
     * =====================================================
     */
    getEdgeSecurityState(
        edge
    ) {

        if (
            edge.quarantinedCount > 0 ||
            edge.rejectedCount > 0
        ) {

            return "HIGH_RISK";

        }


        if (
            edge.pendingReviewCount > 0
        ) {

            return "PENDING_REVIEW";

        }


        if (
            edge.adminRejectedCount > 0
        ) {

            return "ADMIN_REJECTED";

        }


        if (
            edge.adminApprovedCount > 0
        ) {

            return "ADMIN_APPROVED";

        }


        return "NORMAL";

    }

}


export default new AdminNetworkService();