import { config } from "../../config/index.js";
import { cycleService } from "../cycle/service.js";
import { type ChatMessage, type CompanionNotification } from "./model.js";

function nowIso(): string {
  return new Date().toISOString();
}

function addDays(iso: string, days: number): string {
  const d = new Date(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString();
}

class CompanionService {
  private scheduler: NodeJS.Timeout | null = null;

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

  startScheduler() {
    if (this.scheduler) return;
    this.scheduler = setInterval(() => {
      this.runReminderSweep().catch(() => {});
      this.dispatchDueNotifications().catch(() => {});
    }, 60 * 1000);
  }

  stopScheduler() {
    if (!this.scheduler) return;
    clearInterval(this.scheduler);
    this.scheduler = null;
  }

  private async queueNotification(input: Omit<CompanionNotification, "id" | "createdAt" | "delivered">) {
    const dueDate = input.dueAt.slice(0, 10);
    const existing = (await this.rest(
      `/companion_notifications?user_id=eq.${encodeURIComponent(input.userId)}&title=eq.${encodeURIComponent(input.title)}&stage=eq.${encodeURIComponent(input.stage)}&select=id,due_at`
    )) as Array<{ id: string; due_at: string }>;

    const duplicate = existing.some((item) => item.due_at.slice(0, 10) === dueDate);
    if (duplicate) return;

    await this.rest("/companion_notifications", {
      method: "POST",
      body: JSON.stringify({
        user_id: input.userId,
        title: input.title,
        body: input.body,
        kind: input.kind,
        stage: input.stage,
        due_at: input.dueAt,
        delivered: false,
        dispatch_status: "pending",
        dispatch_attempts: 0,
        dispatch_channel: config.reminderChannel
      })
    });
  }

  async runReminderSweep() {
    const userRows = (await this.rest("/profiles?select=id")) as Array<{ id: string }>;

    for (const user of userRows) {
      const userId = user.id;
      const prediction = await cycleService.predictNextCycle(userId);

      await this.queueNotification({
        userId,
        title: "Cycle check-in",
        body: "How are you feeling today? Add symptoms or mood so predictions stay accurate.",
        kind: "checkin",
        stage: "follicular",
        dueAt: nowIso()
      });

      await this.queueNotification({
        userId,
        title: "Period expected tomorrow",
        body: "Your next period is predicted to start tomorrow. Prepare supplies and rest plans.",
        kind: "reminder",
        stage: "luteal",
        dueAt: addDays(prediction.nextPeriodStart, -1)
      });

      await this.queueNotification({
        userId,
        title: "Menstrual stage start",
        body: "Predicted menstrual phase starts today.",
        kind: "reminder",
        stage: "menstrual",
        dueAt: prediction.nextPeriodStart
      });

      await this.queueNotification({
        userId,
        title: "Fertile window start",
        body: "Predicted fertile window starts today.",
        kind: "reminder",
        stage: "follicular",
        dueAt: prediction.fertileWindowStart
      });

      await this.queueNotification({
        userId,
        title: "Ovulation stage",
        body: "Predicted ovulation day is today.",
        kind: "reminder",
        stage: "ovulation",
        dueAt: prediction.ovulationDate
      });

      await this.queueNotification({
        userId,
        title: "Fertile window end",
        body: "Predicted fertile window ends today.",
        kind: "reminder",
        stage: "luteal",
        dueAt: prediction.fertileWindowEnd
      });
    }
  }

  private async dispatchOne(row: Record<string, unknown>): Promise<void> {
    const channel = String(row.dispatch_channel || "in_app");
    if (channel === "in_app") {
      return;
    }

    if (channel === "webhook") {
      if (!config.reminderWebhookUrl) {
        throw new Error("REMINDER_WEBHOOK_URL is not configured");
      }
      const response = await fetch(config.reminderWebhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: row.id,
          userId: row.user_id,
          title: row.title,
          body: row.body,
          dueAt: row.due_at,
          stage: row.stage,
          kind: row.kind
        })
      });
      if (!response.ok) {
        throw new Error(`Webhook delivery failed: ${response.status}`);
      }
      return;
    }

    throw new Error(`Unsupported dispatch channel: ${channel}`);
  }

  async dispatchDueNotifications() {
    const now = nowIso();
    const rows = (await this.rest(
      `/companion_notifications?delivered=eq.false&due_at=lte.${encodeURIComponent(now)}&or=(next_attempt_at.is.null,next_attempt_at.lte.${encodeURIComponent(now)})&order=due_at.asc&limit=50&select=*`
    )) as Array<Record<string, unknown>>;

    for (const row of rows) {
      const attempts = Number(row.dispatch_attempts || 0);
      try {
        await this.dispatchOne(row);
        await this.rest(`/companion_notifications?id=eq.${encodeURIComponent(String(row.id))}`, {
          method: "PATCH",
          body: JSON.stringify({
            dispatch_status: "sent",
            dispatch_attempts: attempts + 1,
            dispatched_at: nowIso(),
            last_error: null,
            next_attempt_at: null
          })
        });
      } catch (error) {
        const nextDelayMinutes = Math.min(60, 2 ** Math.min(attempts, 5));
        const nextAttempt = new Date();
        nextAttempt.setMinutes(nextAttempt.getMinutes() + nextDelayMinutes);
        await this.rest(`/companion_notifications?id=eq.${encodeURIComponent(String(row.id))}`, {
          method: "PATCH",
          body: JSON.stringify({
            dispatch_status: "failed",
            dispatch_attempts: attempts + 1,
            last_error: error instanceof Error ? error.message : "Dispatch failed",
            next_attempt_at: nextAttempt.toISOString()
          })
        });
      }
    }
  }

  async listNotifications(userId: string, since?: string): Promise<CompanionNotification[]> {
    const query = since
      ? `/companion_notifications?user_id=eq.${encodeURIComponent(userId)}&delivered=eq.false&due_at=lte.${encodeURIComponent(nowIso())}&created_at=gt.${encodeURIComponent(since)}&order=due_at.asc&select=*`
      : `/companion_notifications?user_id=eq.${encodeURIComponent(userId)}&delivered=eq.false&due_at=lte.${encodeURIComponent(nowIso())}&order=due_at.asc&select=*`;

    const rows = (await this.rest(query)) as Array<Record<string, unknown>>;
    return rows.map((row) => ({
      id: String(row.id),
      userId: String(row.user_id),
      title: String(row.title),
      body: String(row.body),
      kind: row.kind as CompanionNotification["kind"],
      stage: row.stage as CompanionNotification["stage"],
      dueAt: String(row.due_at),
      createdAt: String(row.created_at),
      delivered: Boolean(row.delivered)
    }));
  }

  async markDelivered(userId: string, notificationId: string): Promise<{ delivered: boolean }> {
    const rows = (await this.rest(
      `/companion_notifications?id=eq.${encodeURIComponent(notificationId)}&user_id=eq.${encodeURIComponent(userId)}&select=*`,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({ delivered: true })
      }
    )) as Array<Record<string, unknown>>;

    return { delivered: rows.length > 0 };
  }

  private async fallbackReply(userId: string, text: string): Promise<string> {
    const prediction = await cycleService.predictNextCycle(userId);
    const lower = text.toLowerCase();
    if (lower.includes("period") || lower.includes("start")) {
      return `Your next predicted period starts on ${new Date(prediction.nextPeriodStart).toDateString()} with +/- ${prediction.uncertaintyDays} day uncertainty.`;
    }
    if (lower.includes("ovulation") || lower.includes("fertile")) {
      return `Predicted fertile window: ${new Date(prediction.fertileWindowStart).toDateString()} to ${new Date(prediction.fertileWindowEnd).toDateString()}. Ovulation estimate: ${new Date(prediction.ovulationDate).toDateString()}.`;
    }
    if (lower.includes("pain") || lower.includes("cramp") || lower.includes("mood")) {
      return "Thanks for sharing. Please log today's symptoms in Daily Log so trends are reflected in your GP report.";
    }
    return "I am here with you. I can check your predicted stage, reminders, and help log what you are feeling.";
  }

  private async geminiReply(userId: string, text: string): Promise<string> {
    if (!config.geminiApiKey) return this.fallbackReply(userId, text);

    const prediction = await cycleService.predictNextCycle(userId);
    const prompt = [
      "You are a menstrual cycle companion assistant.",
      "Be supportive, concise, non-judgmental, and medically careful.",
      "Never diagnose. Recommend clinician care for severe or persistent symptoms.",
      `Next period: ${prediction.nextPeriodStart}`,
      `Fertile window: ${prediction.fertileWindowStart} to ${prediction.fertileWindowEnd}`,
      `Ovulation: ${prediction.ovulationDate}`,
      `Uncertainty days: ${prediction.uncertaintyDays}`,
      `Confidence score: ${prediction.confidenceScore}`,
      "User message:",
      text
    ].join("\n");

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.geminiModel}:generateContent?key=${config.geminiApiKey}`;
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.5, maxOutputTokens: 300 }
        })
      });

      if (!response.ok) return this.fallbackReply(userId, text);

      const data = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const output = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      return output || (await this.fallbackReply(userId, text));
    } catch {
      return this.fallbackReply(userId, text);
    }
  }

  async chat(userId: string, text: string): Promise<ChatMessage> {
    await this.rest("/chat_messages", {
      method: "POST",
      body: JSON.stringify({ user_id: userId, role: "user", text })
    });

    const responseText = await this.geminiReply(userId, text);

    const rows = (await this.rest("/chat_messages?select=*", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ user_id: userId, role: "assistant", text: responseText })
    })) as Array<Record<string, unknown>>;

    const row = rows[0];
    return {
      id: String(row.id),
      userId: String(row.user_id),
      role: "assistant",
      text: String(row.text),
      createdAt: String(row.created_at)
    };
  }

  async getChatHistory(userId: string): Promise<ChatMessage[]> {
    const rows = (await this.rest(`/chat_messages?user_id=eq.${encodeURIComponent(userId)}&order=created_at.asc&select=*`)) as Array<Record<string, unknown>>;
    return rows.map((row) => ({
      id: String(row.id),
      userId: String(row.user_id),
      role: row.role as ChatMessage["role"],
      text: String(row.text),
      createdAt: String(row.created_at)
    }));
  }
}

export const companionService = new CompanionService();
