import mongoose from "mongoose";
import SecurityError from "../utils/SecurityError.js";

export default function errorHandler(
    err,
    req,
    res,
    next
) {

    console.error("========== ERROR ==========");
    console.error(err);

    //-------------------------------------------------
    // Security Error
    //-------------------------------------------------

    if (err instanceof SecurityError) {

        return res.status(403).json({

            success: false,

            stage: err.stage,

            code: err.code,

            message: err.message,

            details: err.details

        });

    }

    //-------------------------------------------------
    // Duplicate Key
    //-------------------------------------------------

    if (err.code === 11000) {

        return res.status(409).json({

            success: false,

            message: "Duplicate record.",

            field: Object.keys(err.keyPattern)[0]

        });

    }

    //-------------------------------------------------
    // Invalid Mongo ID
    //-------------------------------------------------

    if (err instanceof mongoose.Error.CastError) {

        return res.status(400).json({

            success: false,

            message: "Invalid resource id."

        });

    }

    //-------------------------------------------------
    // Validation Error
    //-------------------------------------------------

    if (err instanceof mongoose.Error.ValidationError) {

        return res.status(400).json({

            success: false,

            message: "Validation failed.",

            errors: Object.values(err.errors).map(
                e => e.message
            )

        });

    }

    //-------------------------------------------------
    // Custom Error
    //-------------------------------------------------

    if (err.statusCode) {

        return res.status(err.statusCode).json({

            success: false,

            message: err.message

        });

    }

    //-------------------------------------------------
    // Unknown Error
    //-------------------------------------------------

    return res.status(500).json({

        success: false,

        message: "Internal Server Error.",

        error:
            process.env.NODE_ENV === "development"
                ? err.message
                : undefined

    });

}