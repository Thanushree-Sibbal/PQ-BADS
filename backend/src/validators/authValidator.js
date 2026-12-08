import { body } from "express-validator";

export const registerValidator = [

    body("fullName")
        .trim()
        .isLength({
            min: 3,
            max: 100
        })
        .withMessage("Full name must be between 3 and 100 characters."),

    body("email")
        .isEmail()
        .normalizeEmail()
        .withMessage("Invalid email address."),

    body("password")
        .isLength({
            min: 8
        })
        .withMessage("Password must contain at least 8 characters.")

];

export const loginValidator = [

    body("email")
        .isEmail()
        .normalizeEmail()
        .withMessage("Invalid email address."),

    body("password")
        .notEmpty()
        .withMessage("Password is required.")

];