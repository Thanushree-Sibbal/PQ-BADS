import { Router } from "express";

import authenticate from "../../middleware/authMiddleware.js";
import validate from "../../middleware/validate.js";

import { walletLimiter } from "../../middleware/rateLimiter.js";

import {

    registerWallet,

    getWallet,

    getWallets,

    searchRecipients,

    deleteWallet

} from "../../controllers/walletController.js";

import {

    registerWalletValidator

} from "../../validators/walletValidator.js";

const router = Router();

/**
 * All wallet routes require authentication.
 */
router.use(authenticate);

/**
 * POST /
 *
 * Body:
 * {
 *    "nickname": "Primary Wallet"
 * }
 *
 * Backend performs:
 * 1. Generate Ethereum Wallet
 * 2. Generate PQC Keys
 * 3. Encrypt Private Keys
 * 4. Register Wallet on Blockchain
 * 5. Save Wallet
 * 6. Update User
 */
router.post(

    "/",

    walletLimiter,

    registerWalletValidator,

    validate,

    registerWallet

);

/**
 * Logged-in user's wallets.
 */
router.get(

    "/",

    getWallets

);

/**
 * Wallet details.
 */
router.get(

    "/recipients",

    walletLimiter,

    searchRecipients

);

router.get(

    "/:address",

    getWallet

);

/**
 * Delete wallet.
 */
router.delete(

    "/:address",

    deleteWallet

);

export default router;