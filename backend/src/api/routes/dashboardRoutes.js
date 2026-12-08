import { Router } from "express";

import authenticate from "../../middleware/authMiddleware.js";

import {
    getDashboard,
    getMonthlyAnalytics,
    getRiskDistribution
} from "../../controllers/dashboardController.js";

const router = Router();

/**
 * All dashboard routes require authentication.
 */
router.use(authenticate);

/**
 * Dashboard Summary
 */
router.get(
    "/",
    getDashboard
);

/**
 * Monthly Analytics
 */
router.get(
    "/analytics/monthly",
    getMonthlyAnalytics
);

/**
 * Risk Distribution
 */
router.get(
    "/analytics/risk",
    getRiskDistribution
);

export default router;