import { z } from "zod";

const isoDate = z.string().min(1);

export const cycleEntryBodySchema = z.object({
  periodStart: isoDate,
  periodEnd: isoDate,
  flowIntensity: z.enum(["none", "light", "medium", "heavy"]),
  spotting: z.boolean(),
  source: z.enum(["manual", "scan"])
});

export const symptomBodySchema = z.object({
  date: isoDate,
  physical: z.array(z.string()).default([]),
  emotional: z.array(z.string()).default([]),
  notes: z.string().optional()
});

export const fertilityBodySchema = z.object({
  date: isoDate,
  bbtCelsius: z.number().optional(),
  cervicalMucus: z.enum(["dry", "sticky", "creamy", "watery", "eggwhite"]).optional(),
  hadSex: z.boolean().optional(),
  libido: z.number().int().min(1).max(5).optional(),
  sleepHours: z.number().optional(),
  waterLiters: z.number().optional()
});

export const medicationBodySchema = z.object({
  date: isoDate,
  medication: z.string().min(1),
  dose: z.string().optional(),
  reminderEnabled: z.boolean().optional()
});

export const overrideBodySchema = z.object({
  cycleStartDate: isoDate,
  reason: z.enum(["illness", "travel", "stress", "hospitalization", "other"]),
  notes: z.string().optional(),
  excludeFromPrediction: z.boolean()
});

export const flowScanBodySchema = z.object({
  padType: z.enum(["liner", "regular", "super", "overnight"]),
  saturationPercent: z.number().min(0).max(100),
  clotDiametersMm: z.array(z.number().min(0)).optional()
});

export const environmentBodySchema = z.object({
  date: isoDate,
  pm25: z.number(),
  notes: z.string().optional()
});

export const inventoryBodySchema = z.object({
  pads: z.number().int().min(0).optional(),
  tampons: z.number().int().min(0).optional(),
  cups: z.number().int().min(0).optional(),
  lowStockThreshold: z.number().int().min(0).optional()
});

export const preferencesBodySchema = z.object({
  genderNeutralLanguage: z.boolean().optional(),
  disableFertilityPrompts: z.boolean().optional(),
  disablePregnancyPrompts: z.boolean().optional()
});

export const exportImportBodySchema = z.object({
  cycleEntries: z.array(z.any()),
  symptomLogs: z.array(z.any()),
  fertilityLifestyleLogs: z.array(z.any()),
  medicationLogs: z.array(z.any()),
  overrides: z.array(z.any()),
  environmentalObservations: z.array(z.any()),
  inventory: z.any(),
  preferences: z.any()
});
