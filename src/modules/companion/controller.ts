import { Request, Response } from "express";
import { companionService } from "./service.js";

function getUserId(req: Request): string {
  if (req.auth?.userId) return req.auth.userId;
  throw new Error("Missing authenticated user context");
}

export const companionController = {
  async chat(req: Request, res: Response) {
    const userId = getUserId(req);
    const text = String(req.body.text || "").trim();
    if (!text) {
      res.status(400).json({ error: "text is required" });
      return;
    }
    res.status(201).json(await companionService.chat(userId, text));
  },

  async history(req: Request, res: Response) {
    const userId = getUserId(req);
    res.json(await companionService.getChatHistory(userId));
  },

  async listNotifications(req: Request, res: Response) {
    const userId = getUserId(req);
    const since = req.query.since ? String(req.query.since) : undefined;
    res.json(await companionService.listNotifications(userId, since));
  },

  async markNotificationDelivered(req: Request, res: Response) {
    const userId = getUserId(req);
    const notificationId = String(req.params.notificationId);
    res.json(await companionService.markDelivered(userId, notificationId));
  }
};
