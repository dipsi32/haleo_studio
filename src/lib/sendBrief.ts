// Sending a homeowner's brief to the contractors they picked, from /contractors
// and from /find. One request (outreach_batches) with one send per contractor
// (outreach_sends), each fanned out by notify-contractor-brief. On /find the
// brief is what the homeowner hires us to take to them (docs/concierge.md), so
// it isn't fanned out: Deepa reaches each one, with the brief's link. No account
// needed: a guest session (anonymous sign-in) owns it. The brief snapshot
// carries the home's risk signals and parcel facts, best-effort.
import { supabase } from "@/integrations/supabase/client";
import { loadParcelFacts } from "@/lib/parcelFacts";
import { getSessionId, type BriefSnapshot } from "@/lib/contractors";
import type { IntakeData } from "@/lib/intake";

export type Recipient = { id: string; name: string; email?: string | null; phone?: string | null };

export type SendInput = {
  data: IntakeData;
  /** buildBriefSnapshot(data), plus anything the page adds. */
  summary: BriefSnapshot & Record<string, unknown>;
  recipients: Recipient[];
  /** A personal note per contractor id. */
  notes?: Record<string, string>;
  /** The signed-in user, if any. */
  user: { id: string; email?: string | null } | null;
  /** How a guest can be reached. */
  guest?: { name?: string; phone?: string; email?: string };
  homeownerName?: string | null;
  neighborhood: string;
  /** Tell the contractors now (in-app, push, email). /find leaves it to the person who calls them. Default true. */
  notify?: boolean;
};

/** True when the contractors have a way to reach them: a signed-in email, a phone or an email. */
export const canBeReached = (user: { email?: string | null } | null, guest?: { phone?: string; email?: string }) =>
  !!user?.email || !!guest?.phone?.trim() || /^\S+@\S+\.\S+$/.test(guest?.email?.trim() ?? "");

export async function sendBrief(i: SendInput): Promise<{ batchId: string; sendIds: string[] }> {
  const phone = i.guest?.phone?.trim() ?? "";
  const email = i.guest?.email?.trim() ?? "";
  let ownerId = i.user?.id ?? null;
  if (!ownerId) {
    const { data: anon, error } = await supabase.auth.signInAnonymously();
    if (error || !anon.user) throw error ?? new Error("Couldn't start a guest session");
    ownerId = anon.user.id;
  }

  // The hazard signals the homeowner saw, so contractors see them too. Never blocks the send.
  let addressRisk: NonNullable<BriefSnapshot["address_risk"]> | undefined;
  const addr = i.data.address;
  if (addr && !addr.skipped && addr.street && addr.city) {
    const key = [addr.street, addr.city, addr.state, addr.zip].map((s) => (s ?? "").trim().toLowerCase().replace(/\s+/g, " ")).join("|");
    try {
      const { data: risk } = await supabase
        .from("address_risk_signals")
        .select("fire_hazard_class, fire_hazard_zone, flood_zone, flood_zone_description, in_special_flood_hazard_area, seismic_hazard_type, seismic_hazard_zone")
        .eq("address_key", key)
        .maybeSingle();
      if (risk && (risk.fire_hazard_class || risk.flood_zone || risk.seismic_hazard_type)) addressRisk = risk;
    } catch (e) {
      console.warn("address risk lookup for snapshot failed", e);
    }
  }

  const parcel = await loadParcelFacts(i.data.address);
  const snapshot = {
    ...i.summary,
    ...(addressRisk ? { address_risk: addressRisk } : {}),
    ...(parcel ? { parcel } : {}),
    ...(phone ? { homeowner_phone: phone } : {}),
  };
  const { data: batch, error: bErr } = await supabase
    .from("outreach_batches")
    .insert({
      session_id: getSessionId(),
      neighborhood: i.neighborhood,
      brief_snapshot: snapshot,
      recipient_count: i.recipients.length,
      homeowner_user_id: ownerId,
      homeowner_name: i.guest?.name?.trim() || i.homeownerName || null,
      homeowner_email: i.user?.email ?? (email || null),
    })
    .select("id")
    .single();
  if (bErr || !batch) throw bErr ?? new Error("Failed to create batch");

  const { data: inserted, error: sErr } = await supabase
    .from("outreach_sends")
    .insert(
      i.recipients.map((r) => ({
        batch_id: batch.id,
        contractor_id: r.id,
        contractor_name: r.name,
        contractor_email: r.email ?? null,
        personal_note: i.notes?.[r.id] ?? null,
        status: "sent",
        is_simulated: true,
        sent_at: new Date().toISOString(),
      })),
    )
    .select("id, contractor_id");
  if (sErr) throw sErr;

  // In-app, push and email per contractor. Fire and forget.
  if (inserted?.length && i.notify !== false)
    Promise.all(inserted.map((s) => supabase.functions.invoke("notify-contractor-brief", { body: { outreach_send_id: s.id } }))).catch((err) =>
      console.error("notify fan-out failed", err),
    );

  // The homeowner's own record that it left their hands.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user)
    await supabase.from("homeowner_notifications").insert({
      user_id: user.id,
      type: "brief_sent",
      title: `Brief saved for ${i.recipients.length} contractor${i.recipients.length === 1 ? "" : "s"}`,
      body: `We'll let you know when one opens it.`,
    });

  return { batchId: batch.id, sendIds: (inserted ?? []).map((s) => s.id) };
}
