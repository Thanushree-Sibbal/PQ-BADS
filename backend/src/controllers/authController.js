import authService from "../services/authService.js";

import {

    successResponse

} from "../utils/response.js";

export async function register(
    req,
    res,
    next
) {

    try {

        const result =
            await authService.register(req.body);

        return successResponse(

            res,

            result,

            "Registration successful.",

            201

        );

    }

    catch (error) {

        next(error);

    }

}

export async function login(
    req,
    res,
    next
) {

    try {

        const {

            email,

            password

        } = req.body;

        const result =
            await authService.login(

                email,

                password

            );

        return successResponse(

            res,

            result,

            "Login successful."

        );

    }

    catch (error) {

        next(error);

    }

}

export async function profile(
    req,
    res,
    next
) {

    try {

        const user =
            await authService.profile(

                req.user._id

            );

        return successResponse(

            res,

            user

        );

    }

    catch (error) {

        next(error);

    }

}