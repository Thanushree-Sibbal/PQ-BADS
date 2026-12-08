import adminNetworkService
    from "../services/adminNetworkService.js";

import {
    successResponse
} from "../utils/response.js";


/**
 * =========================================================
 * Get Wallet Security Network
 * =========================================================
 *
 * ADMIN ONLY
 *
 * Returns:
 * - network statistics
 * - wallet nodes
 * - transaction relationship edges
 */
export async function getWalletNetwork(
    req,
    res,
    next
) {

    try {

        const network =
            await adminNetworkService
                .getNetwork();


        return successResponse(

            res,

            network,

            "Wallet security network retrieved successfully."

        );

    }
    catch (error) {

        next(error);

    }

}