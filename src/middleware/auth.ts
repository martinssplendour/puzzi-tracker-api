import { NextFunction, Request, Response } from "express";
import { config } from "../config/index.js";
import { AppError } from "../common/errors.js";

export async function requireSupabaseAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    next(new AppError(401, "auth_required", "Missing bearer token"));
    return;
  }

  if (!config.supabaseUrl || !config.supabaseAnonKey) {
    next(new AppError(500, "auth_config_error", "Supabase auth is not configured"));
    return;
  }

  const token = header.slice("Bearer ".length).trim();

  try {
    const response = await fetch(`${config.supabaseUrl}/auth/v1/user`, {
      headers: {
        apikey: config.supabaseAnonKey,
        Authorization: `Bearer ${token}`
      }
    });

    if (!response.ok) {
      next(new AppError(401, "invalid_token", "Invalid or expired token"));
      return;
    }

    const user = (await response.json()) as { id?: string; email?: string };
    if (!user.id) {
      next(new AppError(401, "invalid_token", "Invalid token payload"));
      return;
    }

    req.auth = {
      userId: user.id,
      email: user.email ?? "",
      accessToken: token
    };

    next();
  } catch {
    next(new AppError(500, "auth_verification_failed", "Failed to verify auth token"));
  }
}
