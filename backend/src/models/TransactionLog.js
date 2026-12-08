import mongoose from "mongoose";

/**
 * @file TransactionLog.js
 * @description
 * Stores every transaction together with:
 *
 * - AI Oracle assessment
 * - Post-Quantum verification
 * - Blockchain execution metadata
 * - Human administrator review
 */

const transactionLogSchema =
    new mongoose.Schema(
        {

            // =================================================
            // TRANSACTION
            // =================================================

            transactionId: {
                type: String,
                required: true,
                unique: true,
                index: true,
                trim: true
            },

            blockchainTxHash: {
                type: String,
                default: null
            },

            sender: {
                type: String,
                required: true,
                lowercase: true,
                trim: true,
                match: /^0x[a-fA-F0-9]{40}$/
            },

            receiver: {
                type: String,
                required: true,
                lowercase: true,
                trim: true,
                match: /^0x[a-fA-F0-9]{40}$/
            },

            amount: {
                type: Number,
                required: true,
                min: 0
            },

            isDemo: {
                type: Boolean,
                default: false,
                index: true
            },


            // =================================================
            // POST-QUANTUM VERIFICATION
            // =================================================

            pqStatus: {
                type: String,
                enum: [
                    "PENDING",
                    "VALID",
                    "INVALID"
                ],
                default: "PENDING"
            },


            // =================================================
            // AI ORACLE
            // =================================================

            oracleDecision: {
                type: String,
                enum: [
                    "PENDING",
                    "APPROVED",
                    "REVIEW",
                    "REJECTED",
                    "QUARANTINED"
                ],
                default: "PENDING"
            },

            prediction: {
                type: String,
                enum: [
                    "NORMAL",
                    "ANOMALY"
                ],
                default: "NORMAL"
            },

            severity: {
                type: String,
                enum: [
                    "LOW",
                    "MEDIUM",
                    "HIGH",
                    "CRITICAL"
                ],
                default: "LOW"
            },

            riskScore: {
                type: Number,
                default: 0,
                min: 0,
                max: 1000
            },

            confidence: {
                type: Number,
                default: 0,
                min: 0,
                max: 100
            },

            anomalyProbability: {
                type: Number,
                default: 0,
                min: 0,
                max: 1
            },

            securityStatus: {
                type: String,
                enum: ["NORMAL", "SUSPICIOUS", "MALICIOUS"],
                default: "NORMAL"
            },

            attackType: {
                type: String,
                default: "normal",
                trim: true,
                maxlength: 64
            },

            modelClassProbabilities: {
                type: mongoose.Schema.Types.Mixed,
                default: {}
            },

            securitySignals: {
                type: mongoose.Schema.Types.Mixed,
                default: {}
            },

            inferenceLatencyMs: {
                type: Number,
                default: 0,
                min: 0
            },

            topRiskFactors: {
                type: [String],
                default: []
            },


            // =================================================
            // PROCESSING STATE
            // =================================================

            processingStatus: {
                type: String,
                enum: [
                    "CREATED",
                    "PROCESSING",

                    // Waiting for human administrator
                    "UNDER_REVIEW",

                    // Administrator approved the transaction.
                    // Blockchain execution can proceed.
                    "ADMIN_APPROVED",

                    // Administrator rejected it.
                    "ADMIN_REJECTED",

                    "COMPLETED",
                    "FAILED"
                ],
                default: "CREATED"
            },


            // =================================================
            // ADMIN REVIEW
            // =================================================

            adminReview: {

                status: {
                    type: String,
                    enum: [
                        "NOT_REQUIRED",
                        "PENDING",
                        "APPROVED",
                        "REJECTED"
                    ],
                    default: "NOT_REQUIRED"
                },

                reviewedBy: {
                    type:
                        mongoose.Schema.Types.ObjectId,
                    ref: "User",
                    default: null
                },

                reviewedAt: {
                    type: Date,
                    default: null
                },

                note: {
                    type: String,
                    trim: true,
                    maxlength: 1000,
                    default: null
                }

            },


            // =================================================
            // USER
            // =================================================

            initiatedBy: {
                type:
                    mongoose.Schema.Types.ObjectId,
                ref: "User",
                required: true,
                index: true
            },


            // =================================================
            // PERFORMANCE / ERROR
            // =================================================

            responseTimeMs: {
                type: Number,
                default: 0
            },

            errorMessage: {
                type: String,
                default: null
            }

        },
        {
            timestamps: true,
            versionKey: false
        }
    );


// =================================================
// INDEXES
// =================================================

transactionLogSchema.index({
    sender: 1,
    receiver: 1
});

transactionLogSchema.index({
    oracleDecision: 1
});

transactionLogSchema.index({
    severity: 1
});

transactionLogSchema.index({
    riskScore: -1
});

transactionLogSchema.index({
    createdAt: -1
});


/**
 * Important for the Admin Review Queue.
 */
transactionLogSchema.index({
    "adminReview.status": 1,
    createdAt: -1
});


/**
 * Useful for retrieving a user's transaction
 * history efficiently.
 */
transactionLogSchema.index({
    initiatedBy: 1,
    createdAt: -1
});


export default mongoose.model(
    "TransactionLog",
    transactionLogSchema
);