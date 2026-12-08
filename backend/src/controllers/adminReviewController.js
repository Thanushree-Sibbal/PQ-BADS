import adminReviewService
    from "../services/adminReviewService.js";

import {
    successResponse
} from "../utils/response.js";


/**
 * -------------------------------------------------------
 * Pending Review Queue
 * -------------------------------------------------------
 */
export async function getPendingReviews(
    req,
    res,
    next
) {

    try {

        const reviews =
            await adminReviewService
                .getPendingReviews();

        return successResponse(
            res,
            reviews,
            "Pending reviews retrieved successfully."
        );

    }
    catch (error) {

        next(error);

    }

}


/**
 * -------------------------------------------------------
 * Review History
 * -------------------------------------------------------
 */
export async function getReviewHistory(
    req,
    res,
    next
) {

    try {

        const reviews =
            await adminReviewService
                .getReviewHistory();

        return successResponse(
            res,
            reviews,
            "Review history retrieved successfully."
        );

    }
    catch (error) {

        next(error);

    }

}


/**
 * -------------------------------------------------------
 * Review Details
 * -------------------------------------------------------
 */
export async function getReview(
    req,
    res,
    next
) {

    try {

        const transaction =
            await adminReviewService
                .getReviewById(
                    req.params.transactionId
                );

        return successResponse(
            res,
            transaction,
            "Review details retrieved successfully."
        );

    }
    catch (error) {

        next(error);

    }

}


/**
 * -------------------------------------------------------
 * Review Statistics
 * -------------------------------------------------------
 */
export async function getReviewStats(
    req,
    res,
    next
) {

    try {

        const stats =
            await adminReviewService
                .getStats();

        return successResponse(
            res,
            stats,
            "Review statistics retrieved successfully."
        );

    }
    catch (error) {

        next(error);

    }

}


/**
 * -------------------------------------------------------
 * Approve Reviewed Transaction
 * -------------------------------------------------------
 */
export async function approveReview(
    req,
    res,
    next
) {

    try {

        const {
            note
        } = req.body;


        const result =
            await adminReviewService
                .approve(

                    req.params.transactionId,

                    req.user,

                    note

                );


        return successResponse(
            res,
            result,
            "Transaction approved successfully."
        );

    }
    catch (error) {

        next(error);

    }

}


/**
 * -------------------------------------------------------
 * Reject Reviewed Transaction
 * -------------------------------------------------------
 */
export async function rejectReview(
    req,
    res,
    next
) {

    try {

        const {
            note
        } = req.body;


        const result =
            await adminReviewService
                .reject(

                    req.params.transactionId,

                    req.user,

                    note

                );


        return successResponse(
            res,
            result,
            "Transaction rejected successfully."
        );

    }
    catch (error) {

        next(error);

    }

}