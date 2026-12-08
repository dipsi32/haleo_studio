// index-review-permits: keep sj_review_permits (permits still in plan review,
// by address) fresh from the city's permit search. Scheduled from
// .github/workflows/permit-watch.yml. See _shared/reviewIndex.ts.
//
// Polite by design: one request at a time, a second apart, our own
// User-Agent, at most `budget` requests a run (default 40), and only blocks
// that are due:
//   1. blocks never read (a new year starts with 250 thousand-number blocks;
//      the ones with permits split into ten hundred-number blocks),
//   2. the newest blocks of this year, hourly, for new filings,
//   3. blocks holding permits in review, every three days,
//   4. everything else from the last year, every two weeks,
//   5. a read that failed, a day later.
// Blocks whose newest permit is over a year old are left alone.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { childPrefixes, pickDue, reviewRow, seedPrefixes, type Prefix } from "../_shared/reviewIndex.ts";
import { portal } from "../_shared/sjPortal.ts";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

Deno.serve(async (req) => {
  const body = await req.json().catch(() => ({}));
  const budget = Math.max(1, Math.min(60, Number(body.budget) || 40));
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const now = new Date();
  const year = now.getUTCFullYear();

  // A year we haven't started on: its thousand-number blocks.
  for (const y of [year - 1, year]) {
    const { count } = await db.from("sj_permit_prefixes").select("prefix", { count: "exact", head: true }).eq("year", y);
    if (!count) await db.from("sj_permit_prefixes").upsert(seedPrefixes(y).map((prefix) => ({ prefix, year: y })), { onConflict: "prefix", ignoreDuplicates: true });
  }
  await db.from("sj_permit_prefixes").delete().lt("year", year - 1);

  const { data: all, error } = await db.from("sj_permit_prefixes").select("prefix, year, rows, in_review, newest, checked_at");
  if (error) return json({ ok: false, error: error.message }, 500);
  const { due, add } = pickDue((all ?? []) as Prefix[], now, budget);
  if (add.length) await db.from("sj_permit_prefixes").upsert(add.map(({ prefix, year }) => ({ prefix, year })), { onConflict: "prefix", ignoreDuplicates: true });

  const tally = { read: 0, kept: 0, failed: 0 };
  for (const p of due) {
    if (tally.read + tally.failed) await sleep(1000);
    try {
      const big = p.prefix.length === 8;
      const data = await portal(`/permit/search/${encodeURIComponent(p.prefix)}?offset=0&limit=${big ? 1 : 100}`);
      tally.read++;
      // portal() returns data.records; an empty block comes back as nothing at all.
      const records = Array.isArray(data) ? data : [];
      if (big) {
        // Only whether the block has permits: if so, read it a hundred at a time.
        if (records.length) await db.from("sj_permit_prefixes").upsert(childPrefixes(p.prefix).map((prefix) => ({ prefix, year: p.year })), { onConflict: "prefix", ignoreDuplicates: true });
        await db.from("sj_permit_prefixes").update({ rows: records.length, checked_at: now.toISOString() }).eq("prefix", p.prefix);
        continue;
      }
      const rows = records.map((r) => reviewRow(r, p.year, p.prefix)).filter((r): r is NonNullable<typeof r> => !!r);
      const filed = records.map((r) => /^(\d{2})\/(\d{2})\/(\d{4})/.exec(String(r?.folder?.inDate ?? ""))).filter(Boolean).map((m) => `${m![3]}-${m![1]}-${m![2]}`).sort();
      await db.from("sj_review_permits").delete().eq("prefix", p.prefix);
      if (rows.length) await db.from("sj_review_permits").upsert(rows.map((r) => ({ ...r, seen_at: now.toISOString() })), { onConflict: "permit_number" });
      await db.from("sj_permit_prefixes").update({ rows: records.length, in_review: rows.length, newest: filed[filed.length - 1] ?? null, checked_at: now.toISOString() }).eq("prefix", p.prefix);
      tally.kept += rows.length;
    } catch (e) {
      tally.failed++;
      console.error("index-review-permits", p.prefix, e);
      await db.from("sj_permit_prefixes").update({ checked_at: now.toISOString() }).eq("prefix", p.prefix);
      if (tally.failed >= 3) break;
    }
  }
  return json({ ok: true, due: due.length, ...tally });
});
