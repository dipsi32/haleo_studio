// Permits still in plan review, findable by address.
//
// The city's open-data feeds list a permit only once it's issued, and the
// portal's address search doesn't list a home's permits for us. But the
// portal's permit search takes part of a number: "2026-1483" returns the up
// to 100 permits numbered 2026-148300 to 2026-148399, each with its address
// and status. index-review-permits walks those blocks slowly (one request a
// second, our own User-Agent) and keeps the ones still in review, so /watch
// can ask "Is this the permit in review?" after an address. Pure helpers here;
// tested in src/lib/reviewIndex.test.ts.

const TYPES = new Set(
  "AV AVE AVENUE ST STREET RD ROAD DR DRIVE CT COURT LN LANE WY WAY BL BLVD BOULEVARD PL PLACE CR CIR CIRCLE TR TER TERRACE PY PKWY PARKWAY HY HWY HIGHWAY SQ SQUARE LP LOOP EX EXPY EXPRESSWAY AL ALY ALLEY PZ PLZ PLAZA TL TRL TRAIL WK WALK RW ROW CM CMN COMMON CV COVE GN GLN GLEN".split(" "),
);
const DIRS = new Set(["N", "S", "E", "W", "NORTH", "SOUTH", "EAST", "WEST"]);
const UNIT = /\s(#|APT|UNIT|STE|SUITE|SPC|SPACE)\b.*$/;

/** A street name reduced to what both sides agree on: "Los Gatos-Almaden Rd" and "LOS GATOS-ALMADEN" → "LOS GATOS ALMADEN". */
export const streetKey = (name: string): string => {
  const words = ` ${name.toUpperCase()}`.replace(UNIT, "").replace(/[^A-Z0-9 ]+/g, " ").trim().split(/\s+/).filter(Boolean);
  if (words.length > 1 && DIRS.has(words[0])) words.shift();
  if (words.length > 1 && TYPES.has(words[words.length - 1])) words.pop();
  return words.join(" ");
};

/** "1553 Ilikai Ave" → { house: "1553", key: "ILIKAI" }. Null without a house number. */
export const addressKey = (street: string): { house: string; key: string } | null => {
  const m = /^\s*(\d+)[A-Z]?\s+(.+)$/i.exec(street);
  if (!m) return null;
  const key = streetKey(m[2]);
  return key ? { house: m[1], key } : null;
};

/** Filed, in review, or reviewed and waiting on fees: not issued, not done, not cancelled. */
export const inReview = (status: string): boolean =>
  /intake|review|ready to issue|fees due|^new$|in process|planning phase|tech rev/i.test(status) && !/issued|inspection|final|cancel|expired|withdrawn|void|closed/i.test(status);

export type ReviewRow = {
  permit_number: string;
  prefix: string;
  folder_rsn: string;
  house_number: string;
  street_key: string;
  street: string;
  zip5: string | null;
  what: string | null;
  status: string;
  filed: string | null;
};

const iso = (v: unknown) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(String(v ?? ""));
  return m ? `${m[3]}-${m[1]}-${m[2]}` : null;
};
const titled = (s: string) => s.toLowerCase().replace(/\b([a-z])/g, (c) => c.toUpperCase());

/** One record from the portal's permit search → a row worth keeping, or null (issued, done, no address). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the city's JSON is untyped; every field is read defensively.
export const reviewRow = (r: any, year: number, prefix: string): ReviewRow | null => {
  const f = r?.folder ?? {};
  const status = String(r?.validStatus?.description ?? "").trim();
  const seq = String(f.sequence ?? "").trim();
  const type = String(f.type ?? "").trim().toUpperCase();
  if (!f.rsn || !/^\d{3,7}$/.test(seq) || !/^[A-Z]{2}$/.test(type) || !inReview(status) || f.issueDate) return null;
  const a = r?.property?.address ?? {};
  const house = String(a.houseNumber ?? "").trim();
  const name = String(a.street ?? "").trim();
  const key = streetKey(name);
  if (!/^\d+$/.test(house) || !key) return null;
  return {
    permit_number: `${year}-${seq}-${type}`,
    prefix,
    folder_rsn: String(f.rsn),
    house_number: house,
    street_key: key,
    street: titled([house, name, String(a.streetType ?? "").trim()].filter(Boolean).join(" ")),
    zip5: /^\d{5}/.exec(String(a.zipcode ?? ""))?.[0] ?? null,
    what: String(r?.validSub?.description || r?.validFolder?.description || "").trim() || null,
    status,
    filed: iso(f.inDate),
  };
};

/** Where a permit in review stands, as a friend would say it. */
export const reviewWordsFor = (status: string): string =>
  /intake|^new$/i.test(status) ? "just filed"
  : /ready to issue/i.test(status) ? "ready to issue"
  : /fees due/i.test(status) ? "reviewed, with fees due"
  : /planning/i.test(status) ? "in planning review"
  : "in plan review";

/** The blocks of a year's numbers: "2026-148" covers 148000–148999, "2026-1483" covers 148300–148399. */
export const childPrefixes = (prefix: string): string[] => Array.from({ length: 10 }, (_, i) => `${prefix}${i}`);
export const seedPrefixes = (year: number): string[] => Array.from({ length: 250 }, (_, i) => `${year}-${String(i).padStart(3, "0")}`);

export type Prefix = { prefix: string; year: number; rows: number | null; in_review: number; newest: string | null; checked_at: string | null };

const HOUR = 3600e3;
const DAY = 24 * HOUR;

/**
 * Which blocks to read this run, most needed first, and which new blocks to
 * add (the ones just past the newest this year, where new filings land).
 */
export const pickDue = (prefixes: Prefix[], now: Date, budget: number): { due: Prefix[]; add: Prefix[] } => {
  const year = now.getUTCFullYear();
  const age = (p: Prefix) => (p.checked_at ? now.getTime() - new Date(p.checked_at).getTime() : Infinity);
  const yearAgo = new Date(now.getTime() - 365 * DAY).toISOString().slice(0, 10);
  const fine = (p: Prefix) => p.prefix.length === 9;
  const top = prefixes.filter((p) => fine(p) && (p.rows ?? 0) > 0 && p.year === year).map((p) => p.prefix).sort().pop();
  const frontier = new Set<string>();
  if (top) for (let i = 0; i <= 2; i++) frontier.add(`${year}-${String(Number(top.slice(5)) + i).padStart(4, "0")}`);
  const known = new Set(prefixes.map((p) => p.prefix));
  const add: Prefix[] = [...frontier].filter((f) => !known.has(f)).map((prefix) => ({ prefix, year, rows: null, in_review: 0, newest: null, checked_at: null }));
  const all = [...prefixes, ...add];
  const oldestFirst = (a: Prefix, b: Prefix) => age(b) - age(a);
  const seen = new Set<string>();
  const due = [
    all.filter((p) => !p.checked_at && !fine(p)),
    all.filter((p) => !p.checked_at && fine(p)),
    all.filter((p) => frontier.has(p.prefix) && !!p.checked_at && age(p) > HOUR),
    all.filter((p) => !!p.checked_at && p.rows === null && age(p) > DAY),
    all.filter((p) => fine(p) && p.in_review > 0 && age(p) > 3 * DAY).sort(oldestFirst),
    all.filter((p) => fine(p) && (p.rows ?? 0) > 0 && !p.in_review && !(p.newest && p.newest < yearAgo) && age(p) > 14 * DAY).sort(oldestFirst),
  ]
    .flat()
    .filter((p) => (seen.has(p.prefix) ? false : (seen.add(p.prefix), true)))
    .slice(0, budget);
  return { due, add };
};
