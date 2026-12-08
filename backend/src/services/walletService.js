import { ethers } from "ethers";

import Wallet from "../models/Wallet.js";
import User from "../models/User.js";

import blockchainService from "../blockchain/blockchainService.js";
import pqcService from "../pqc/pqcService.js";

import auditService from "./auditService.js";

import env from "../config/env.js";

import { encrypt } from "../utils/encryption.js";

class WalletService {

    /**
     * Register Wallet
     *
     * Flow:
     * JWT User
     *      ↓
     * Generate Ethereum Wallet
     *      ↓
     * Generate PQC Keys
     *      ↓
     * Encrypt Private Keys
     *      ↓
     * Register on Blockchain
     *      ↓
     * Save Mongo Wallet
     *      ↓
     * Update User
     *      ↓
     * Audit
     */
    async register(data, currentUser) {

        const {

            nickname = ""

        } = data;

        //---------------------------------------------------
        // One wallet per user
        //---------------------------------------------------

        const existingWallet =
            await Wallet.findOne({

                owner: currentUser._id

            });

        if (existingWallet) {

            throw new Error(
                "User already has a registered wallet."
            );

        }

        //---------------------------------------------------
        // Generate Ethereum Wallet
        //---------------------------------------------------

        const ethereumWallet =
            ethers.Wallet.createRandom();
        console.log("Generated Wallet:", ethereumWallet.address);
        const walletAddress =
            ethereumWallet.address.toLowerCase();

        //---------------------------------------------------
        // Safety Check
        //---------------------------------------------------

        const duplicateWallet =
            await Wallet.findOne({

                walletAddress

            });

        if (duplicateWallet) {

            throw new Error(
                "Generated wallet already exists."
            );

        }

        //---------------------------------------------------
        // Generate Post Quantum Keys
        //---------------------------------------------------

        const pqKeys =
            await pqcService.generateKeys();

        const pqPublicKey =
            pqKeys.publicKey ??
            pqKeys.public_key;

        const pqPrivateKey =
            pqKeys.privateKey ??
            pqKeys.private_key;

        if (!pqPublicKey || !pqPrivateKey) {

            throw new Error(
                "Failed to generate PQC key pair."
            );

        }
        //---------------------------------------------------
        // Registration Payload
        //---------------------------------------------------

        const registrationPayload = JSON.stringify({

            walletAddress,

            owner: currentUser._id.toString(),

            timestamp: Date.now()

        });
        //---------------------------------------------------
        // Sign Registration Payload
        //---------------------------------------------------

        const signedPayload =
            await pqcService.signPayload(

                registrationPayload,

                pqPrivateKey

            );

        const signature =
            signedPayload.signature;

        if (!signature) {

            throw new Error(
                "Failed to sign registration payload."
            );

        }
        //---------------------------------------------------
        // Verify Registration Signature
        //---------------------------------------------------

        const verification =
            await pqcService.verifySignature({

                payload: registrationPayload,

                signature,

                public_key: pqPublicKey

            });

        if (verification.status !== "VALID") {

            throw new Error(
                "Post Quantum signature verification failed."
            );

        }

        console.log("✓ PQ Registration Signature Verified");

        //---------------------------------------------------
        // Encrypt Keys
        //---------------------------------------------------

        const encryptedEthPrivateKey =
            encrypt(
                ethereumWallet.privateKey
            );

        const encryptedPqcPrivateKey =
            encrypt(
                pqPrivateKey
            );

        //---------------------------------------------------
        // Register Wallet on Blockchain
        //---------------------------------------------------

        const blockchainRegistration =
            await blockchainService.registerWallet(
                walletAddress
            );

        const funding =
            await blockchainService.fundWallet(
                walletAddress
            );
        //---------------------------------------------------
        // Save Wallet
        //---------------------------------------------------

        const wallet =
            await Wallet.create({

                owner:
                    currentUser._id,

                walletAddress,

                nickname,

                network:
                    "Ganache",

                chainId:
                    env.blockchain.chainId,

                pqPublicKey,

                encryptedEthPrivateKey,

                encryptedPqcPrivateKey,

                registeredOnChain:
                    true,

                registrationTxHash:
                    blockchainRegistration.transactionHash,

                pqVerified: true,

                isVerified:
                    true,

                isPrimary:
                    true

            });

        //---------------------------------------------------
        // Update User
        //---------------------------------------------------

        await User.findByIdAndUpdate(

            currentUser._id,

            {

                walletAddress

            }

        );

        //---------------------------------------------------
        // Audit Log
        //---------------------------------------------------

        await auditService.log({

            user:
                currentUser._id,

            walletAddress,

            action:
                "REGISTER_WALLET",

            resource:
                "WALLET",

            status:
                "SUCCESS",

            description:
                "Ethereum wallet generated and registered successfully."

        });

        //---------------------------------------------------
        // Response
        //---------------------------------------------------

        return {

            _id:
                wallet._id,

            owner:
                wallet.owner,

            walletAddress:
                wallet.walletAddress,

            nickname:
                wallet.nickname,

            network:
                wallet.network,

            chainId:
                wallet.chainId,

            pqPublicKey:
                wallet.pqPublicKey,

            registeredOnChain:
                wallet.registeredOnChain,

            registrationTxHash:
                wallet.registrationTxHash,

            isPrimary:
                wallet.isPrimary,

            pqVerified:
                wallet.pqVerified,

            isVerified:
                wallet.isVerified,

            createdAt:
                wallet.createdAt

        };

    }

    /**
     * Get Wallet by Address
     */
    async getByAddress(address) {

        const wallet =
            await Wallet.findOne({

                walletAddress:
                    address.toLowerCase()

            })

                .populate(
                    "owner",
                    "fullName email role"
                );

        if (!wallet) {

            throw new Error(
                "Wallet not found."
            );

        }

        const blockchain =
            await blockchainService.getWallet(

                wallet.walletAddress

            );

        return {

            ...wallet.toObject(),

            blockchain

        };

    }
    /**
 * Get All Wallets of Logged-in User
 */
    async getWallets(userId) {

        const wallets =
            await Wallet.find({

                owner:
                    userId

            })

                .sort({

                    createdAt: -1

                });

        const result = [];

        for (const wallet of wallets) {

            let blockchain = null;

            try {

                blockchain =
                    await blockchainService.getWallet(

                        wallet.walletAddress

                    );

            }

            catch (error) {

                blockchain = {

                    isRegistered: false,

                    status: "UNKNOWN",

                    riskScore: 0,

                    transactionCount: 0

                };

            }

            result.push({

                ...wallet.toObject(),

                blockchain

            });

        }

        return result;

    }

    async searchRecipients(search, currentUserId) {

        const query =
            String(search || "")
                .trim()
                .slice(0, 80);

        if (query.length < 2) {
            return [];
        }

        const escapedQuery =
            query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        const matchingUsers =
            await User.find({
                _id: {
                    $ne: currentUserId
                },
                fullName: {
                    $regex: `(?:^|\\s)${escapedQuery}`,
                    $options: "i"
                },
                walletAddress: {
                    $type: "string"
                },
                isActive: true
            })
                .select("_id fullName")
                .sort({ fullName: 1 })
                .limit(20)
                .lean();

        if (matchingUsers.length === 0) {
            return [];
        }

        const userIds =
            matchingUsers.map((user) => user._id);

        const wallets =
            await Wallet.find({
                owner: {
                    $in: userIds
                },
                registeredOnChain: true,
                isVerified: true,
                pqVerified: true
            })
                .select("owner walletAddress nickname")
                .lean();

        const walletByOwner =
            new Map(
                wallets.map((wallet) => [
                    wallet.owner.toString(),
                    wallet
                ])
            );

        return matchingUsers
            .flatMap((user) => {
                const wallet =
                    walletByOwner.get(user._id.toString());

                if (!wallet) {
                    return [];
                }

                return [{
                    fullName: user.fullName,
                    walletAddress: wallet.walletAddress,
                    nickname: wallet.nickname
                }];
            })
            .slice(0, 8);

    }

    /**
     * Delete Wallet
     */
    async deleteWallet(address, user) {

        const wallet =
            await Wallet.findOne({

                walletAddress:
                    address.toLowerCase(),

                owner:
                    user._id

            });

        if (!wallet) {

            throw new Error(
                "Wallet not found."
            );

        }

        await wallet.deleteOne();

        await User.findByIdAndUpdate(

            user._id,

            {

                $unset: {

                    walletAddress: 1

                }

            }

        );

        await auditService.log({

            user:
                user._id,

            walletAddress:
                address.toLowerCase(),

            action:
                "DELETE_WALLET",

            resource:
                "WALLET",

            status:
                "SUCCESS",

            description:
                "Wallet deleted successfully."

        });

        return {

            success: true

        };

    }

}

const walletService =
    new WalletService();

export default walletService;