import { Request, Response } from "express";
import { authService } from "./service.js";
import { AppError } from "../../common/errors.js";

export const authController = {
  async signup(req: Request, res: Response) {
    const { name, email, password } = req.body as { name: string; email: string; password: string };

    try {
      const result = await authService.signup(name, email, password);
      res.status(201).json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to sign up";
      throw new AppError(409, "signup_failed", message);
    }
  },

  async login(req: Request, res: Response) {
    const { email, password } = req.body as { email: string; password: string };

    try {
      const result = await authService.login(email, password);
      res.status(200).json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to log in";
      throw new AppError(401, "login_failed", message);
    }
  }
};
