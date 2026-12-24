// block-feed: Around the Block's data. What's being built in one San José ZIP right
// now, from the city's open permit feeds (active, and under inspection), plus the
// neighborhood's news: what's proposed (planning permits) and the biggest jobs.
//
//   POST { zip: "95124" }  →  { ok, zip, fetchedAt, items: BlockItem[], news: NewsItem[] }
//
// Public (verify_jwt = false): it reads only public records and returns no people.
// Owner and applicant names never leave this function; contractors only as a
// business name (_shared/blockFeed.ts). One read per ZIP every six hours, kept in
// public.block_feeds, so a busy street doesn't hammer the city's portal. If the
// city is slow or says "a search is already running", the last saved copy answers.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { buildFeed, buildNews, type BigRow, type FeedRow, type PlanningRow } from "../_shared/blockFeed.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const SEARCH = "https://data.sanjoseca.gov/api/3/action/datastore_search";
const ACTIVE = "761b7ae8-3be1-4ad6-923d-c7af6404a904";
const INSPECTING = "89ccdad9-7309-4826-a5f3-2fcf1fcb20fa";
// Planning permits: what's being proposed (the last 30 days, and 60 to 180 days back).
const PLANNING = ["711a7de0-217c-4bd7-98b9-e1b1d02ea187", "a6df12fb-ca4b-49e8-8cde-d444b112877b"];
const UA = "Haleo/1.0 (neighborhood permit feed; https://haleo.studio)";
const FRESH_MS = 6 * 3600e3;
const PAGE = 1000;

/** Every row of one feed that mentions the ZIP, a page at a time. The city allows one search at a time, so wait and retry once. */
async function rows<T = FeedRow>(resource: string, zip: string): Promise<T[]> {
  const out: T[] = [];
  for (let offset = 0; offset < 5000; offset += PAGE) {
    const url = `${SEARCH}?${new URLSearchParams({ resource_id: resource, q: zip, limit: String(PAGE), offset: String(offset) })}`;
    let body: { success?: boolean; result?: { records?: T[]; total?: number } } | null = null;
    for (let attempt = 0; attempt < 3 && !body?.success; attempt++) {
      if (attempt) await new Promise((r) => setTimeout(r, 4000 * attempt));
      const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(40000) }).catch(() => null);
      body = res ? await res.json().catch(() => null) : null;
    }
    if (!body?.success) throw new Error("city_feed_unavailable");
    const page = body.result?.records ?? [];
    out.push(...page);
    if (page.length < PAGE || out.length >= (body.result?.total ?? 0)) break;
  }
  return out;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ ok: false, error: "post_only" }, 405);
  const { zip } = await req.json().catch(() => ({}));
  if (typeof zip !== "string" || !/^95[01]\d{2}$/.test(zip.trim())) return json({ ok: false, error: "san_jose_zip_only" }, 400);
  const z = zip.trim();
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  const { data: saved } = await db.from("block_feeds").select("items, news, fetched_at").eq("zip", z).maybeSingle();
  // A copy saved before the news existed (news null) is read again.
  if (saved?.news && Date.now() - new Date(saved.fetched_at).getTime() < FRESH_MS)
    return json({ ok: true, zip: z, fetchedAt: saved.fetched_at, items: saved.items, news: saved.news });

  try {
    // One at a time: the city refuses a second search while one is running.
    const active = await rows<BigRow>(ACTIVE, z);
    const inspecting = await rows<BigRow>(INSPECTING, z);
    const items = buildFeed(active, inspecting, z);
    // Planning news is extra: if the city balks here, the permits still answer.
    const planning: PlanningRow[] = [];
    for (const id of PLANNING) planning.push(...(await rows<PlanningRow>(id, z).catch(() => [])));
    const news = buildNews([...active, ...inspecting], planning, z);
    const fetchedAt = new Date().toISOString();
    await db.from("block_feeds").upsert({ zip: z, items, news, fetched_at: fetchedAt }, { onConflict: "zip" });
    return json({ ok: true, zip: z, fetchedAt, items, news });
  } catch (e) {
    console.warn("block-feed", z, e instanceof Error ? e.message : e);
    if (saved) return json({ ok: true, zip: z, fetchedAt: saved.fetched_at, items: saved.items, news: saved.news ?? [], stale: true });
    return json({ ok: false, error: "city_slow" }, 503);
  }
});
