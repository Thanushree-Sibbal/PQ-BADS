import jwt from "jsonwebtoken";

import User from "../models/User.js";

import auditService from "./auditService.js";
import walletService from "./walletService.js";

import env from "../config/env.js";

function throwAuthError(message, statusCode) {
    const error = new Error(message);
    error.statusCode = statusCode;
    throw error;
}

class AuthService {

    /**
     * =====================================================
     * REGISTER USER
     * =====================================================
     *
     * Flow:
     *
     * User
     *   ↓
     * Create account
     *   ↓
     * Generate Ethereum wallet
     *   ↓
     * Generate PQC keys
     *   ↓
     * Verify PQC registration signature
     *   ↓
     * Register wallet on blockchain
     *   ↓
     * Fund wallet with demo ETH
     *   ↓
     * Store wallet
     *   ↓
     * Return authenticated user
     */
    async register(userData) {

        const {
            fullName,
            email,
            password
        } = userData;


        const normalizedEmail =
            email
                .trim()
                .toLowerCase();


        // -------------------------------------------------
        // CHECK EXISTING USER
        // -------------------------------------------------

        const existingUser =
            await User.findOne({

                email:
                    normalizedEmail

            });


        if (existingUser) {

            throwAuthError(
                "Email already exists.",
                409
            );

        }


        let user = null;


        try {

            // -------------------------------------------------
            // CREATE USER
            // -------------------------------------------------

            user =
                await User.create({

                    fullName:
                        fullName.trim(),

                    email:
                        normalizedEmail,

                    password

                });


            // -------------------------------------------------
            // CREATE WALLET AUTOMATICALLY
            // -------------------------------------------------

            const wallet =
                await walletService.register(

                    {
                        nickname:
                            "Primary Wallet"
                    },

                    user

                );


            // -------------------------------------------------
            // RELOAD USER
            // -------------------------------------------------

            const updatedUser =
                await User.findById(
                    user._id
                );


            if (!updatedUser) {

                throw new Error(
                    "Unable to reload registered user."
                );

            }


            // -------------------------------------------------
            // AUDIT
            // -------------------------------------------------

            await auditService.log({

                user:
                    updatedUser._id,

                walletAddress:
                    updatedUser.walletAddress,

                action:
                    "REGISTER",

                resource:
                    "USER",

                status:
                    "SUCCESS",

                description:
                    "User account and secure wallet created successfully."

            });


            // -------------------------------------------------
            // RESPONSE
            // -------------------------------------------------

            return {

                token:
                    this.generateToken(
                        updatedUser
                    ),

                user:
                    this.serialize(
                        updatedUser
                    ),

                wallet

            };

        }

        catch (error) {

            /*
             * If user creation succeeds but wallet creation
             * fails, remove the incomplete user.
             *
             * This avoids accounts with no usable wallet.
             */

            if (
                user &&
                !user.walletAddress
            ) {

                try {

                    await User.findByIdAndDelete(
                        user._id
                    );

                }

                catch (cleanupError) {

                    console.error(
                        "Registration cleanup failed:",
                        cleanupError
                    );

                }

            }


            throw error;

        }

    }


    /**
     * =====================================================
     * LOGIN
     * =====================================================
     */
    async login(email, password) {

        const normalizedEmail =
            email
                .trim()
                .toLowerCase();


        const user =
            await User.findOne({

                email:
                    normalizedEmail

            })
                .select("+password");


        if (!user) {

            throwAuthError(
                "Invalid credentials.",
                401
            );

        }


        if (!user.isActive) {

            throwAuthError(
                "Account has been disabled.",
                403
            );

        }


        const valid =
            await user.comparePassword(
                password
            );


        if (!valid) {

            throwAuthError(
                "Invalid credentials.",
                401
            );

        }


        // -------------------------------------------------
        // ENSURE USER HAS WALLET
        // -------------------------------------------------

        /*
         * This also supports old users created before
         * automatic wallet generation was introduced.
         */

        if (
            user.role === "USER" &&
            !user.walletAddress
        ) {

            await walletService.register(

                {
                    nickname:
                        "Primary Wallet"
                },

                user

            );


            const refreshedUser =
                await User.findById(
                    user._id
                )
                    .select("+password");


            if (!refreshedUser) {

                throw new Error(
                    "Unable to reload user wallet."
                );

            }


            user.walletAddress =
                refreshedUser.walletAddress;

        }


        // -------------------------------------------------
        // LOGIN TIME
        // -------------------------------------------------

        user.lastLogin =
            new Date();


        await user.save();


        // -------------------------------------------------
        // AUDIT
        // -------------------------------------------------

        await auditService.log({

            user:
                user._id,

            walletAddress:
                user.walletAddress || null,

            action:
                "LOGIN",

            resource:
                "USER",

            status:
                "SUCCESS",

            description:
                "User logged in."

        });


        // -------------------------------------------------
        // RESPONSE
        // -------------------------------------------------

        return {

            token:
                this.generateToken(
                    user
                ),

            user:
                this.serialize(
                    user
                )

        };

    }


    /**
     * =====================================================
     * CURRENT USER
     * =====================================================
     */
    async profile(userId) {

        const user =
            await User.findById(
                userId
            );


        if (!user) {

            throw new Error(
                "User not found."
            );

        }


        return this.serialize(
            user
        );

    }


    /**
     * =====================================================
     * JWT
     * =====================================================
     */
    generateToken(user) {

        return jwt.sign(

            {

                id:
                    user._id,

                role:
                    user.role

            },

            env.jwt.secret,

            {

                expiresIn:
                    env.jwt.expiresIn

            }

        );

    }


    /**
     * =====================================================
     * SERIALIZE
     * =====================================================
     */
    serialize(user) {

        return {

            id:
                user._id,

            fullName:
                user.fullName,

            email:
                user.email,

            walletAddress:
                user.walletAddress || null,

            role:
                user.role,

            lastLogin:
                user.lastLogin,

            createdAt:
                user.createdAt

        };

    }

}


export default new AuthService();