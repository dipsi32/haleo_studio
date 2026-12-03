// Who works in your area: every contractor with permitted work in the ZIP,
// what kind of work, and the streets they've worked on. From San José's
// permit records (contractor_permits). Streets, never house numbers: the
// homeowner sees "worked on Lenora Ave", not a neighbor's address.
// Pure; tested in areaContractors.test.ts. Loaded by useAreaContractors.ts.
import { workKind } from "./houseReport";

export type AreaPermit = {
  contractor_id: string | null;
  address: string | null;
  work_type: string | null;
  description: string | null;
  issued_date: string | null;
};

export type AreaCrew = {
  id: string;
  name: string;
  count: number;
  lastYear: number;
  latest: string | null;
  kinds: string[];
  /** Permits per kind of work ("Kitchen": 4), for matching a homeowner's job. */
  kindCounts: Record<string, number>;
  /** The latest permit date per kind of work ("Kitchen": "2026-09-14"), so "latest kitchen" can be said. */
  kindLatest?: Record<string, string>;
  streets: { name: string; count: number }[];
};

const SUFFIX: Record<string, string> = { av: "Ave", ave: "Ave", st: "St", dr: "Dr", rd: "Rd", ln: "Ln", ct: "Ct", wy: "Way", way: "Way", bl: "Blvd", blvd: "Blvd", pl: "Pl", cr: "Cir", cir: "Cir", pkwy: "Pkwy", ter: "Ter" };

/** "5343 LENORA AV" → "Lenora Ave". The house number never leaves this function. */
export const streetOf = (address: string | null | undefined): string | null => {
  if (!address) return null;
  const rest = address
    .trim()
    .replace(/^\d+[a-z]?(-\d+)?\s+/i, "")
    .split(/[,#]/)[0]
    // Unit numbers are as good as an address: drop them ("KIMBER CT 66", "MAIN ST APT 4B", "ELM ST UNIT 2").
    .replace(/\s+(apt|unit|ste|suite|bldg|spc|space|no)\.?\s*\S+$/i, "")
    .replace(/(\s+[a-z]?\d+[a-z]?)+$/i, "")
    // A unit letter after the street type ("SUN GLORY LN B").
    .replace(/\s+(ave?|st|dr|ln|ct|way|rd|pl|cir|blvd|ter)\s+[a-z]$/i, " $1")
    .trim();
  if (!rest || /^\d/.test(rest)) return null;
  return rest
    .toLowerCase()
    .split(/\s+/)
    .map((w) => SUFFIX[w] ?? w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
};

/** "5343 LENORA AV" → "5343 Lenora Ave": the whole address, as the public permit record has it. */
export const addressOf = (address: string | null | undefined): string | null => {
  const num = address?.trim().match(/^(\d+[a-z]?(?:-\d+)?)\s+/i)?.[1];
  const street = streetOf(address);
  return street ? (num ? `${num.toUpperCase()} ${street}` : street) : null;
};

/** "BAY BUILDERS & REMODELING" → "Bay Builders & Remodeling". */
export const tidy = (s: string) => {
  const t = s.trim();
  // City files people as "CRASE, JON R" or "Wetzel,Joe": say it the way people do, "Jon R Crase".
  const person = t.match(/^([A-Za-z'-]+(?: [A-Za-z'-]+)?),\s*([A-Za-z'-]+(?: [A-Za-z]\.?)?)$/);
  const company = /\b(inc|llc|co|corp|corporation|ltd|lp|llp|company|construction|builders?|roofing|electric|plumbing|solar)\b/i;
  const flipped = person && !company.test(t) ? `${person[2]} ${person[1]}` : t;
  return flipped === flipped.toUpperCase()
    ? flipped.toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase()).replace(/\b(Llc|Lp|Dba|Hvac)\b/g, (m) => m.toUpperCase())
    : flipped;
};

export const areaContractors = (permits: AreaPermit[], names: Map<string, string>, now = new Date()): AreaCrew[] => {
  const yearAgo = now.getTime() - 365 * 864e5;
  const by = new Map<string, AreaPermit[]>();
  for (const p of permits) {
    if (!p.contractor_id || !names.has(p.contractor_id)) continue;
    by.set(p.contractor_id, [...(by.get(p.contractor_id) ?? []), p]);
  }
  return [...by.entries()]
    .map(([id, ps]) => {
      const kinds = new Map<string, number>();
      const kindLatest: Record<string, string> = {};
      const streets = new Map<string, number>();
      for (const p of ps) {
        const k = workKind({ description: p.description, type: p.work_type });
        if (k !== "Other work") {
          kinds.set(k, (kinds.get(k) ?? 0) + 1);
          if (p.issued_date && (!kindLatest[k] || p.issued_date > kindLatest[k])) kindLatest[k] = p.issued_date;
        }
        const st = streetOf(p.address);
        if (st) streets.set(st, (streets.get(st) ?? 0) + 1);
      }
      const dates = ps.map((p) => p.issued_date).filter((d): d is string => !!d).sort();
      return {
        id,
        name: tidy(names.get(id)!),
        count: ps.length,
        lastYear: ps.filter((p) => p.issued_date && new Date(p.issued_date).getTime() >= yearAgo).length,
        latest: dates[dates.length - 1] ?? null,
        kinds: [...kinds.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k),
        kindCounts: Object.fromEntries(kinds),
        kindLatest,
        streets: [...streets.entries()].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count })),
      };
    })
    .sort((a, b) => b.count - a.count || (b.latest ?? "").localeCompare(a.latest ?? ""));
};

/** Has this crew worked on the homeowner's own street? */
export const onStreet = (crew: AreaCrew, street: string | null) => !!street && crew.streets.some((s) => s.name.toLowerCase() === street.toLowerCase());
