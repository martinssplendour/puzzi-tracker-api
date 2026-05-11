import { Request, Response } from "express";
import { cycleService } from "./service.js";
import { type UserCycleData } from "./model.js";

function getAuthUserId(req: Request): string {
  if (!req.auth?.userId) {
    throw new Error("Missing authenticated user context");
  }
  return req.auth.userId;
}

export const cycleController = {
  async createCycleEntry(req: Request, res: Response) {
    const entry = await cycleService.addCycleEntry(getAuthUserId(req), req.body);
    res.status(201).json(entry);
  },

  async createSymptomLog(req: Request, res: Response) {
    res.status(201).json(await cycleService.addSymptomLog(getAuthUserId(req), req.body));
  },

  async createFertilityLifestyleLog(req: Request, res: Response) {
    res.status(201).json(await cycleService.addFertilityLifestyleLog(getAuthUserId(req), req.body));
  },

  async createMedicationLog(req: Request, res: Response) {
    res.status(201).json(await cycleService.addMedicationLog(getAuthUserId(req), req.body));
  },

  async createOverride(req: Request, res: Response) {
    res.status(201).json(await cycleService.addOverride(getAuthUserId(req), req.body));
  },

  analyzeFlowScan(req: Request, res: Response) {
    res.json(cycleService.analyzeFlowScan(req.body));
  },

  async getPrediction(req: Request, res: Response) {
    res.json(await cycleService.predictNextCycle(getAuthUserId(req)));
  },

  async addEnvironmentalObservation(req: Request, res: Response) {
    res.status(201).json(await cycleService.addEnvironmentalObservation(getAuthUserId(req), req.body));
  },

  async updateInventory(req: Request, res: Response) {
    res.json(await cycleService.updateInventory(getAuthUserId(req), req.body));
  },

  async getInventoryReminder(req: Request, res: Response) {
    res.json(await cycleService.getInventoryReminder(getAuthUserId(req)));
  },

  async updatePreferences(req: Request, res: Response) {
    res.json(await cycleService.updatePreferences(getAuthUserId(req), req.body));
  },

  async exportData(req: Request, res: Response) {
    res.json(await cycleService.exportUserData(getAuthUserId(req)));
  },

  async importData(req: Request, res: Response) {
    const payload = req.body as UserCycleData;
    res.status(201).json(await cycleService.importUserData(getAuthUserId(req), payload));
  },

  async getGpReport(req: Request, res: Response) {
    res.json(await cycleService.generateGpReport(getAuthUserId(req)));
  }
};
