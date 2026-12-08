// The City of San José's permit systems, read the same way everywhere:
//   - the open-data feeds (CKAN), for finding permits by ZIP or number,
//   - the public permit portal, for a permit's own dates and every step on it.
// Public records only; nothing here needs a key.

export const SJ_FEEDS = [
  "761b7ae8-3be1-4ad6-923d-c7af6404a904", // active
  "89ccdad9-7309-4826-a5f3-2fcf1fcb20fa", // under inspection
  "df4b8461-0c7a-4d16-b85d-ff7f71c5fed5", // expired
];
const CKAN_SQL = "https://data.sanjoseca.gov/api/3/action/datastore_search_sql";
const PORTAL = "https://permits.sanjoseca.gov/api/public-portal";
const UA = "Haleo/1.0 (homeowner permit lookup; https://haleo.studio)";

// deno-lint-ignore no-explicit-any
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the city's JSON is untyped; every field is read defensively.
export const ckanSql = async (sql: string): Promise<any[]> => {
  const res = await fetch(`${CKAN_SQL}?${new URLSearchParams({ sql })}`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(45000) });
  if (!res.ok) throw new Error(`ckan ${res.status}`);
  const body = await res.json();
  if (!body?.success) throw new Error("ckan query failed");
  return body.result?.records ?? [];
};

// deno-lint-ignore no-explicit-any
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the city's JSON is untyped; every field is read defensively.
export const portal = async (path: string): Promise<any> => {
  const res = await fetch(`${PORTAL}${path}`, { headers: { Accept: "application/json", "User-Agent": UA }, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`portal ${res.status} ${path.split("?")[0]}`);
  return (await res.json())?.data?.records;
};

/** A permit's folder record and its steps (reviews, inspections, the final). */
export const permitRecord = async (folderRsn: string) => {
  const [folder, processes] = await Promise.all([portal(`/permit/folder/${encodeURIComponent(folderRsn)}`), portal(`/permit/process?folderRSN=${encodeURIComponent(folderRsn)}`)]);
  return { folder, processes: Array.isArray(processes) ? processes : [] };
};

/** The city's own page for a permit: status, each review and who has it. Public, no login. */
export const cityPage = (folderRsn: string) => `https://permits.sanjoseca.gov/public-portal/permit?folderRSN=${encodeURIComponent(folderRsn)}`;

const words = (s: unknown) =>
  String(s ?? "").trim().toLowerCase().replace(/\s+/g, " ").replace(/\b([a-z])/g, (c) => c.toUpperCase());

/**
 * Find a permit by number on the city's portal, including ones still in plan
 * review (the open-data feeds list a permit only once it's issued).
 * "2026-128256-DW" → the folder, its address and what it's for.
 */
export const findPermit = async (permit: string): Promise<{ folderRsn: string; street: string | null; zip: string | null; what: string | null } | null> => {
  const m = /^(\d{4}-\d{3,7})-([A-Z]{2})$/.exec(permit);
  if (!m) return null;
  const records = await portal(`/permit/search/${encodeURIComponent(m[1])}?offset=0&limit=10`);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the city's JSON is untyped.
  const r = (Array.isArray(records) ? records : []).find((x: any) => String(x?.folder?.type ?? "").toUpperCase() === m[2]);
  if (!r?.folder?.rsn) return null;
  const a = r.property?.address ?? {};
  const street = [a.houseNumber, a.street, a.streetType].map((x: unknown) => String(x ?? "").trim()).filter(Boolean).join(" ");
  const zip = /^\d{5}/.exec(String(a.zipcode ?? ""))?.[0] ?? null;
  return { folderRsn: String(r.folder.rsn), street: street ? words(street) : null, zip, what: r.validSub?.description || r.validFolder?.description || null };
};

/** Run `fn` over `items`, `n` at a time. */
export const pool = async <T, R>(items: T[], n: number, fn: (t: T) => Promise<R>): Promise<R[]> => {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
};

export const sendEmail = async (to: string, email: { subject: string; text: string; html: string }): Promise<boolean> => {
  const key = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("RESEND_FROM");
  if (!key || !from) return false;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], subject: email.subject, text: email.text, html: email.html }),
  });
  if (!r.ok) console.error("email failed", r.status, await r.text());
  return r.ok;
};

export const emailReady = () => !!(Deno.env.get("RESEND_API_KEY") && Deno.env.get("RESEND_FROM"));
export const appUrl = () => (Deno.env.get("PUBLIC_APP_URL") ?? "https://haleo.studio").replace(/\/$/, "");
