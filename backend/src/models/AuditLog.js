import mongoose from "mongoose";

/**
 * @file AuditLog.js
 * @description Immutable application audit log.
 * Stores backend activity only. Blockchain events remain on-chain.
 */

const auditLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true
    },

    walletAddress: {
      type: String,
      default: null,
      lowercase: true,
      trim: true,
      match: /^0x[a-fA-F0-9]{40}$/
    },

    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },

    resource: {
      type: String,
      required: true,
      trim: true
    },

    status: {
      type: String,
      enum: [
        "SUCCESS",
        "FAILED",
        "WARNING",
        "INFO"
      ],
      required: true
    },

    description: {
      type: String,
      required: true,
      maxlength: 2000
    },

    ipAddress: {
      type: String,
      default: null
    },

    userAgent: {
      type: String,
      default: null
    },

    requestId: {
      type: String,
      default: null,
      index: true
    },

    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

auditLogSchema.index({
  createdAt: -1
});

export default mongoose.model(
  "AuditLog",
  auditLogSchema
);