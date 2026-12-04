// permit-timeline: how long permits of this kind took to be approved in this
// ZIP, as a list of day counts (application → issue), for the one line on /find.
//
// The open-data feeds find recent residential permits of this kind in the ZIP;
// the city's portal gives each one's application and issue dates. Read once,
// kept two weeks (permit_timelines). The sentence itself is written in the
// browser (src/lib/permitTimeline.ts), which also hides it under 20 permits.
//
// Input:  { zip: "95124", job: "kitchen" }
// Output: { ok, days: number[], since: "2024-12-03" | null }
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { appliedOf, daysBetween, TIMELINE_WORDS } from "../_shared/permitTimeline.ts";
import { isoDate } from "../_shared/permitWatch.ts";
import { ckanSql, permitRecord, pool, SJ_FEEDS } from "../_shared/sjPortal.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const KEEP_DAYS = 14;
const SAMPLE = 60;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const { zip, job } = await req.json().catch(() => ({}));
    if (!/^\d{5}$/.test(String(zip ?? ""))) return json({ ok: false, error: "zip" }, 400);
    const words = TIMELINE_WORDS[String(job ?? "")];
    if (!words) return json({ ok: true, days: [], since: null });

    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: kept } = await db.from("permit_timelines").select("days, since, computed_at").eq("zip", zip).eq("job", job).maybeSingle();
    if (kept && Date.now() - new Date(kept.computed_at).getTime() < KEEP_DAYS * 864e5) return json({ ok: true, days: kept.days, since: kept.since });

    // Residential permits (folder numbers end -RS) of this kind, issued in the last two years.
    // The words come from our own list and the ZIP is five digits, so nothing user-typed reaches the SQL.
    const like = words.map((w) => `lower("FOLDERNAME") LIKE '%${w.replace(/'/g, "''")}%'`).join(" OR ");
    const sql = SJ_FEEDS.map(
      (f) =>
        `SELECT "FOLDERRSN", to_date("ISSUEDATE",'MM/DD/YYYY') AS issued FROM "${f}" WHERE "gx_location" LIKE '%CA ${zip}%' AND "FOLDERNUMBER" LIKE '%-RS' AND (${like}) AND to_date("ISSUEDATE",'MM/DD/YYYY') >= current_date - 730`,
    ).join(" UNION ") + ` ORDER BY issued DESC LIMIT ${SAMPLE}`;
    const rows = await ckanSql(sql);
    const rsns = [...new Set(rows.map((r) => String(r.FOLDERRSN)).filter(Boolean))];

    const days = (
      await pool(rsns, 8, async (rsn) => {
        try {
          const { folder, processes } = await permitRecord(rsn);
          const issued = isoDate(folder?.folder?.issueDate);
          const applied = appliedOf(isoDate(folder?.folder?.inDate), processes.map((p) => isoDate(p?.startDate)), issued);
          return daysBetween(applied, issued);
        } catch {
          return null;
        }
      })
    ).filter((d): d is number => d !== null);
    const since = rows.length ? String(rows[rows.length - 1].issued ?? "").slice(0, 10) || null : null;

    await db.from("permit_timelines").upsert({ zip, job, days, since, computed_at: new Date().toISOString() });
    return json({ ok: true, days, since });
  } catch (e) {
    console.error("permit-timeline", e);
    return json({ ok: false, error: "unavailable" }, 200);
  }
});
