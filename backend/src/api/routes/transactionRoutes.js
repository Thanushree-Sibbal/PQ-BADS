import { Router } from "express";

import authMiddleware
    from "../../middleware/authMiddleware.js";

import {

    createTransaction,

    getTransactions,

    getTransaction,

    getDashboardStats,

    getRecentTransactions

} from "../../controllers/transactionController.js";

import {

    validateRequest,
    validateTransaction

} from "../../middleware/validateRequest.js";

const router = Router();

router.use(authMiddleware);

router.post(

    "/",

    validateRequest(validateTransaction),

    createTransaction

);

router.get(

    "/",

    getTransactions

);

router.get(

    "/dashboard",

    getDashboardStats

);

router.get(

    "/recent",

    getRecentTransactions

);

router.get(

    "/:id",

    getTransaction

);

export default router;