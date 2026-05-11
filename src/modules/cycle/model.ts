export type FlowIntensity = "none" | "light" | "medium" | "heavy";

export interface CycleEntry {
  id: string;
  userId: string;
  periodStart: string;
  periodEnd: string;
  flowIntensity: FlowIntensity;
  spotting: boolean;
  source: "manual" | "scan";
  createdAt: string;
}

export interface SymptomLog {
  id: string;
  userId: string;
  date: string;
  physical: string[];
  emotional: string[];
  notes?: string;
}

export interface FertilityLifestyleLog {
  id: string;
  userId: string;
  date: string;
  bbtCelsius?: number;
  cervicalMucus?: "dry" | "sticky" | "creamy" | "watery" | "eggwhite";
  hadSex?: boolean;
  libido?: 1 | 2 | 3 | 4 | 5;
  sleepHours?: number;
  waterLiters?: number;
}

export interface MedicationLog {
  id: string;
  userId: string;
  date: string;
  medication: string;
  dose?: string;
  reminderEnabled?: boolean;
}

export interface CycleOverride {
  id: string;
  userId: string;
  cycleStartDate: string;
  reason: "illness" | "travel" | "stress" | "hospitalization" | "other";
  notes?: string;
  excludeFromPrediction: boolean;
  createdAt: string;
}

export interface FlowScanInput {
  padType: "liner" | "regular" | "super" | "overnight";
  saturationPercent: number;
  clotDiametersMm?: number[];
}

export interface FlowScanResult {
  estimatedBloodMl: number;
  largestClotMm: number;
  confidence: "low" | "medium" | "high";
}

export interface EnvironmentalObservation {
  id: string;
  userId: string;
  date: string;
  pm25: number;
  notes?: string;
}

export interface InventoryState {
  pads: number;
  tampons: number;
  cups: number;
  lowStockThreshold: number;
}

export interface UserPreferences {
  genderNeutralLanguage: boolean;
  disableFertilityPrompts: boolean;
  disablePregnancyPrompts: boolean;
}

export interface CyclePrediction {
  nextPeriodStart: string;
  fertileWindowStart: string;
  fertileWindowEnd: string;
  ovulationDate: string;
  uncertaintyDays: number;
  confidenceScore: number;
}

export interface GpReport {
  generatedAt: string;
  userId: string;
  cycleCount: number;
  averageCycleLengthDays: number | null;
  periodLengthAverageDays: number | null;
  frequentPhysicalSymptoms: string[];
  frequentEmotionalSymptoms: string[];
  overrideCount: number;
  recommendation: string;
}

export interface UserCycleData {
  cycleEntries: CycleEntry[];
  symptomLogs: SymptomLog[];
  fertilityLifestyleLogs: FertilityLifestyleLog[];
  medicationLogs: MedicationLog[];
  overrides: CycleOverride[];
  environmentalObservations: EnvironmentalObservation[];
  inventory: InventoryState;
  preferences: UserPreferences;
}
