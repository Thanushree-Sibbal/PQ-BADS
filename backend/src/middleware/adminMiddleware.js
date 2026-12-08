/**
 * @file adminMiddleware.js
 * @description
 * Role-based authorization middleware for
 * administrator-only application functionality.
 *
 * IMPORTANT:
 * This middleware must be used AFTER authMiddleware.
 */

export default function adminMiddleware(
    req,
    res,
    next
) {

    /**
     * authMiddleware must already have
     * authenticated the request and attached
     * the user to req.user.
     */
    if (!req.user) {

        return res.status(401).json({
            success: false,
            message:
                "Authentication required."
        });

    }


    /**
     * Only ADMIN users may access
     * administrative functionality.
     */
    if (req.user.role !== "ADMIN") {

        return res.status(403).json({
            success: false,
            message:
                "Administrator access required."
        });

    }


    next();

}