import { body } from "express-validator";

/**
 * Wallet Registration Validator
 *
 * The frontend should NOT send:
 * - walletAddress
 * - privateKey
 * - publicKey
 *
 * The backend generates:
 * - Ethereum Wallet
 * - PQC Key Pair
 */

export const registerWalletValidator = [

    body("nickname")

        .optional()

        .trim()

        .isString()

        .isLength({

            min: 1,

            max: 100

        })

        .withMessage(

            "Nickname must be between 1 and 100 characters."

        )

];