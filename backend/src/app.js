import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";

import env from "./config/env.js";

import requestLogger
    from "./middleware/requestLogger.js";

import errorHandler
    from "./middleware/errorHandler.js";

import apiLimiter, {
    authLimiter,
    walletLimiter,
    transactionLimiter
} from "./middleware/rateLimiter.js";

import authenticate
    from "./middleware/authMiddleware.js";

import {
    authRoutes,
    walletRoutes,
    transactionRoutes,
    dashboardRoutes,
    adminRoutes
} from "./api/routes/index.js";


const app = express();


/* =====================================================
   Security Middleware
===================================================== */

app.use(
    helmet({
        crossOriginResourcePolicy: false
    })
);

app.use(
    cors({
        origin: env.cors.origin,
        credentials: true
    })
);


/* =====================================================
   Performance Middleware
===================================================== */

app.use(
    compression()
);


/* =====================================================
   Request Parsing
===================================================== */

app.use(
    express.json({
        limit: "10mb"
    })
);

app.use(
    express.urlencoded({
        extended: true,
        limit: "10mb"
    })
);

app.use(
    cookieParser()
);


/* =====================================================
   Logging
===================================================== */

app.use(
    requestLogger
);


/* =====================================================
   Global Rate Limiting
===================================================== */

app.use(
    apiLimiter
);


/* =====================================================
   Health Check
===================================================== */

app.get(
    "/",
    (req, res) => {

        return res
            .status(200)
            .json({

                success: true,

                service:
                    "Post-Quantum Blockchain Anomaly Detection System",

                version:
                    "1.0.0",

                status:
                    "Running",

                timestamp:
                    new Date().toISOString()

            });

    }
);


/* =====================================================
   API Routes
===================================================== */


/**
 * Authentication
 *
 * /api/v1/auth/*
 */
app.use(
    "/api/v1/auth",
    authLimiter,
    authRoutes
);


/**
 * Wallet Management
 *
 * /api/v1/wallets/*
 */
app.use(
    "/api/v1/wallets",
    authenticate,
    walletLimiter,
    walletRoutes
);


/**
 * Transactions
 *
 * /api/v1/transactions/*
 */
app.use(
    "/api/v1/transactions",
    authenticate,
    transactionLimiter,
    transactionRoutes
);


/**
 * User Dashboard
 *
 * /api/v1/dashboard/*
 */
app.use(
    "/api/v1/dashboard",
    authenticate,
    dashboardRoutes
);


/**
 * =====================================================
 * Administrator API
 * =====================================================
 *
 * IMPORTANT:
 *
 * Authentication and ADMIN authorization are already
 * enforced inside adminRoutes.js:
 *
 * router.use(authMiddleware);
 * router.use(adminMiddleware);
 *
 * Therefore we do not need to add authenticate here
 * again.
 *
 * Final endpoints:
 *
 * GET  /api/v1/admin/reviews
 * GET  /api/v1/admin/reviews/history
 * GET  /api/v1/admin/reviews/stats
 * GET  /api/v1/admin/reviews/:transactionId
 * POST /api/v1/admin/reviews/:transactionId/approve
 * POST /api/v1/admin/reviews/:transactionId/reject
 */

app.use(
    "/api/v1/admin",
    adminRoutes
);


/* =====================================================
   404 Handler
===================================================== */

app.use(
    (req, res) => {

        return res
            .status(404)
            .json({

                success: false,

                message:
                    "Endpoint not found."

            });

    }
);


/* =====================================================
   Global Error Handler
===================================================== */

app.use(
    errorHandler
);


export default app;