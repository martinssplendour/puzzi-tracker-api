import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const serviceRole = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(supabaseUrl, serviceRole);

Deno.serve(async () => {
  const nowIso = new Date().toISOString();

  const { data: due, error } = await supabase
    .from("companion_notifications")
    .select("id,user_id,title,body,due_at")
    .eq("delivered", false)
    .lte("due_at", nowIso)
    .limit(200);

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }

  // Placeholder dispatch: mark as delivered. Replace with FCM/APNs/email adapters.
  const ids = (due ?? []).map((n) => n.id);
  if (ids.length > 0) {
    await supabase.from("companion_notifications").update({ delivered: true }).in("id", ids);
  }

  return new Response(JSON.stringify({ dispatched: ids.length }), {
    headers: { "Content-Type": "application/json" }
  });
});
