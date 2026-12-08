import {
    Router
} from "express";

import authMiddleware
    from "../../middleware/authMiddleware.js";

import adminMiddleware
    from "../../middleware/adminMiddleware.js";
import {
    getWalletNetwork
} from "../../controllers/adminNetworkController.js";
import {
    getRecentNetworkTransactions
} from "../../controllers/adminTransactionController.js";
import {

    getPendingReviews,
    getReviewHistory,
    getReview,
    getReviewStats,
    approveReview,
    rejectReview

} from "../../controllers/adminReviewController.js";


const router = Router();


/**
 * =====================================================
 * ADMIN AUTHORIZATION
 * =====================================================
 *
 * Every route below requires:
 *
 * 1. Valid JWT
 * 2. ADMIN role
 */

router.use(
    authMiddleware
);

router.use(
    adminMiddleware
);


/**
 * -------------------------------------------------------
 * Review Statistics
 *
 * GET /admin/reviews/stats
 * -------------------------------------------------------
 */

router.get(
    "/reviews/stats",
    getReviewStats
);


/**
 * -------------------------------------------------------
 * Pending Review Queue
 *
 * GET /admin/reviews
 * -------------------------------------------------------
 */

router.get(
    "/reviews",
    getPendingReviews
);


/**
 * -------------------------------------------------------
 * Review History
 *
 * GET /admin/reviews/history
 * -------------------------------------------------------
 */

router.get(
    "/reviews/history",
    getReviewHistory
);

router.get(
    "/network",
    getWalletNetwork
);

router.get(
    "/transactions/recent",
    getRecentNetworkTransactions
);

/**
 * -------------------------------------------------------
 * Single Review
 *
 * GET /admin/reviews/:transactionId
 * -------------------------------------------------------
 */

router.get(
    "/reviews/:transactionId",
    getReview
);


/**
 * -------------------------------------------------------
 * Approve
 *
 * POST /admin/reviews/:transactionId/approve
 *
 * Body:
 * {
 *     "note": "Verified legitimate transaction."
 * }
 * -------------------------------------------------------
 */

router.post(
    "/reviews/:transactionId/approve",
    approveReview
);


/**
 * -------------------------------------------------------
 * Reject
 *
 * POST /admin/reviews/:transactionId/reject
 *
 * Body:
 * {
 *     "note": "Transaction could not be verified."
 * }
 * -------------------------------------------------------
 */

router.post(
    "/reviews/:transactionId/reject",
    rejectReview
);


export default router;