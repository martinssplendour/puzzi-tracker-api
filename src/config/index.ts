export const config = {
  port: Number(process.env.PORT) || 3000,
  env: process.env.NODE_ENV || "development",
  dataEncryptionKey: process.env.DATA_ENCRYPTION_KEY || "dev-only-change-me",
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  geminiModel: process.env.GEMINI_MODEL || "gemini-1.5-flash",
  supabaseUrl: process.env.SUPABASE_URL || "",
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY || "",
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
  reminderWebhookUrl: process.env.REMINDER_WEBHOOK_URL || "",
  reminderChannel: (process.env.REMINDER_CHANNEL || "in_app") as "in_app" | "webhook" | "email"
};
