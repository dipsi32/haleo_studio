// send-block-digest: Around the Block's morning note.
//
// For each ZIP with confirmed subscribers, refresh the feed (block-feed keeps
// a six-hour copy), then email each subscriber only what they haven't heard:
// the talk of the ZIP, their street, and a handful of new permits nearby.
// Nothing new, no email.
//
// Called once a day by .github/workflows/block-digest.yml. Safe to call again:
// anyone written to in the last 20 hours is skipped.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { digestEmail, isEmpty, keysOf, whatsNew } from "../_shared/blockDigest.ts";
import type { BlockItem, NewsItem } from "../_shared/blockFeed.ts";
import { appUrl, emailReady, pool, sendEmail } from "../_shared/sjPortal.ts";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const GAP_MS = 20 * 3600e3;

type Sub = { id: string; token: string; email: string; street: string | null; zip: string; seen: string[] | null; emails_sent: number | null };

Deno.serve(async () => {
  if (!emailReady()) return json({ ok: false, error: "email_off" });
  const url = Deno.env.get("SUPABASE_URL")!;
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const db = createClient(url, key);
  const due = new Date(Date.now() - GAP_MS).toISOString();
  const { data: subs, error } = await db
    .from("block_subscriptions")
    .select("id, token, email, street, zip, seen, emails_sent")
    .is("stopped_at", null)
    .not("confirmed_at", "is", null)
    .or(`last_sent_at.is.null,last_sent_at.lt.${due}`)
    .limit(2000);
  if (error) return json({ ok: false, error: error.message }, 500);

  const app = appUrl();
  const tally = { zips: 0, emailed: 0, quiet: 0, failed: 0 };
  const byZip = new Map<string, Sub[]>();
  for (const s of (subs ?? []) as Sub[]) byZip.set(s.zip, [...(byZip.get(s.zip) ?? []), s]);

  // One ZIP at a time: the city allows one search at a time.
  for (const [zip, list] of byZip) {
    const res = await fetch(`${url}/functions/v1/block-feed`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, apikey: key, "Content-Type": "application/json" },
      body: JSON.stringify({ zip }),
    }).catch(() => null);
    const feed = res ? await res.json().catch(() => null) : null;
    if (!feed?.ok) {
      tally.failed += list.length;
      continue;
    }
    tally.zips++;
    const items = (feed.items ?? []) as BlockItem[];
    const news = (feed.news ?? []) as NewsItem[];
    const seenNow = keysOf(items, news);
    await pool(list, 4, async (s) => {
      const digest = whatsNew(s.seen ?? [], items, news, s.street);
      if (isEmpty(digest)) {
        tally.quiet++;
        return;
      }
      const page = `${app}/block?${new URLSearchParams({ ...(s.street ? { street: s.street } : {}), zip, from: "email" })}`;
      const sent = await sendEmail(s.email, digestEmail({ street: s.street, zip, digest, page, stop: `${app}/block?stop=${s.token}` }));
      if (!sent) {
        tally.failed++;
        return;
      }
      tally.emailed++;
      await db
        .from("block_subscriptions")
        .update({ seen: seenNow, last_sent_at: new Date().toISOString(), emails_sent: (s.emails_sent ?? 0) + 1 })
        .eq("id", s.id);
    });
  }
  return json({ ok: true, ...tally });
});
