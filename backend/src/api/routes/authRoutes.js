import { Router } from "express";

import {

    register,

    login,

    profile

} from "../../controllers/authController.js";

import authenticate from "../../middleware/authMiddleware.js";

import validate from "../../middleware/validate.js";

import {

    registerValidator,

    loginValidator

} from "../../validators/authValidator.js";

const router = Router();

router.post(

    "/register",

    registerValidator,

    validate,

    register

);

router.post(

    "/login",

    loginValidator,

    validate,

    login

);

router.get(

    "/profile",

    authenticate,

    profile

);

export default router;