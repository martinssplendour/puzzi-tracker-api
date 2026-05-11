import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const serviceRole = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(supabaseUrl, serviceRole);

Deno.serve(async (req) => {
  const { userId } = await req.json();

  if (!userId) {
    return new Response(JSON.stringify({ error: "userId is required" }), { status: 400 });
  }

  const { data: cycles } = await supabase
    .from("cycle_entries")
    .select("period_start,period_end")
    .eq("user_id", userId)
    .order("period_start", { ascending: true });

  const { data: symptoms } = await supabase
    .from("symptom_logs")
    .select("physical,emotional")
    .eq("user_id", userId);

  const report = {
    generatedAt: new Date().toISOString(),
    userId,
    cycleCount: cycles?.length ?? 0,
    symptomLogCount: symptoms?.length ?? 0
  };

  return new Response(JSON.stringify(report), {
    headers: { "Content-Type": "application/json" }
  });
});
