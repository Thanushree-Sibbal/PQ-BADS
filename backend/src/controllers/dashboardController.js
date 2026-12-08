import dashboardService from "../services/dashboardService.js";

import {

    successResponse

} from "../utils/response.js";

export async function getDashboard(

    req,

    res,

    next

) {

    try {

        const dashboard =

            await dashboardService.getDashboard();

        return successResponse(

            res,

            dashboard

        );

    }

    catch (error) {

        next(error);

    }

}

export async function getMonthlyAnalytics(

    req,

    res,

    next

) {

    try {

        const analytics =

            await dashboardService.monthlyTransactions();

        return successResponse(

            res,

            analytics

        );

    }

    catch (error) {

        next(error);

    }

}

export async function getRiskDistribution(

    req,

    res,

    next

) {

    try {

        const risks =

            await dashboardService.riskDistribution();

        return successResponse(

            res,

            risks

        );

    }

    catch (error) {

        next(error);

    }

}