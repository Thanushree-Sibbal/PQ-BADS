import transactionService from "../services/transactionService.js";
import { successResponse } from "../utils/response.js";

export async function getRecentNetworkTransactions(req, res, next) {

    try {

        const transactions =
            await transactionService.getRecentNetworkTransactions(
                Number(req.query.limit) || 30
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
