// address-suggest: every San José address with one house number, from the
// city's own permit portal (permits.sanjoseca.gov), for the address box's
// suggestions. The app asks once per number and narrows by street itself
// (_shared/addressSuggest.ts matchSuggestions), so typing stays instant.
//
// Input:  { number: "1532" }
// Output: { ok, addresses: [{ street: "1532 Cherry Ave", zip: "95125" }, ...] }
//
// Addresses only: no owners, no parcel details. Public, like the city's search.
import { portalSuggestions, type AddressSuggestion } from "../_shared/addressSuggest.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const API = "https://permits.sanjoseca.gov/api/public-portal";
const PAGE = 500;

// Addresses barely change: keep each number's list for a day while this instance lives.
const cache = new Map<string, { at: number; addresses: AddressSuggestion[] }>();
const DAY = 24 * 3600 * 1000;

const page = async (num: string, offset: number) => {
  const res = await fetch(`${API}/property/search?offset=${offset}&limit=${PAGE}&houseNumber=${encodeURIComponent(num)}`, {
    headers: { Accept: "application/json", "User-Agent": "Haleo/1.0 (homeowner permit lookup; https://haleo.studio)" },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`portal ${res.status}`);
  const body = await res.json();
  return { records: (body?.data?.records ?? []) as unknown[], total: Number(body?.data?.total ?? 0) };
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const body = await req.json().catch(() => ({}));
    const num = String(body?.number ?? "").trim();
    if (!/^\d{1,6}$/.test(num)) return json({ ok: false, error: "Send a house number." }, 400);

    const hit = cache.get(num);
    if (hit && Date.now() - hit.at < DAY) return json({ ok: true, addresses: hit.addresses });

    const first = await page(num, 0);
    // A short number ("1", "100") has many addresses: read up to three pages, in parallel.
    const more = await Promise.all(
      [PAGE, PAGE * 2].filter((o) => o < first.total).map((o) => page(num, o).then((p) => p.records).catch(() => [])),
    );
    const addresses = portalSuggestions([...first.records, ...more.flat()] as Parameters<typeof portalSuggestions>[0]);
    if (cache.size > 2000) cache.clear();
    cache.set(num, { at: Date.now(), addresses });
    return json({ ok: true, addresses });
  } catch (e) {
    console.warn("address-suggest", e);
    // No suggestions is fine: they can still type the address.
    return json({ ok: false, addresses: [] });
  }
});
