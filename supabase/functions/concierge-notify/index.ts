// concierge-notify: Stage 1 (docs/concierge.md). Called once, right after a
// homeowner sends a brief (src/lib/sendBrief.ts). It:
//   - opens the request in the founder's queue (concierge_requests, and one
//     concierge_contacts row per contractor, stage "to_contact"),
//   - emails every admin: a new request to work, with the queue link,
//   - emails the homeowner, when we have their email: what happens next, and
//     the fee, only if a visit gets booked.
// Only for a batch made in the last 30 minutes, and only once per batch, so a
// stranger can't replay it to spam anyone.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { homeownerEmail, teamEmail } from "../_shared/concierge.ts";
import { appUrl, sendEmail } from "../_shared/sjPortal.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  try {
    const body = await req.json().catch(() => ({}));
    const batch_id = body.batch_id;
    const street = typeof body.street === "string" ? body.street.trim().slice(0, 120) || null : null;
    const zip = typeof body.zip === "string" && /^\d{5}$/.test(body.zip.trim()) ? body.zip.trim() : null;
    if (!/^[0-9a-f-]{36}$/i.test(String(batch_id ?? ""))) return json({ ok: false, error: "batch" }, 400);

    const { data: batch } = await db
      .from("outreach_batches")
      .select("id, created_at, neighborhood, homeowner_name, homeowner_email, brief_snapshot")
      .eq("id", batch_id)
      .maybeSingle();
    if (!batch) return json({ ok: false, error: "not_found" });
    if (Date.now() - new Date(batch.created_at).getTime() > 30 * 60e3) return json({ ok: false, error: "too_late" });

    // Once per batch: claim it before sending anything.
    const { data: claimed, error: claimErr } = await db.from("concierge_requests").insert({ batch_id, street, zip, notified_at: new Date().toISOString() }).select("batch_id");
    if (claimErr || !claimed?.length) return json({ ok: true, already: true });

    const { data: sends } = await db.from("outreach_sends").select("id, contractor_name").eq("batch_id", batch_id);
    const rows = sends ?? [];
    if (rows.length) await db.from("concierge_contacts").insert(rows.map((s) => ({ send_id: s.id })));

    const snap = (batch.brief_snapshot ?? {}) as Record<string, unknown>;
    const project = String(snap.projectType ?? snap.project_type ?? "home project");
    const names = rows.map((s) => s.contractor_name).filter(Boolean) as string[];

    // Every admin hears about it.
    const team = new Set<string>((Deno.env.get("CONCIERGE_EMAIL") ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean));
    const { data: admins } = await db.from("user_roles").select("user_id").eq("role", "admin");
    for (const a of admins ?? []) {
      const { data } = await db.auth.admin.getUserById(a.user_id).catch(() => ({ data: { user: null } }));
      if (data?.user?.email) team.add(data.user.email.toLowerCase());
    }
    const queue = `${appUrl()}/admin/reach-out?request=${batch_id}`;
    const toTeam = teamEmail({ project, neighborhood: batch.neighborhood ?? "San José", contractors: names, homeowner: batch.homeowner_name, queue });
    const teamSent = await Promise.all([...team].map((to) => sendEmail(to, toTeam)));

    let homeownerSent = false;
    if (batch.homeowner_email) homeownerSent = await sendEmail(batch.homeowner_email, homeownerEmail({ name: batch.homeowner_name, project, contractors: names }));

    return json({ ok: true, team: teamSent.filter(Boolean).length, homeowner: homeownerSent });
  } catch (e) {
    console.error("concierge-notify", e);
    return json({ ok: false, error: "unavailable" });
  }
});
