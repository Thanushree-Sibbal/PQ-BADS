import mongoose from "mongoose";

/**
 * @file Wallet.js
 * @description
 * Stores application-level wallet metadata.
 *
 * The blockchain remains the source of truth for:
 * - Wallet registration
 * - Wallet status
 * - Risk score
 * - Transaction count
 *
 * Sensitive private keys are stored encrypted.
 */

const walletSchema = new mongoose.Schema(
  {
    /**
     * Wallet Owner
     */
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    /**
     * Ethereum Wallet Address
     */
    walletAddress: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^0x[a-fA-F0-9]{40}$/
    },

    /**
     * Friendly Name
     */
    nickname: {
      type: String,
      trim: true,
      maxlength: 100,
      default: ""
    },

    /**
     * Blockchain Network
     */
    network: {
      type: String,
      default: "Ganache"
    },

    /**
     * Blockchain Chain ID
     */
    chainId: {
      type: Number,
      required: true
    },

    /**
     * Primary Wallet
     */
    isPrimary: {
      type: Boolean,
      default: true
    },

    isDemo: {
      type: Boolean,
      default: false,
      index: true
    },

    /**
     * Wallet verified successfully
     */
    isVerified: {
      type: Boolean,
      default: true
    },

    /**
     * Successfully registered on-chain
     */
    registeredOnChain: {
      type: Boolean,
      default: false
    },

    /**
     * Blockchain Registration Transaction
     */
    registrationTxHash: {
      type: String,
      default: null
    },

    /**
     * PQC Public Key
     */
    pqPublicKey: {
      type: String,
      required: true,
      trim: true
    },
    /**
     * PQ Verified
     */
    pqVerified: {
      type: Boolean,
      default: false
    },

    /**
     * Encrypted Ethereum Private Key
     */
    encryptedEthPrivateKey: {
      type: String,
      required: true
    },

    /**
     * Encrypted PQC Private Key
     */
    encryptedPqcPrivateKey: {
      type: String,
      required: true
    },

    /**
     * Encryption Metadata
     */
    encryptionAlgorithm: {
      type: String,
      default: "AES-256-GCM"
    },

    /**
     * Key Version
     */
    keyVersion: {
      type: Number,
      default: 1
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

/**
 * Prevent duplicate wallet registration
 */
walletSchema.index(
  {
    walletAddress: 1
  },
  {
    unique: true
  }
);

/**
 * One wallet per user
 */
walletSchema.index(
  {
    owner: 1
  },
  {
    unique: true
  }
);

export default mongoose.model("Wallet", walletSchema);