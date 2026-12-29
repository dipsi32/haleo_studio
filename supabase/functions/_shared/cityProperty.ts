/* eslint-disable @typescript-eslint/no-explicit-any -- the city portal's JSON is untyped; every field is read defensively. */
// Which of the city's property records are this home (city-record).
//
// The city's portal can keep several records for one address: the lot itself,
// and an "Addtl Address" for each ADU or junior ADU on it (1849 Potrero Dr has
// three). Each holds different permits, so the home's history is all of them
// together. Condo units have their own parcel and are different homes: never merged.
// Pure; tested in src/lib/cityProperty.test.ts.
const DIRECTIONS = new Set([
  "n",
  "s",
  "e",
  "w",
  "north",
  "south",
  "east",
  "west",
]);
// Street types, as people write them → the city's code. "1691 Merrill Dr" and
// "1691 Merrill Loop" are different houses in the same ZIP.
const TYPES: Record<string, string> = {
  ave: "AV",
  av: "AV",
  avenue: "AV",
  st: "ST",
  street: "ST",
  dr: "DR",
  drive: "DR",
  rd: "RD",
  road: "RD",
  ln: "LN",
  lane: "LN",
  ct: "CT",
  court: "CT",
  way: "WY",
  wy: "WY",
  blvd: "BL",
  bl: "BL",
  boulevard: "BL",
  // The city writes Circle as CL (checked against its permit data: DR AV CT WY ST RD LN CL PL BL LP EX PY SQ TR CM HY).
  pl: "PL",
  place: "PL",
  cir: "CL",
  cr: "CL",
  cl: "CL",
  circle: "CL",
  ter: "TR",
  tr: "TR",
  terrace: "TR",
  pkwy: "PY",
  py: "PY",
  parkway: "PY",
  loop: "LP",
  lp: "LP",
  sq: "SQ",
  square: "SQ",
  hwy: "HY",
  highway: "HY",
  hy: "HY",
  expy: "EX",
  ex: "EX",
  expressway: "EX",
  cm: "CM",
  cmn: "CM",
  common: "CM",
  commons: "CM",
};

/** Just the number and street: "5343 Lenora ave san jose CA 95124" → "5343 Lenora ave" (mirrors cleanStreet in src/lib/houseLookup.ts). */
const cleanStreet = (raw: string): string => {
  const looks = (x: string) => /^\s*\d+[a-z]?\s+\S+/i.test(x);
  let s = raw
    .split(",")[0]
    .replace(/[\u00a0\s]+/g, " ")
    .trim();
  const tail =
    /\s+(\d{5}(?:-\d{4})?|ca|calif|california|usa|us|san\s+jos[eé]|sanjose|sj)\.?$/i;
  for (let i = 0; i < 6; i++) {
    // The place, or an apartment or unit ("Apt 2", "Unit B", "#12"): neither is the street's name.
    const next = s
      .replace(tail, "")
      .replace(/\s+(?:(?:apt|apartment|unit|ste|suite)\.?\s*|#\s*)[\w-]+$/i, "")
      // A bare unit number after the street type: "165 Lewis Rd 11".
      .replace(
        /(\s(?:st|street|av|ave|avenue|dr|drive|rd|road|ln|lane|ct|court|wy|way|bl|blvd|cl|cir|circle|pl|place|lp|loop|py|pkwy|sq|tr|ter|cm|common|hy|hwy|ex|expy))\s+(?:\d+[a-z]?|[a-z])$/i,
        "$1",
      )
      .trim();
    if (next === s || !looks(next)) break;
    s = next;
  }
  return s;
};

/** "5343 Lenora Ave" → { num: "5343", street: "LENORA", type: "AV" } (the portal searches by the street's name alone). */
export const parseStreet = (s: string) => {
  const m = cleanStreet(s).match(/^(\d+)[a-z]?\s+(.+)$/i);
  if (!m) return null;
  const words = m[2]
    .toLowerCase()
    .replace(/[.,#]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const last = words[words.length - 1];
  const type = words.length > 1 ? (TYPES[last] ?? null) : null;
  const core = words.filter(
    (w, i) =>
      !(i === 0 && DIRECTIONS.has(w) && words.length > 1) &&
      !(i === words.length - 1 && type),
  );
  return core.length
    ? { num: m[1], street: core.join(" ").toUpperCase(), type }
    : null;
};

/** The property that is this address: same ZIP and, when they told us, the same street type. Never a near miss. */
const unitOf = (p: any) => String(p?.address?.unit ?? "").trim();
const typeOf = (p: any) =>
  String(p?.address?.streetType ?? "")
    .trim()
    .toUpperCase();
const isAdded = (p: any) =>
  /\badd(?:i)?t(?:iona)?l\.?\s+address/i.test(String(p?.description ?? ""));

export type HomeMatch = { records: any[] } | { miss: "none" | "ambiguous" };

/**
 * The records that are this home: the lot first, then the extra addresses on
 * the same parcel (its ADUs). When we can't say which home they meant, a miss
 * that says why ("none": the city has no property at this address;
 * "ambiguous": it has more than one and we won't guess). Never a near miss.
 */
export const homeRecords = (
  props: any[],
  zip: string,
  type: string | null,
): HomeMatch => {
  const inZip = props.filter(
    (p) => !zip || String(p?.address?.zipcode ?? "").startsWith(zip),
  );
  let pool = inZip.length ? inZip : props.length === 1 ? props : [];
  if (type) {
    const typed = pool.filter((p) => typeOf(p) === type);
    // A different street type is a different house: don't show its record.
    if (!typed.length && pool.some((p) => typeOf(p))) return { miss: "none" };
    if (typed.length) pool = typed;
  }
  if (!pool.length) return { miss: "none" };
  let lots = pool.filter((p) => !unitOf(p));
  // The same parcel filed twice is one home.
  const apns = new Set(lots.map((p) => String(p.apn ?? "").trim()));
  if (lots.length > 1 && apns.size === 1 && !apns.has("")) {
    const apn = [...apns][0];
    return {
      records: [
        ...lots,
        ...pool.filter(
          (p) =>
            unitOf(p) &&
            isAdded(p) &&
            (!String(p.apn ?? "").trim() || String(p.apn).trim() === apn),
        ),
      ],
    };
  }
  // Two lots share this number and street (no street type to tell them apart): don't guess.
  if (lots.length > 1) return { miss: "ambiguous" };
  if (lots.length === 0)
    return pool.length === 1 ? { records: pool } : { miss: "ambiguous" };
  const lot = lots[0];
  const apn = String(lot.apn ?? "").trim();
  // The lot's own extra addresses: marked as such by the city, on the same parcel (or none given).
  const added = pool.filter(
    (p) =>
      p !== lot &&
      unitOf(p) &&
      isAdded(p) &&
      (!String(p.apn ?? "").trim() || String(p.apn).trim() === apn),
  );
  lots = [lot, ...added];
  return { records: lots };
};
