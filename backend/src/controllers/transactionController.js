import transactionService from "../services/transactionService.js";
import { successResponse } from "../utils/response.js";

/**
 * -------------------------------------------------------
 * Create Transaction
 * -------------------------------------------------------
 */

export async function createTransaction(
    req,
    res,
    next
) {

    try {

        const transaction =
            await transactionService.create(

                req.body,

                req.user

            );

        return successResponse(

            res,

            transaction,

            "Transaction processed successfully."

        );

    } catch (error) {

        next(error);

    }

}

/**
 * -------------------------------------------------------
 * User Transactions
 * -------------------------------------------------------
 */

export async function getTransactions(
    req,
    res,
    next
) {

    try {

        const transactions =
            await transactionService.getUserTransactions(

                req.user

            );

        return successResponse(

            res,

            transactions

        );

    } catch (error) {

        next(error);

    }

}

/**
 * -------------------------------------------------------
 * Single Transaction
 * -------------------------------------------------------
 */

export async function getTransaction(
    req,
    res,
    next
) {

    try {

        const transaction =
            await transactionService.getTransactionById(

                req.params.id

            );

        return successResponse(

            res,

            transaction

        );

    } catch (error) {

        next(error);

    }

}

/**
 * -------------------------------------------------------
 * Dashboard
 * -------------------------------------------------------
 */

export async function getDashboardStats(
    req,
    res,
    next
) {

    try {

        const stats =
            await transactionService.getDashboardStats(

                req.user

            );

        return successResponse(

            res,

            stats

        );

    } catch (error) {

        next(error);

    }

}

/**
 * -------------------------------------------------------
 * Recent Transactions
 * -------------------------------------------------------
 */

export async function getRecentTransactions(
    req,
    res,
    next
) {

    try {

        const transactions =
            await transactionService.getRecentTransactions(

                req.user,

                Number(req.query.limit) || 10

            );

        res.set(
            "Cache-Control",
            "no-store"
        );

        return successResponse(

            res,

            transactions

        );

    } catch (error) {

        next(error);

    }

}
