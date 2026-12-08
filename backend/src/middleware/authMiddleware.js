import jwt from "jsonwebtoken";

import User from "../models/User.js";

import env from "../config/env.js";

export default async function authenticate(
    req,
    res,
    next
) {
    try {

        const header = req.headers.authorization;

        if (!header || !header.startsWith("Bearer ")) {

            return res.status(401).json({
                success: false,
                message: "Authorization token missing."
            });

        }

        const token = header.split(" ")[1];

        const decoded = jwt.verify(
            token,
            env.jwt.secret
        );

        const user = await User.findById(decoded.id)
            .select("-password");

        if (!user) {

            return res.status(401).json({
                success: false,
                message: "Invalid user."
            });

        }

        req.user = user;

        next();

    }

    catch (error) {

        return res.status(401).json({

            success: false,

            message: "Invalid or expired token."

        });

    }
}