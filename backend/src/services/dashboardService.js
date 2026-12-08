import User from "../models/User.js";
import Wallet from "../models/Wallet.js";
import TransactionLog from "../models/TransactionLog.js";

class DashboardService {

    /**
     * Dashboard Summary
     */
    async getDashboard() {

        const [

            users,

            wallets,

            transactions,

            approved,

            
            quarantined,

            rejected,

            averageRisk,

            recentTransactions

        ] = await Promise.all([

            User.countDocuments(),

            Wallet.countDocuments(),

            TransactionLog.countDocuments(),

            TransactionLog.countDocuments({
                oracleDecision: "APPROVED"
            }),

        
            TransactionLog.countDocuments({
                oracleDecision: "QUARANTINED"
            }),

            TransactionLog.countDocuments({
                oracleDecision: "REJECTED"
            }),

            TransactionLog.aggregate([
                {
                    $group: {
                        _id: null,
                        average: {
                            $avg: "$riskScore"
                        }
                    }
                }
            ]),

            TransactionLog.find()

                .sort({
                    createdAt: -1
                })

                .limit(10)

        ]);

        return {

            summary: {

                totalUsers: users,

                totalWallets: wallets,

                totalTransactions: transactions,

                averageRiskScore:

                    averageRisk.length
                        ? Number(
                            averageRisk[0]
                                .average
                                .toFixed(2)
                        )
                        : 0

            },

            decisions: {

                approved,

                quarantined,

                rejected

            },

            recentTransactions

        };

    }

    /**
     * Monthly Analytics
     */
    async monthlyTransactions() {

        return TransactionLog.aggregate([

            {

                $group: {

                    _id: {

                        year: {

                            $year:
                                "$createdAt"

                        },

                        month: {

                            $month:
                                "$createdAt"

                        }

                    },

                    total: {

                        $sum: 1

                    }

                }

            },

            {

                $sort: {

                    "_id.year": 1,

                    "_id.month": 1

                }

            }

        ]);

    }

    /**
     * Risk Distribution
     */
    async riskDistribution() {

        return TransactionLog.aggregate([

            {

                $bucket: {

                    groupBy:
                        "$riskScore",

                    boundaries: [

                        0,

                        20,

                        40,

                        60,

                        80,

                        100

                    ],

                    default: "100+",

                    output: {

                        count: {

                            $sum: 1

                        }

                    }

                }

            }

        ]);

    }

}

export default new DashboardService();