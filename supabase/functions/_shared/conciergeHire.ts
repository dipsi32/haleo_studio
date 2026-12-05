// "We take it from here" is paid (docs/concierge.md). Called by stripe-webhook
// when the $49 lands, and by billing-checkout when an admin tests it for free.
//   - marks the request paid, and opens it in the queue once (one
//     concierge_contacts row per contractor, stage "to_contact"),
//   - unlocks the home's history for the homeowner (home_unlocks),
//   - emails every admin (a paid request to work) and the homeowner (what
//     happens now, with the link to their home's history).
// Safe to call twice: the second call finds notified_at set and does nothing.
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { homeownerEmail, teamEmail } from "./concierge.ts";
import { appUrl, sendEmail } from "./sjPortal.ts";

export type Hire = {
  batchId: string;
  userId: string;
  /** homeKey(street, zip), when the street has a house number. */
  addressKey: string | null;
  street: string;
  zip: string;
  email: string | null;
  source: "stripe" | "coupon" | "admin";
  amount: number;
  sessionId: string | null;
};

export async function hireConcierge(db: SupabaseClient, h: Hire): Promise<{ opened: boolean }> {
  const now = new Date().toISOString();
  const { error: payErr } = await db
    .from("concierge_requests")
    .upsert({ batch_id: h.batchId, street: h.street || null, zip: h.zip || null, paid_at: now, amount: h.amount, stripe_session_id: h.sessionId, updated_at: now }, { onConflict: "batch_id" });
  if (payErr) throw payErr;

  // The home's history comes with it.
  if (h.addressKey) {
    const { error } = await db.from("home_unlocks").upsert(
      { user_id: h.userId, address_key: h.addressKey, street: h.street, zip: h.zip, email: h.email, source: h.source, amount: 0, stripe_session_id: h.sessionId },
      { onConflict: "user_id,address_key", ignoreDuplicates: true },
    );
    if (error) throw error;
  }

  // Once per request: claim it before emailing anyone.
  const { data: claimed } = await db.from("concierge_requests").update({ notified_at: now }).eq("batch_id", h.batchId).is("notified_at", null).select("batch_id");
  if (!claimed?.length) return { opened: false };

  const { data: batch } = await db.from("outreach_batches").select("neighborhood, homeowner_name, homeowner_email, brief_snapshot").eq("id", h.batchId).maybeSingle();
  const { data: sends } = await db.from("outreach_sends").select("id, contractor_name").eq("batch_id", h.batchId);
  const rows = sends ?? [];
  if (rows.length) await db.from("concierge_contacts").upsert(rows.map((s) => ({ send_id: s.id })), { onConflict: "send_id", ignoreDuplicates: true });

  const snap = (batch?.brief_snapshot ?? {}) as Record<string, unknown>;
  const project = String(snap.projectType ?? snap.project_type ?? "home project");
  const names = rows.map((s) => s.contractor_name).filter(Boolean) as string[];

  // Every admin hears about it, plus anyone in CONCIERGE_EMAIL.
  const team = new Set<string>((Deno.env.get("CONCIERGE_EMAIL") ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean));
  const { data: admins } = await db.from("user_roles").select("user_id").eq("role", "admin");
  for (const a of admins ?? []) {
    const { data } = await db.auth.admin.getUserById(a.user_id).catch(() => ({ data: { user: null } }));
    if (data?.user?.email) team.add(data.user.email.toLowerCase());
  }
  const queue = `${appUrl()}/admin/reach-out?request=${h.batchId}`;
  const toTeam = teamEmail({ project, neighborhood: batch?.neighborhood ?? "San José", contractors: names, homeowner: batch?.homeowner_name, queue });
  await Promise.all([...team].map((to) => sendEmail(to, toTeam)));

  const to = batch?.homeowner_email ?? h.email;
  if (to) {
    const history = h.addressKey ? `${appUrl()}/house/history?${new URLSearchParams({ street: h.street, zip: h.zip }).toString()}` : null;
    await sendEmail(to, homeownerEmail({ name: batch?.homeowner_name, project, contractors: names, history }));
  }
  return { opened: true };
}
