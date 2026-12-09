// Address suggestions from San José's own address list (the city's permit
// portal, permits.sanjoseca.gov): type "1532 Ch" and pick "1532 Cherry Ave,
// 95125". The portal finds every address with a house number, so the app asks
// once per number (address-suggest) and narrows by street as they type.
// Picking one gives the exact address the city files the record under.
// Pure: no network. Shared by the edge function and the app.

export type AddressSuggestion = {
  /** "1532 Cherry Ave", the way the rest of the app reads a street. */
  street: string;
  /** Five digits, or "" when the city's list has none for it. */
  zip: string;
};

// The portal's street types ("AV") said the way people write them ("Ave").
const TYPE: Record<string, string> = {
  AV: "Ave", ST: "St", DR: "Dr", RD: "Rd", LN: "Ln", CT: "Ct", WY: "Way", BL: "Blvd", PL: "Pl", CR: "Cir",
  TR: "Ter", PY: "Pkwy", LP: "Loop", SQ: "Sq", HY: "Hwy", EX: "Expy", AL: "Aly", WK: "Walk", RW: "Row",
};

const title = (s: string) => s.toLowerCase().replace(/(^|[\s'-])([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase());

type PortalRecord = {
  address?: { houseNumber?: string | null; street?: string | null; streetType?: string | null; streetPrefix?: string | null; zipcode?: string | null } | null;
  status?: string | null;
};

/** The portal's property records for one house number → one suggestion per address (units folded in). */
export function portalSuggestions(records: PortalRecord[]): AddressSuggestion[] {
  const seen = new Set<string>();
  const out: AddressSuggestion[] = [];
  for (const r of records) {
    const a = r?.address;
    const num = String(a?.houseNumber ?? "").trim();
    const name = String(a?.street ?? "").trim();
    if (!/^\d+$/.test(num) || !name) continue;
    if (r.status && !/^\s*active\s*$/i.test(r.status)) continue;
    const pre = String(a?.streetPrefix ?? "").trim().toUpperCase();
    const type = String(a?.streetType ?? "").trim().toUpperCase();
    const street = [num, /^[NSEW]$/.test(pre) ? pre : "", title(name), type ? TYPE[type] ?? title(type) : ""].filter(Boolean).join(" ");
    const zip = String(a?.zipcode ?? "").trim().slice(0, 5);
    const key = `${street.toLowerCase()}|${/^\d{5}$/.test(zip) ? zip : ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ street, zip: /^\d{5}$/.test(zip) ? zip : "" });
  }
  // The same street with and without a ZIP: keep the one with it.
  const withZip = new Set(out.filter((s) => s.zip).map((s) => s.street.toLowerCase()));
  return out.filter((s) => s.zip || !withZip.has(s.street.toLowerCase()));
}

/** The house number they've typed, once it's clearly a number ("1532 C" → "1532"; "15" → null until a space or letter follows). */
export function typedNumber(typed: string): string | null {
  return typed.match(/^\s*(\d{1,6})[a-z]?\s/i)?.[1] ?? null;
}

const words = (s: string) => s.toLowerCase().replace(/[.,#']/g, " ").split(/\s+/).filter(Boolean);

/**
 * The suggestions that fit what they've typed after the number, best first:
 * the street name starts with it ("1532 cher" → Cherry Ave), then any word of
 * it does ("1532 fran" → St Francis Dr). Nothing until a letter is typed.
 */
export function matchSuggestions(list: AddressSuggestion[], typed: string, limit = 6): AddressSuggestion[] {
  const num = typedNumber(typed);
  if (!num) return [];
  const rest = words(typed.replace(/^\s*\d+[a-z]?\s*/i, ""));
  if (!rest.length) return [];
  const scored: { s: AddressSuggestion; score: number }[] = [];
  for (const s of list) {
    const w = words(s.street);
    if (w[0] !== num) continue;
    const name = w.slice(1);
    const joined = name.join(" ");
    const typedJoined = rest.join(" ");
    let score = -1;
    if (joined.startsWith(typedJoined)) score = 0;
    else if (name.length > 1 && name.slice(1).join(" ").startsWith(typedJoined)) score = 1;
    else if (rest.every((t) => name.some((x) => x.startsWith(t)))) score = 2;
    if (score >= 0) scored.push({ s, score });
  }
  return scored
    .sort((a, b) => a.score - b.score || a.s.street.localeCompare(b.s.street) || a.s.zip.localeCompare(b.s.zip))
    .slice(0, limit)
    .map((x) => x.s);
}
