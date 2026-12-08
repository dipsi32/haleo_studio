// check-permit-watches: the scheduled half of "Keep me posted".
//
// For each confirmed watch not checked in the last two hours, read the
// permit's record on the city's portal, compare it with what we saw last
// time, and email only when something moved: an inspection marked done, the
// final, an expiry date 30 days out, or an expiry. Then save what we saw.
//
// Called every few hours by .github/workflows/permit-watch.yml. Safe to call
// more often: anything checked in the last two hours is skipped, so repeated
// calls do no extra work and send nothing twice.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { diffWatch, snapshotOf, updateEmail, type Snapshot } from "../_shared/permitWatch.ts";
import { appUrl, cityPage, emailReady, permitRecord, pool, sendEmail } from "../_shared/sjPortal.ts";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const EVERY_MS = 2 * 3600e3;
const BATCH = 150;

Deno.serve(async () => {
  if (!emailReady()) return json({ ok: false, error: "email_off" });
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const due = new Date(Date.now() - EVERY_MS).toISOString();
  const { data: watches, error } = await db
    .from("permit_watches")
    .select("id, token, email, permit_number, folder_rsn, what, street, zip, snapshot, expiry_warned, emails_sent")
    .is("stopped_at", null)
    .not("confirmed_at", "is", null)
    .or(`last_checked_at.is.null,last_checked_at.lt.${due}`)
    .order("last_checked_at", { ascending: true, nullsFirst: true })
    .limit(BATCH);
  if (error) return json({ ok: false, error: error.message }, 500);

  const app = appUrl();
  const tally = { checked: 0, emailed: 0, stopped: 0, failed: 0 };
  // The same permit can have several watchers: read it once.
  const reads = new Map<string, Promise<Snapshot | null>>();
  const read = (rsn: string) => {
    if (!reads.has(rsn)) reads.set(rsn, permitRecord(rsn).then(({ folder, processes }) => (folder ? snapshotOf(folder, processes) : null)).catch(() => null));
    return reads.get(rsn)!;
  };

  await pool(watches ?? [], 6, async (w) => {
    const now = new Date();
    const next = await read(w.folder_rsn);
    if (!next) {
      tally.failed++;
      await db.from("permit_watches").update({ last_checked_at: now.toISOString() }).eq("id", w.id);
      return;
    }
    tally.checked++;
    const diff = diffWatch(w.snapshot as Snapshot, next, now, w.expiry_warned);
    let sent = false;
    if (diff.changes.length) {
      const stop = `${app}/watch?stop=${w.token}`;
      const house = `${app}/house?${new URLSearchParams({ street: w.street, zip: w.zip })}`;
      const find = `${app}/find?${new URLSearchParams({ street: w.street, zip: w.zip, from: "closeout" })}`;
      sent = await sendEmail(w.email, updateEmail({ what: w.what, street: w.street, permit: w.permit_number }, diff, { stop, house, find, city: cityPage(w.folder_rsn) }));
      if (sent) tally.emailed++;
    }
    // Only move the snapshot forward once the email went out, so a failed send is retried next time.
    const moved = !diff.changes.length || sent;
    await db
      .from("permit_watches")
      .update({
        last_checked_at: now.toISOString(),
        ...(moved ? { snapshot: next, expiry_warned: diff.warnedExpiry } : {}),
        ...(sent ? { last_change_at: now.toISOString(), emails_sent: (w.emails_sent ?? 0) + 1 } : {}),
        ...(moved && diff.stop ? { stopped_at: now.toISOString(), stop_reason: diff.stop } : {}),
      })
      .eq("id", w.id);
    if (moved && diff.stop) tally.stopped++;
  });

  return json({ ok: true, ...tally });
});
