import { Router } from "express";
import { authController } from "./controller.js";
import { asyncHandler, validateBody } from "../../common/validation.js";
import { loginBodySchema, signupBodySchema } from "./schemas.js";

const authRouter = Router();

authRouter.post("/signup", validateBody(signupBodySchema), asyncHandler(authController.signup));
authRouter.post("/login", validateBody(loginBodySchema), asyncHandler(authController.login));

export default authRouter;
