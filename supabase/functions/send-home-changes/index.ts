// send-home-changes: once a week per bought home, read the city's file again
// and email the owner only if something changed since they last looked
// (docs/home-history-updates.md).
//
// Called daily by .github/workflows/home-changes.yml; each run takes the homes
// not checked for six days, a batch at a time, one city search at a time.
// Safe to call again: a home checked recently is skipped, and a change already
// emailed is never emailed twice (home_watch.mailed).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import {
  changeKey,
  changesEmail,
  changesSince,
  snapshotOf,
  type SnapPermit,
} from "../_shared/homeChanges.ts";
import { appUrl, emailReady, sendEmail } from "../_shared/sjPortal.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
const GAP_MS = 6 * 24 * 3600e3;
const BATCH = 40;

type Watch = {
  id: string;
  seen_at: string | null;
  address_key: string;
  street: string;
  zip: string;
  email: string | null;
  permits: SnapPermit[] | null;
  mailed: string[] | null;
  stop_token: string;
  emails_sent: number | null;
};

Deno.serve(async () => {
  if (!emailReady()) return json({ ok: false, error: "email_off" });
  const url = Deno.env.get("SUPABASE_URL")!;
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const db = createClient(url, key);
  const due = new Date(Date.now() - GAP_MS).toISOString();
  const { data, error } = await db
    .from("home_watch")
    .select(
      "id, seen_at, address_key, street, zip, email, permits, mailed, stop_token, emails_sent",
    )
    .eq("notify", true)
    .not("email", "is", null)
    .or(`checked_at.is.null,checked_at.lt.${due}`)
    .order("checked_at", { ascending: true, nullsFirst: true })
    .limit(BATCH);
  if (error) return json({ ok: false, error: error.message }, 500);

  const app = appUrl();
  const tally = { homes: 0, emailed: 0, quiet: 0, failed: 0 };
  // Two owners of one home: one city search.
  const read = new Map<string, SnapPermit[] | null>();
  // One at a time: the city allows one search at a time.
  for (const w of (data ?? []) as Watch[]) {
    if (!read.has(w.address_key)) {
      const res = await fetch(`${url}/functions/v1/city-record`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          apikey: key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ street: w.street, zip: w.zip }),
      }).catch(() => null);
      const rec = res ? await res.json().catch(() => null) : null;
      // Not found or no answer: never read as "nothing changed"; try again on the next run.
      read.set(
        w.address_key,
        rec?.ok && rec.found ? snapshotOf(rec.permits ?? []) : null,
      );
    }
    const now = read.get(w.address_key);
    if (!now) {
      tally.failed++;
      continue;
    }
    tally.homes++;
    const mailed = new Set(w.mailed ?? []);
    // A permit filed before their last look isn't news from the city (we read more of its file
    // now): the page shows it, the email leaves it out.
    const fresh = changesSince(w.permits ?? [], now, w.seen_at).filter(
      (c) => !(c.kind === "new" && c.earlier) && !mailed.has(changeKey(c)),
    );
    const checked = new Date().toISOString();
    if (!fresh.length) {
      tally.quiet++;
      await db
        .from("home_watch")
        .update({ checked_at: checked })
        .eq("id", w.id);
      continue;
    }
    const page = `${app}/house/history?${new URLSearchParams({ street: w.street, zip: w.zip, from: "changes" })}`;
    const sent = await sendEmail(
      w.email!,
      changesEmail({
        street: w.street,
        changes: fresh,
        page,
        stop: `${app}/house/history?stop=${w.stop_token}`,
      }),
    );
    if (!sent) {
      tally.failed++;
      continue;
    }
    tally.emailed++;
    await db
      .from("home_watch")
      .update({
        checked_at: checked,
        last_mailed_at: checked,
        mailed: [...mailed, ...fresh.map(changeKey)],
        emails_sent: (w.emails_sent ?? 0) + 1,
      })
      .eq("id", w.id);
  }
  return json({ ok: true, ...tally });
});
