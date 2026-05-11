import express from "express";
import path from "node:path";
import cycleRouter from "./modules/cycle/routes.js";
import companionRouter from "./modules/companion/routes.js";
import authRouter from "./modules/auth/routes.js";
import { requestLogger } from "./middleware/index.js";
import { requireSupabaseAuth } from "./middleware/auth.js";
import { config } from "./config/index.js";
import { errorHandler, notFoundHandler } from "./middleware/error.js";

export function createApp() {
  const app = express();
  const publicDir = path.resolve(process.cwd(), "src", "public");

  app.use(express.json({ limit: "1mb" }));
  app.use(requestLogger);
  app.use(express.static(publicDir));

  app.get("/", (_req, res) => {
    res.sendFile(path.join(publicDir, "index.html"));
  });

  app.get("/api/public/supabase", (_req, res) => {
    res.json({
      supabaseUrl: config.supabaseUrl,
      supabaseAnonKey: config.supabaseAnonKey
    });
  });

  app.use("/api/auth", authRouter);
  app.use("/api/cycle", requireSupabaseAuth, cycleRouter);
  app.use("/api/companion", requireSupabaseAuth, companionRouter);

  app.get("/health", (_req, res) => {
    res.status(200).json({
      status: "ok",
      service: "puzzi-tracker-api",
      timestamp: new Date().toISOString()
    });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp;
