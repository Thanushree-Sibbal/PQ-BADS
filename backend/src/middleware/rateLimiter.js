import rateLimit from "express-rate-limit";

/**
 * ----------------------------------------------------------
 * Global API Rate Limiter
 * ----------------------------------------------------------
 * Protects all API endpoints against repeated failures. Successful
 * dashboard polling does not consume the shared request allowance.
 */
export const apiLimiter = rateLimit({

    windowMs: 15 * 60 * 1000, // 15 minutes

    max: 200,

    standardHeaders: true,

    legacyHeaders: false,

    skipSuccessfulRequests: true,

    message: {

        success: false,

        message:
            "Too many requests. Please try again after 15 minutes."

    }

});


/**
 * ----------------------------------------------------------
 * Authentication Rate Limiter
 * ----------------------------------------------------------
 * Prevent brute-force login attempts.
 */
export const authLimiter = rateLimit({

    windowMs: 15 * 60 * 1000,

    max: 10,

    standardHeaders: true,

    legacyHeaders: false,

    skipSuccessfulRequests: false,

    message: {

        success: false,

        message:
            "Too many authentication attempts. Please try again later."

    }

});


/**
 * ----------------------------------------------------------
 * Transaction Rate Limiter
 * ----------------------------------------------------------
 * Limits transaction creation requests.
 */
export const transactionLimiter = rateLimit({

    windowMs: 60 * 1000, // 1 minute

    max: 50,

    standardHeaders: true,

    legacyHeaders: false,

    message: {

        success: false,

        message:
            "Transaction request limit exceeded. Please wait a moment."

    }

});


/**
 * ----------------------------------------------------------
 * Wallet Registration Rate Limiter
 * ----------------------------------------------------------
 */
export const walletLimiter = rateLimit({

    windowMs: 10 * 60 * 1000,

    max: 20,

    standardHeaders: true,

    legacyHeaders: false,

    message: {

        success: false,

        message:
            "Wallet registration limit exceeded."

    }

});


export default apiLimiter;