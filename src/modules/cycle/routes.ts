import { Router } from "express";
import { cycleController } from "./controller.js";
import { asyncHandler, validateBody } from "../../common/validation.js";
import {
  cycleEntryBodySchema,
  environmentBodySchema,
  exportImportBodySchema,
  fertilityBodySchema,
  flowScanBodySchema,
  inventoryBodySchema,
  medicationBodySchema,
  overrideBodySchema,
  preferencesBodySchema,
  symptomBodySchema
} from "./schemas.js";

const cycleRouter = Router();

cycleRouter.post("/cycle-entries", validateBody(cycleEntryBodySchema), asyncHandler(cycleController.createCycleEntry));
cycleRouter.post("/symptoms", validateBody(symptomBodySchema), asyncHandler(cycleController.createSymptomLog));
cycleRouter.post("/fertility", validateBody(fertilityBodySchema), asyncHandler(cycleController.createFertilityLifestyleLog));
cycleRouter.post("/medications", validateBody(medicationBodySchema), asyncHandler(cycleController.createMedicationLog));
cycleRouter.post("/overrides", validateBody(overrideBodySchema), asyncHandler(cycleController.createOverride));
cycleRouter.post("/flow-scan", validateBody(flowScanBodySchema), cycleController.analyzeFlowScan);
cycleRouter.get("/predictions", asyncHandler(cycleController.getPrediction));
cycleRouter.post("/environment", validateBody(environmentBodySchema), asyncHandler(cycleController.addEnvironmentalObservation));
cycleRouter.patch("/inventory", validateBody(inventoryBodySchema), asyncHandler(cycleController.updateInventory));
cycleRouter.get("/inventory/reminder", asyncHandler(cycleController.getInventoryReminder));
cycleRouter.patch("/preferences", validateBody(preferencesBodySchema), asyncHandler(cycleController.updatePreferences));
cycleRouter.get("/export", asyncHandler(cycleController.exportData));
cycleRouter.post("/import", validateBody(exportImportBodySchema), asyncHandler(cycleController.importData));
cycleRouter.get("/gp-report", asyncHandler(cycleController.getGpReport));

export default cycleRouter;
