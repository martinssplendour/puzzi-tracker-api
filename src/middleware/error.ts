import { NextFunction, Request, Response } from "express";
import { AppError, normalizeError } from "../common/errors.js";

export function notFoundHandler(_req: Request, _res: Response, next: NextFunction) {
  next(new AppError(404, "not_found", "Route not found"));
}

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  const normalized = normalizeError(error);
  res.status(normalized.status).json({
    error: {
      code: normalized.code,
      message: normalized.message,
      details: normalized.details ?? null
    }
  });
}
