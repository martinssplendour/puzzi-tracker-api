import {
  type CycleEntry,
  type CycleOverride,
  type CyclePrediction,
  type EnvironmentalObservation,
  type FertilityLifestyleLog,
  type FlowScanInput,
  type FlowScanResult,
  type GpReport,
  type InventoryState,
  type MedicationLog,
  type SymptomLog,
  type UserCycleData,
  type UserPreferences
} from "./model.js";
import { config } from "../../config/index.js";

const DAY_MS = 24 * 60 * 60 * 1000;

function toDate(value: string): Date {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error(`Invalid date: ${value}`);
  return date;
}

function daysBetween(a: string, b: string): number {
  return Math.round((toDate(b).getTime() - toDate(a).getTime()) / DAY_MS);
}

function addDays(isoDate: string, days: number): string {
  const date = toDate(isoDate);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString();
}

function stdDev(values: number[]): number {
  if (values.length <= 1) return 0;
  const mean = values.reduce((sum, n) => sum + n, 0) / values.length;
  const variance = values.reduce((sum, n) => sum + (n - mean) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

function clamp(min: number, value: number, max: number): number {
  return Math.max(min, Math.min(value, max));
}

class CycleService {
  private get restBase() {
    if (!config.supabaseUrl || !config.supabaseServiceRoleKey) {
      throw new Error("Supabase DB is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
    }
    return `${config.supabaseUrl}/rest/v1`;
  }

  private async rest(path: string, init: RequestInit = {}) {
    const response = await fetch(`${this.restBase}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        apikey: config.supabaseServiceRoleKey,
        Authorization: `Bearer ${config.supabaseServiceRoleKey}`,
        ...(init.headers ?? {})
      }
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Supabase REST error: ${response.status} ${text}`);
    }

    if (response.status === 204) return null;
    const raw = await response.text();
    if (!raw) return null;
    return JSON.parse(raw);
  }

  async addCycleEntry(userId: string, input: Omit<CycleEntry, "id" | "userId" | "createdAt">): Promise<CycleEntry> {
    const body = {
      user_id: userId,
      period_start: input.periodStart,
      period_end: input.periodEnd,
      flow_intensity: input.flowIntensity,
      spotting: input.spotting,
      source: input.source
    };

    const rows = (await this.rest("/cycle_entries?select=*", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify(body)
    })) as Array<Record<string, unknown>>;

    const row = rows[0];
    return {
      id: String(row.id),
      userId: String(row.user_id),
      periodStart: String(row.period_start),
      periodEnd: String(row.period_end),
      flowIntensity: row.flow_intensity as CycleEntry["flowIntensity"],
      spotting: Boolean(row.spotting),
      source: row.source as CycleEntry["source"],
      createdAt: String(row.created_at)
    };
  }

  async addSymptomLog(userId: string, input: Omit<SymptomLog, "id" | "userId">): Promise<SymptomLog> {
    const rows = (await this.rest("/symptom_logs?select=*", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        user_id: userId,
        log_date: input.date,
        physical: input.physical,
        emotional: input.emotional,
        notes: input.notes ?? null
      })
    })) as Array<Record<string, unknown>>;

    const row = rows[0];
    return {
      id: String(row.id),
      userId: String(row.user_id),
      date: String(row.log_date),
      physical: (row.physical as string[]) ?? [],
      emotional: (row.emotional as string[]) ?? [],
      notes: row.notes ? String(row.notes) : undefined
    };
  }

  async addFertilityLifestyleLog(userId: string, input: Omit<FertilityLifestyleLog, "id" | "userId">): Promise<FertilityLifestyleLog> {
    const rows = (await this.rest("/fertility_lifestyle_logs?select=*", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        user_id: userId,
        log_date: input.date,
        bbt_celsius: input.bbtCelsius ?? null,
        cervical_mucus: input.cervicalMucus ?? null,
        had_sex: input.hadSex ?? null,
        libido: input.libido ?? null,
        sleep_hours: input.sleepHours ?? null,
        water_liters: input.waterLiters ?? null
      })
    })) as Array<Record<string, unknown>>;

    const row = rows[0];
    return {
      id: String(row.id),
      userId: String(row.user_id),
      date: String(row.log_date),
      bbtCelsius: row.bbt_celsius == null ? undefined : Number(row.bbt_celsius),
      cervicalMucus: row.cervical_mucus as FertilityLifestyleLog["cervicalMucus"],
      hadSex: row.had_sex == null ? undefined : Boolean(row.had_sex),
      libido: row.libido == null ? undefined : (Number(row.libido) as FertilityLifestyleLog["libido"]),
      sleepHours: row.sleep_hours == null ? undefined : Number(row.sleep_hours),
      waterLiters: row.water_liters == null ? undefined : Number(row.water_liters)
    };
  }

  async addMedicationLog(userId: string, input: Omit<MedicationLog, "id" | "userId">): Promise<MedicationLog> {
    const rows = (await this.rest("/medication_logs?select=*", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        user_id: userId,
        log_date: input.date,
        medication: input.medication,
        dose: input.dose ?? null,
        reminder_enabled: input.reminderEnabled ?? null
      })
    })) as Array<Record<string, unknown>>;

    const row = rows[0];
    return {
      id: String(row.id),
      userId: String(row.user_id),
      date: String(row.log_date),
      medication: String(row.medication),
      dose: row.dose ? String(row.dose) : undefined,
      reminderEnabled: row.reminder_enabled == null ? undefined : Boolean(row.reminder_enabled)
    };
  }

  async addOverride(userId: string, input: Omit<CycleOverride, "id" | "userId" | "createdAt">): Promise<CycleOverride> {
    const rows = (await this.rest("/cycle_overrides?select=*", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        user_id: userId,
        cycle_start_date: input.cycleStartDate,
        reason: input.reason,
        notes: input.notes ?? null,
        exclude_from_prediction: input.excludeFromPrediction
      })
    })) as Array<Record<string, unknown>>;

    const row = rows[0];
    return {
      id: String(row.id),
      userId: String(row.user_id),
      cycleStartDate: String(row.cycle_start_date),
      reason: row.reason as CycleOverride["reason"],
      notes: row.notes ? String(row.notes) : undefined,
      excludeFromPrediction: Boolean(row.exclude_from_prediction),
      createdAt: String(row.created_at)
    };
  }

  analyzeFlowScan(input: FlowScanInput): FlowScanResult {
    const padCapacityMl = { liner: 2, regular: 6, super: 10, overnight: 14 }[input.padType];
    const estimatedBloodMl = Number(((padCapacityMl * input.saturationPercent) / 100).toFixed(2));
    const largestClotMm = Math.max(...(input.clotDiametersMm ?? [0]));
    const confidence = input.clotDiametersMm && input.clotDiametersMm.length > 0 ? "high" : "medium";
    return { estimatedBloodMl, largestClotMm, confidence };
  }

  private async getCycleEntries(userId: string): Promise<CycleEntry[]> {
    const rows = (await this.rest(`/cycle_entries?user_id=eq.${encodeURIComponent(userId)}&order=period_start.asc&select=*`)) as Array<Record<string, unknown>>;
    return rows.map((row) => ({
      id: String(row.id),
      userId: String(row.user_id),
      periodStart: String(row.period_start),
      periodEnd: String(row.period_end),
      flowIntensity: row.flow_intensity as CycleEntry["flowIntensity"],
      spotting: Boolean(row.spotting),
      source: row.source as CycleEntry["source"],
      createdAt: String(row.created_at)
    }));
  }

  private async getOverrides(userId: string): Promise<CycleOverride[]> {
    const rows = (await this.rest(`/cycle_overrides?user_id=eq.${encodeURIComponent(userId)}&select=*`)) as Array<Record<string, unknown>>;
    return rows.map((row) => ({
      id: String(row.id),
      userId: String(row.user_id),
      cycleStartDate: String(row.cycle_start_date),
      reason: row.reason as CycleOverride["reason"],
      notes: row.notes ? String(row.notes) : undefined,
      excludeFromPrediction: Boolean(row.exclude_from_prediction),
      createdAt: String(row.created_at)
    }));
  }

  async predictNextCycle(userId: string): Promise<CyclePrediction> {
    const entries = await this.getCycleEntries(userId);

    if (entries.length < 2) {
      const fallbackStart = new Date().toISOString();
      return {
        nextPeriodStart: addDays(fallbackStart, 28),
        fertileWindowStart: addDays(fallbackStart, 10),
        fertileWindowEnd: addDays(fallbackStart, 15),
        ovulationDate: addDays(fallbackStart, 14),
        uncertaintyDays: 5,
        confidenceScore: 0.35
      };
    }

    const overrides = await this.getOverrides(userId);
    const excludedStarts = new Set(overrides.filter((o) => o.excludeFromPrediction).map((o) => o.cycleStartDate));
    const validEntries = entries.filter((entry) => !excludedStarts.has(entry.periodStart));
    const candidate = validEntries.length >= 2 ? validEntries : entries;

    const cycleLengths: number[] = [];
    for (let i = 1; i < candidate.length; i += 1) {
      cycleLengths.push(daysBetween(candidate[i - 1].periodStart, candidate[i].periodStart));
    }

    const averageLength = Math.round(cycleLengths.reduce((sum, n) => sum + n, 0) / cycleLengths.length);
    const variability = stdDev(cycleLengths);
    const uncertaintyDays = clamp(1, Math.round(variability), 8);

    const last = candidate[candidate.length - 1];
    const nextPeriodStart = addDays(last.periodStart, averageLength);
    const ovulationDate = addDays(nextPeriodStart, -14);

    return {
      nextPeriodStart,
      fertileWindowStart: addDays(ovulationDate, -4),
      fertileWindowEnd: addDays(ovulationDate, 1),
      ovulationDate,
      uncertaintyDays,
      confidenceScore: Number(clamp(0.2, 1 - uncertaintyDays / 10, 0.95).toFixed(2))
    };
  }

  async addEnvironmentalObservation(userId: string, input: Omit<EnvironmentalObservation, "id" | "userId">): Promise<EnvironmentalObservation> {
    const rows = (await this.rest("/environmental_observations?select=*", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        user_id: userId,
        obs_date: input.date,
        pm25: input.pm25,
        notes: input.notes ?? null
      })
    })) as Array<Record<string, unknown>>;

    const row = rows[0];
    return {
      id: String(row.id),
      userId: String(row.user_id),
      date: String(row.obs_date),
      pm25: Number(row.pm25),
      notes: row.notes ? String(row.notes) : undefined
    };
  }

  async updateInventory(userId: string, input: Partial<InventoryState>): Promise<InventoryState> {
    const rows = (await this.rest(`/inventory_states?user_id=eq.${encodeURIComponent(userId)}&select=*`, {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        ...(input.pads == null ? {} : { pads: input.pads }),
        ...(input.tampons == null ? {} : { tampons: input.tampons }),
        ...(input.cups == null ? {} : { cups: input.cups }),
        ...(input.lowStockThreshold == null ? {} : { low_stock_threshold: input.lowStockThreshold })
      })
    })) as Array<Record<string, unknown>>;

    const row = rows[0];
    return {
      pads: Number(row.pads),
      tampons: Number(row.tampons),
      cups: Number(row.cups),
      lowStockThreshold: Number(row.low_stock_threshold)
    };
  }

  async getInventoryReminder(userId: string): Promise<{ shouldRestock: boolean; message: string }> {
    const rows = (await this.rest(`/inventory_states?user_id=eq.${encodeURIComponent(userId)}&select=*`)) as Array<Record<string, unknown>>;
    const row = rows[0] ?? { pads: 0, tampons: 0, cups: 0, low_stock_threshold: 5 };
    const total = Number(row.pads) + Number(row.tampons) + Number(row.cups);
    const threshold = Number(row.low_stock_threshold);
    const shouldRestock = total <= threshold;
    return {
      shouldRestock,
      message: shouldRestock ? `Low stock detected (${total} items). Restock before next cycle.` : `Stock level is healthy (${total} items).`
    };
  }

  async updatePreferences(userId: string, input: Partial<UserPreferences>): Promise<UserPreferences> {
    const rows = (await this.rest(`/user_preferences?user_id=eq.${encodeURIComponent(userId)}&select=*`, {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        ...(input.genderNeutralLanguage == null ? {} : { gender_neutral_language: input.genderNeutralLanguage }),
        ...(input.disableFertilityPrompts == null ? {} : { disable_fertility_prompts: input.disableFertilityPrompts }),
        ...(input.disablePregnancyPrompts == null ? {} : { disable_pregnancy_prompts: input.disablePregnancyPrompts })
      })
    })) as Array<Record<string, unknown>>;

    const row = rows[0];
    return {
      genderNeutralLanguage: Boolean(row.gender_neutral_language),
      disableFertilityPrompts: Boolean(row.disable_fertility_prompts),
      disablePregnancyPrompts: Boolean(row.disable_pregnancy_prompts)
    };
  }

  async exportUserData(userId: string): Promise<UserCycleData> {
    const [cycleEntries, symptomRows, fertilityRows, medicationRows, overrides, environmentRows, inventoryRows, preferenceRows] = await Promise.all([
      this.getCycleEntries(userId),
      this.rest(`/symptom_logs?user_id=eq.${encodeURIComponent(userId)}&select=*`) as Promise<Array<Record<string, unknown>>>,
      this.rest(`/fertility_lifestyle_logs?user_id=eq.${encodeURIComponent(userId)}&select=*`) as Promise<Array<Record<string, unknown>>>,
      this.rest(`/medication_logs?user_id=eq.${encodeURIComponent(userId)}&select=*`) as Promise<Array<Record<string, unknown>>>,
      this.getOverrides(userId),
      this.rest(`/environmental_observations?user_id=eq.${encodeURIComponent(userId)}&select=*`) as Promise<Array<Record<string, unknown>>>,
      this.rest(`/inventory_states?user_id=eq.${encodeURIComponent(userId)}&select=*`) as Promise<Array<Record<string, unknown>>>,
      this.rest(`/user_preferences?user_id=eq.${encodeURIComponent(userId)}&select=*`) as Promise<Array<Record<string, unknown>>>
    ]);

    const inventoryRow = inventoryRows[0] ?? { pads: 0, tampons: 0, cups: 0, low_stock_threshold: 5 };
    const prefRow = preferenceRows[0] ?? {
      gender_neutral_language: true,
      disable_fertility_prompts: false,
      disable_pregnancy_prompts: false
    };

    return {
      cycleEntries,
      symptomLogs: symptomRows.map((row) => ({
        id: String(row.id),
        userId: String(row.user_id),
        date: String(row.log_date),
        physical: (row.physical as string[]) ?? [],
        emotional: (row.emotional as string[]) ?? [],
        notes: row.notes ? String(row.notes) : undefined
      })),
      fertilityLifestyleLogs: fertilityRows.map((row) => ({
        id: String(row.id),
        userId: String(row.user_id),
        date: String(row.log_date),
        bbtCelsius: row.bbt_celsius == null ? undefined : Number(row.bbt_celsius),
        cervicalMucus: row.cervical_mucus as FertilityLifestyleLog["cervicalMucus"],
        hadSex: row.had_sex == null ? undefined : Boolean(row.had_sex),
        libido: row.libido == null ? undefined : (Number(row.libido) as FertilityLifestyleLog["libido"]),
        sleepHours: row.sleep_hours == null ? undefined : Number(row.sleep_hours),
        waterLiters: row.water_liters == null ? undefined : Number(row.water_liters)
      })),
      medicationLogs: medicationRows.map((row) => ({
        id: String(row.id),
        userId: String(row.user_id),
        date: String(row.log_date),
        medication: String(row.medication),
        dose: row.dose ? String(row.dose) : undefined,
        reminderEnabled: row.reminder_enabled == null ? undefined : Boolean(row.reminder_enabled)
      })),
      overrides,
      environmentalObservations: environmentRows.map((row) => ({
        id: String(row.id),
        userId: String(row.user_id),
        date: String(row.obs_date),
        pm25: Number(row.pm25),
        notes: row.notes ? String(row.notes) : undefined
      })),
      inventory: {
        pads: Number(inventoryRow.pads),
        tampons: Number(inventoryRow.tampons),
        cups: Number(inventoryRow.cups),
        lowStockThreshold: Number(inventoryRow.low_stock_threshold)
      },
      preferences: {
        genderNeutralLanguage: Boolean(prefRow.gender_neutral_language),
        disableFertilityPrompts: Boolean(prefRow.disable_fertility_prompts),
        disablePregnancyPrompts: Boolean(prefRow.disable_pregnancy_prompts)
      }
    };
  }

  async importUserData(userId: string, payload: UserCycleData): Promise<{ imported: boolean }> {
    await this.rest(`/cycle_entries?user_id=eq.${encodeURIComponent(userId)}`, { method: "DELETE" });
    await this.rest(`/symptom_logs?user_id=eq.${encodeURIComponent(userId)}`, { method: "DELETE" });
    await this.rest(`/fertility_lifestyle_logs?user_id=eq.${encodeURIComponent(userId)}`, { method: "DELETE" });
    await this.rest(`/medication_logs?user_id=eq.${encodeURIComponent(userId)}`, { method: "DELETE" });
    await this.rest(`/cycle_overrides?user_id=eq.${encodeURIComponent(userId)}`, { method: "DELETE" });
    await this.rest(`/environmental_observations?user_id=eq.${encodeURIComponent(userId)}`, { method: "DELETE" });

    if (payload.cycleEntries.length) {
      await this.rest("/cycle_entries", {
        method: "POST",
        body: JSON.stringify(
          payload.cycleEntries.map((entry) => ({
            user_id: userId,
            period_start: entry.periodStart,
            period_end: entry.periodEnd,
            flow_intensity: entry.flowIntensity,
            spotting: entry.spotting,
            source: entry.source
          }))
        )
      });
    }

    await this.updateInventory(userId, payload.inventory);
    await this.updatePreferences(userId, payload.preferences);
    return { imported: true };
  }

  async generateGpReport(userId: string): Promise<GpReport> {
    const data = await this.exportUserData(userId);

    const cycleLengths: number[] = [];
    for (let i = 1; i < data.cycleEntries.length; i += 1) {
      cycleLengths.push(daysBetween(data.cycleEntries[i - 1].periodStart, data.cycleEntries[i].periodStart));
    }

    const periodLengths = data.cycleEntries.map((entry) => daysBetween(entry.periodStart, entry.periodEnd) + 1);
    const physicalCounts = new Map<string, number>();
    const emotionalCounts = new Map<string, number>();

    data.symptomLogs.forEach((log) => {
      log.physical.forEach((item) => physicalCounts.set(item, (physicalCounts.get(item) ?? 0) + 1));
      log.emotional.forEach((item) => emotionalCounts.set(item, (emotionalCounts.get(item) ?? 0) + 1));
    });

    const top = (map: Map<string, number>) =>
      [...map.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([name]) => name);

    return {
      generatedAt: new Date().toISOString(),
      userId,
      cycleCount: data.cycleEntries.length,
      averageCycleLengthDays: cycleLengths.length ? Number((cycleLengths.reduce((sum, n) => sum + n, 0) / cycleLengths.length).toFixed(1)) : null,
      periodLengthAverageDays: periodLengths.length ? Number((periodLengths.reduce((sum, n) => sum + n, 0) / periodLengths.length).toFixed(1)) : null,
      frequentPhysicalSymptoms: top(physicalCounts),
      frequentEmotionalSymptoms: top(emotionalCounts),
      overrideCount: data.overrides.length,
      recommendation: "Discuss persistent severe pain, heavy bleeding, irregular cycles, or sustained mood symptoms with a licensed clinician."
    };
  }
}

export const cycleService = new CycleService();
