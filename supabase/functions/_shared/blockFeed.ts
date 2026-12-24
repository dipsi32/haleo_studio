// Around the Block: what's being built near you, from San José's open permit data.
// Pure: no network, no database. The edge function (block-feed) fetches and caches;
// the app (pages/Block.tsx) draws. Shared so both read a permit the same way, and
// tested in src/lib/blockFeed.test.ts.
//
// Neighborly by construction:
//   - Home work only. Fire and damage surveys, code investigations, auto damage and
//     anything else that isn't someone improving their home is never shown.
//   - No people. Owner and applicant fields are never read into an item; a contractor
//     shows only as the business name (the city's field adds a person after two spaces).
//   - Plain words. The city's codes ("(P) WH-R", "(BE) ESS,PVSF") become "New water
//     heater", "Solar and a home battery". A code we can't read falls back to the
//     trade ("Plumbing work"), never a guess.

export type BlockKind =
  | "water-heater"
  | "roof"
  | "solar"
  | "battery"
  | "electrical"
  | "ev"
  | "heat-pump"
  | "ac"
  | "furnace"
  | "plumbing"
  | "sewer"
  | "kitchen-bath"
  | "remodel"
  | "addition"
  | "adu"
  | "new-home"
  | "seismic"
  | "foundation"
  | "demolition"
  | "other";

export type BlockItem = {
  /** The city's permit number, "2026-142062-RS". */
  permit: string;
  /** "5342 Lenora Ave". The house number and street, as the city lists it, tidied. */
  address: string;
  /** "LENORA AVE": for matching "on your street". */
  streetKey: string;
  zip: string;
  kind: BlockKind;
  /** "New water heater". */
  label: string;
  /** "Allstar Plumbing Corp", or null when the file names no business. */
  contractor: string | null;
  /** ISO date the permit was issued, or null. */
  issued: string | null;
  /** "Under inspection" or "Permit issued". */
  stage: "inspecting" | "issued";
  folderRsn: string | null;
};

/** The city's row, as the open-data feed sends it (only the fields we read). */
export type FeedRow = {
  Status?: string | null;
  gx_location?: string | null;
  CONTRACTOR?: string | null;
  FOLDERNUMBER?: string | null;
  FOLDERNAME?: string | null;
  WORKDESCRIPTION?: string | null;
  SUBTYPEDESCRIPTION?: string | null;
  PERMITAPPROVALS?: string | null;
  ISSUEDATE?: string | null;
  FINALDATE?: string | null;
  FOLDERRSN?: string | null;
};

/** Someone improving their home. Everything else (surveys, investigations, damage) stays out. */
const HOME_WORK = /^(sub-trades only|additions\/alterations|reroof|new construction|photovoltaic|stationary storage battery|brace & bolt|demolition)/i;
const HOMES = /single-family|1 & 2 family|adu|accessory dwelling|condo|townhouse|duplex/i;
const NOT_SHOWN = /survey|damage|investigation|fire|auto|septic|temp(orary)? power/i;

export const KIND_LABEL: Record<BlockKind, string> = {
  "water-heater": "New water heater",
  roof: "New roof",
  solar: "Solar panels",
  battery: "Home battery",
  electrical: "Electrical panel upgrade",
  ev: "EV charger",
  "heat-pump": "Heat pump",
  ac: "Air conditioning",
  furnace: "New furnace",
  plumbing: "Plumbing work",
  sewer: "New sewer line",
  "kitchen-bath": "Kitchen or bath refresh",
  remodel: "Remodel",
  addition: "Addition",
  adu: "Backyard home (ADU)",
  "new-home": "A new home",
  seismic: "Earthquake bolting",
  foundation: "Foundation repair",
  demolition: "Demolition",
  other: "Home improvement",
};

/** What the work is, from the city's title and work type. The first match wins, biggest work first. */
export function kindOf(name: string, work: string): { kind: BlockKind; label: string } {
  const n = ` ${name.toUpperCase()} `;
  const w = work.toLowerCase();
  const pick = (kind: BlockKind, label = KIND_LABEL[kind]) => ({ kind, label });
  if (/\bADU\b|ACCESSORY DWELLING/.test(n) || /^adu/i.test(w)) return pick("adu");
  if (w.startsWith("new construction") || /NEW (SFD|SFR|SINGLE[- ]FAMILY|HOME|RESIDENCE)/.test(n)) return pick("new-home");
  if (/REBUILD/.test(n)) return pick("addition", "A rebuild and addition");
  if (/ADDITION|ADD\/ALT|ADD\/REMODEL|\bADD\b/.test(n)) return /ALT|REMODEL/.test(n) ? pick("addition", "Addition and remodel") : pick("addition");
  if (/KITCHEN REMODEL/.test(n) && !/MINOR/.test(n)) return pick("remodel", "Kitchen remodel");
  if (/BATH(ROOM)? REMODEL/.test(n) && !/MINOR/.test(n)) return pick("remodel", "Bathroom remodel");
  if (/MINOR KITCHEN\/BATH/.test(n)) return pick("kitchen-bath");
  if (/INTERIOR (REMODEL|ALTERATION)|\bREMODEL\b|\bALTERATIONS?\b/.test(n)) return pick("remodel", "Interior remodel");
  if (/FOUNDATION/.test(n)) return pick("foundation");
  if (w.startsWith("brace & bolt") || /BRACE|BOLT|SEISMIC/.test(n)) return pick("seismic");
  if (w.startsWith("demolition") || /\bDEMO/.test(n)) return pick("demolition");
  const solar = /\bPVSF\b|\bPV\b|SOLAR|PHOTOVOLTAIC/.test(n) || w.startsWith("photovoltaic");
  const battery = /\bESS\b|BATTERY/.test(n) || /battery/.test(w);
  if (solar && battery) return pick("solar", "Solar and a home battery");
  if (solar) return pick("solar");
  if (battery) return pick("battery");
  if (w.startsWith("reroof") || /RE-?ROOF/.test(n)) return pick("roof");
  if (/\bEVCS\b|EV CHARG/.test(n)) return pick("ev");
  if (/WH-HP/.test(n)) return pick("water-heater", "Heat-pump water heater");
  if (/\bWH(-R)?\b|WATER HEATER/.test(n)) return pick("water-heater");
  const heatPump = /\bHP(ME)?\/M\b|HEAT PUMP/.test(n);
  const ac = /\bAC(-E)?\b|AIR COND/.test(n);
  const furnace = /\bFAU(-R)?\b|FURNACE/.test(n);
  if (heatPump && ac) return pick("heat-pump", "Heat pump and AC");
  if (heatPump) return pick("heat-pump");
  if (furnace && ac) return pick("furnace", "New furnace and AC");
  if (furnace) return pick("furnace");
  if (ac) return pick("ac");
  if (/SEW-R|SEWER/.test(n)) return pick("sewer");
  if (/RPIP|REPIPE/.test(n)) return pick("plumbing", "Repiping");
  if (/SC<=|SUBPNL|SERVICE (CHANGE|UPGRADE)|PANEL/.test(n)) return pick("electrical", /SUBPNL/.test(n) && !/SC<=/.test(n) ? "New electrical subpanel" : KIND_LABEL.electrical);
  if (/DUCT/.test(n)) return pick("furnace", "New ductwork");
  // Only the trade letters to go on: "(P)", "(E)", "(ME)".
  const trades = (n.match(/\(([BEPM]+)\b/)?.[1] ?? "").split("");
  if (trades.includes("P") && trades.length === 1) return pick("plumbing");
  if (trades.includes("E") && trades.length === 1) return pick("electrical", "Electrical work");
  if (trades.includes("M") && trades.length === 1) return pick("furnace", "Heating or cooling work");
  if (w.startsWith("additions/alterations")) return pick("remodel", "Remodel or addition");
  return pick("other");
}

const SMALL = new Set(["THE", "AND", "OF", "FOR", "AIR", "SUN", "ONE", "TOP", "BAY", "PRO", "ALL", "NEW", "BEN", "BIG", "RED", "SAN", "LOS", "DEL", "DE", "LA", "EL", "CO", "INC", "LLC", "DBA", "LP"]);
const titleCase = (s: string) =>
  s
    .split(" ")
    .map((w) => {
      // A short all-caps word that isn't an everyday word is likely initials: "ARS", "ABC".
      if (/^[A-Z]{2,3}$/.test(w) && !SMALL.has(w)) return w;
      return w.toLowerCase().replace(/(^|[-'/&])([a-z])/g, (_m, a: string, c: string) => a + c.toUpperCase());
    })
    .join(" ")
    .replace(/\b(Llc|Hvac|Dba|Usa|Lp)\b/g, (m) => m.toUpperCase());

const SUFFIX: Record<string, string> = { AV: "Ave", AVE: "Ave", ST: "St", DR: "Dr", CT: "Ct", LN: "Ln", WY: "Way", WAY: "Way", BL: "Blvd", BLVD: "Blvd", RD: "Rd", PL: "Pl", CR: "Cir", CIR: "Cir", TR: "Ter", TER: "Ter", PY: "Pkwy", PKWY: "Pkwy", HY: "Hwy", SQ: "Sq", LP: "Loop", AL: "Aly" };

/** "5342  LENORA AV  , SAN JOSE CA 95124-5716" → { address: "5342 Lenora Ave", streetKey: "LENORA AVE", zip: "95124" }. */
export function placeOf(loc: string): { address: string; streetKey: string; zip: string } | null {
  const [left, right = ""] = loc.split(",");
  const zip = right.match(/\b(\d{5})(?:-\d{4})?\b/)?.[1] ?? "";
  const words = left.trim().replace(/\s+/g, " ").split(" ");
  if (words.length < 2 || !/^\d+[A-Z]?$/i.test(words[0]) || !zip) return null;
  const num = words[0];
  let tail = words.slice(1);
  // A unit at the end ("CLYDELLE AV 2", "MAIN ST APT 4"): kept on the address, left off the street.
  let unit = "";
  const last = tail[tail.length - 1];
  if (tail.length > 2 && /^(\d+[A-Z]?|[A-Z])$/i.test(last)) {
    unit = ` #${last}`;
    tail = tail.slice(0, -1);
    if (/^(APT|UNIT|STE|#)$/i.test(tail[tail.length - 1])) tail = tail.slice(0, -1);
  }
  const rest = tail.map((w, i, all) => (i === all.length - 1 && SUFFIX[w.toUpperCase()] ? SUFFIX[w.toUpperCase()] : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()));
  const street = rest.join(" ");
  return { address: `${num} ${street}${unit}`, streetKey: streetKey(street), zip };
}

/** "Lenora Ave", "LENORA AV", "lenora avenue" → "LENORA AVE": one key for one street. */
export function streetKey(street: string): string {
  const LONG: Record<string, string> = { AVENUE: "AVE", AV: "AVE", STREET: "ST", DRIVE: "DR", COURT: "CT", LANE: "LN", WY: "WAY", BOULEVARD: "BLVD", BL: "BLVD", ROAD: "RD", PLACE: "PL", CIRCLE: "CIR", CR: "CIR", TERRACE: "TER", TR: "TER", PARKWAY: "PKWY", PY: "PKWY" };
  const words = street
    .toUpperCase()
    .replace(/[.,#]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .filter((w, i) => !(i === 0 && /^\d+[A-Z]?$/.test(w)));
  return words.map((w) => LONG[w] ?? SUFFIX[w]?.toUpperCase() ?? w).join(" ");
}

/** The business, never the person: "ALLSTAR PLUMBING CORP  Sergio Alvarez" → "Allstar Plumbing Corp". */
export function businessOf(raw: string | null | undefined): string | null {
  const first = (raw ?? "").split(/\s{2,}/)[0].trim();
  if (!first || /owner|builder\s*$|^n\/?a$|^none$/i.test(first)) return null;
  // A business name says so; a bare "FIRST LAST" may be a person, so it stays out.
  if (!/\b(inc|llc|corp|co|company|construction|builders?|plumbing|electric|roofing|solar|energy|hvac|heating|air|services?|group|contractors?|remodel(ing)?|homes?|design|systems?|enterprises?|ltd|lp|pros?|power|mechanical|sunrun|tesla)\b/i.test(first))
    return null;
  return titleCase(first);
}

/** "10/11/2026 12:00:00 AM" → "2026-10-11". */
export function isoDate(v: string | null | undefined): string | null {
  const m = (v ?? "").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  return m ? `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}` : null;
}

/** One feed row → an item, or null when it isn't someone's home work, or has no address in this ZIP. */
export function itemOf(row: FeedRow, zip: string, stage: BlockItem["stage"]): BlockItem | null {
  const work = (row.WORKDESCRIPTION ?? "").trim();
  const name = (row.FOLDERNAME ?? "").trim();
  if (!HOME_WORK.test(work) || NOT_SHOWN.test(name) || NOT_SHOWN.test(work)) return null;
  if (row.SUBTYPEDESCRIPTION && !HOMES.test(row.SUBTYPEDESCRIPTION)) return null;
  if (row.FINALDATE) return null;
  const place = placeOf(row.gx_location ?? "");
  if (!place || place.zip !== zip || !row.FOLDERNUMBER) return null;
  const { kind, label } = kindOf(name, work);
  return {
    permit: row.FOLDERNUMBER.trim(),
    address: place.address,
    streetKey: place.streetKey,
    zip,
    kind,
    label,
    contractor: businessOf(row.CONTRACTOR),
    issued: isoDate(row.ISSUEDATE),
    stage,
    folderRsn: row.FOLDERRSN ? String(row.FOLDERRSN).trim() : null,
  };
}

/** Both feeds → one list: under inspection wins over issued, newest first. */
export function buildFeed(active: FeedRow[], inspecting: FeedRow[], zip: string): BlockItem[] {
  const byPermit = new Map<string, BlockItem>();
  for (const r of active) {
    const it = itemOf(r, zip, "issued");
    if (it) byPermit.set(it.permit, it);
  }
  for (const r of inspecting) {
    const it = itemOf(r, zip, "inspecting");
    if (it) byPermit.set(it.permit, it);
  }
  return [...byPermit.values()].sort((a, b) => (b.issued ?? "").localeCompare(a.issued ?? "") || a.address.localeCompare(b.address));
}

// ───── The talk of the ZIP: the news a neighbor would actually pass on ─────
// From the same building feeds (the biggest projects by the value on the permit)
// and the city's planning permits (what's being proposed: developments, lot splits,
// rezonings, restaurant or bar license checks, new signs, trees coming down).
// Still no people: owner, applicant and staff fields are never read.

export type NewsKind = "big" | "development" | "lots" | "rezoning" | "restaurant" | "sign" | "trees";
export type NewsItem = {
  kind: NewsKind;
  /** "Good Samaritan parking garage" or "Something new is planned at 14200 Union Ave". */
  title: string;
  /** One plain sentence on what it is. */
  detail: string;
  /** "2333 Samaritan Dr", or null for a ZIP-wide tally (trees). */
  address: string | null;
  /** ISO date of the newest permit behind it. */
  date: string | null;
  /** Dollars on the permit(s), for "big". */
  value?: number;
};

export type PlanningRow = {
  gx_location?: string | null;
  FOLDERNUMBER?: string | null;
  FOLDERDESCRIPTION?: string | null;
  SUBDESCRIPTION?: string | null;
  WORKDESCRIPTION?: string | null;
  ISSUEDATE?: string | null;
};
export type BigRow = FeedRow & { PERMITVALUATION?: string | number | null };

/** "$37M", "$1.8M", "$850K". */
export function money(n: number): string {
  if (n >= 1e6) return `$${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, "")}M`;
  if (n >= 1e3) return `$${Math.round(n / 1e3)}K`;
  return `$${Math.round(n)}`;
}

const PLAIN_WORDS = new Set([
  "parking", "garage", "concrete", "tanks", "and", "solar", "panel", "panels", "demo", "rebuild", "new", "construction", "addition",
  "alteration", "canopies", "at", "lot", "tenant", "improvement", "for", "space", "remodel", "building", "office", "medical", "retail",
  "the", "of", "pv", "interior", "exterior", "shell", "core",
]);

/** "GOOD SAMARITAN (BEPM 80%) BALANCE-TO-COMPLETE PARKING GARAGE" → "Good Samaritan parking garage". */
export function projectTitle(name: string): string | null {
  const t = name
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b(BALANCE[- ]TO[- ]COMPLETE|FOUNDATION ONLY|PHASE \d+|SFR|RESIDENCE|NEW SPEC SPACE)\b/gi, " ")
    .replace(/^\s*\d+\s+[A-Z]+(\s+(AV|AVE|ST|DR|WY|WAY|RD|LN|CT|BL|BLVD|PL))?\b/i, " ")
    .replace(/\//g, " and ")
    .replace(/\s+/g, " ")
    .trim();
  if (t.length < 4) return null;
  // Keep a business name's capitals ("Good Samaritan", "McDonald's"), plain words lower-case.
  let business = true;
  return t
    .toLowerCase()
    .split(" ")
    .map((w) => {
      if (PLAIN_WORDS.has(w.replace(/[^a-z]/g, ""))) business = false;
      if (business) return w === "mcdonald's" ? "McDonald's" : w === "sj" ? "San José" : w.charAt(0).toUpperCase() + w.slice(1);
      if (w === "demo") return "teardown";
      if (w === "pv") return "solar";
      return w;
    })
    .join(" ");
}

const isHomeRow = (r: FeedRow) => !r.SUBTYPEDESCRIPTION || HOMES.test(r.SUBTYPEDESCRIPTION);

/** The biggest projects underway, by the value on their permits, one per address. */
export function bigProjects(rows: BigRow[], zip: string, min = 500_000, take = 3): NewsItem[] {
  const by = new Map<string, { value: number; top: BigRow; topValue: number; date: string | null; address: string }>();
  for (const r of rows) {
    const work = (r.WORKDESCRIPTION ?? "").trim();
    const name = (r.FOLDERNAME ?? "").trim();
    if (NOT_SHOWN.test(name) || NOT_SHOWN.test(work) || r.FINALDATE) continue;
    const place = placeOf(r.gx_location ?? "");
    const v = Number(r.PERMITVALUATION ?? 0);
    if (!place || place.zip !== zip || !Number.isFinite(v) || v <= 0) continue;
    const key = place.address.replace(/ #\w+$/, "");
    const cur = by.get(key) ?? { value: 0, top: r, topValue: 0, date: null, address: key };
    // The active and under-inspection feeds can both carry one permit: count it once.
    const id = r.FOLDERNUMBER ?? "";
    if (id && (cur as { ids?: Set<string> }).ids?.has(id)) continue;
    ((cur as { ids?: Set<string> }).ids ??= new Set()).add(id);
    cur.value += v;
    if (v > cur.topValue) {
      cur.top = r;
      cur.topValue = v;
    }
    const d = isoDate(r.ISSUEDATE);
    if (d && (!cur.date || d > cur.date)) cur.date = d;
    by.set(key, cur);
  }
  return [...by.values()]
    .filter((p) => p.value >= min)
    .sort((a, b) => b.value - a.value)
    .slice(0, take)
    .map((p) => {
      const home = isHomeRow(p.top);
      const named = projectTitle(p.top.FOLDERNAME ?? "");
      const sub = (p.top.SUBTYPEDESCRIPTION ?? "").trim().toLowerCase();
      // No business name in the title: say what the building is instead ("New apartment building").
      const title = home
        ? kindOf(p.top.FOLDERNAME ?? "", p.top.WORKDESCRIPTION ?? "").label
        : named && /^[A-Z]/.test(named)
          ? named
          : /new construction/i.test(p.top.WORKDESCRIPTION ?? "") && sub
            ? `New ${sub} building`
            : named
              ? named.charAt(0).toUpperCase() + named.slice(1)
              : "A big project";
      return {
        kind: "big" as const,
        title,
        detail: `The permits here add up to ${money(p.value)}, by the city's figures.`,
        address: p.address,
        date: p.date,
        value: p.value,
      };
    });
}

/** What's being proposed, from the city's planning permits. Trees become one tally. */
export function planningNews(rows: PlanningRow[], zip: string): NewsItem[] {
  const out: NewsItem[] = [];
  let trees = 0;
  let healthy = 0;
  let treeDate: string | null = null;
  const seen = new Set<string>();
  for (const r of rows) {
    const place = placeOf(r.gx_location ?? "");
    if (!place || place.zip !== zip) continue;
    const folder = (r.FOLDERDESCRIPTION ?? "").trim();
    const sub = (r.SUBDESCRIPTION ?? "").trim();
    const work = (r.WORKDESCRIPTION ?? "").trim();
    const date = isoDate(r.ISSUEDATE);
    const address = place.address.replace(/^0 /, "");
    const add = (kind: NewsKind, title: string, detail: string) => {
      const k = `${kind}|${address}`;
      if (seen.has(k)) return;
      seen.add(k);
      out.push({ kind, title, detail, address, date });
    };
    if (/^tree removal/i.test(folder)) {
      trees++;
      if (/live/i.test(sub)) healthy++;
      if (date && (!treeDate || date > treeDate)) treeDate = date;
    } else if (/^development permit/i.test(folder)) {
      const what = /mixed/i.test(work) ? "a mixed-use project" : /non-residential/i.test(work) ? "a commercial project" : /residential|single family/i.test(work) ? "new housing" : "a project";
      const how = /conditional use|special use/i.test(sub) ? "asked the city to allow a new use" : "filed plans with the city";
      add("development", `Something new is planned at ${address}`, `The owner ${how}: ${what}.`);
    } else if (/^subdivision/i.test(folder) && /tentative map|parcel map/i.test(sub)) {
      add("lots", `A lot may be split at ${address}`, "A map to divide the land into new lots was filed with the city.");
    } else if (/zoning/i.test(folder) && /pd zoning|rezon/i.test(sub)) {
      add("rezoning", `A rezoning is proposed at ${address}`, "The owner asked the city to change what can be built there.");
    } else if (/abc license/i.test(sub) && /restaurant|bar|consumption/i.test(work)) {
      add("restaurant", `A restaurant or bar may be coming to ${address}`, "Someone asked the city to confirm the spot for a liquor license.");
    } else if (/sign permit/i.test(sub)) {
      add("sign", `A new sign is going up at ${address}`, "Often the first sign of a new business.");
    }
  }
  if (trees > 0)
    out.push({
      kind: "trees",
      title: `${trees} tree${trees === 1 ? "" : "s"} cleared to come down in ${zip}`,
      detail: healthy ? `${healthy} of them healthy, the rest dead or unsuitable, by the city's permits this season.` : "All dead or unsuitable, by the city's permits this season.",
      address: null,
      date: treeDate,
    });
  return out;
}

const NEWS_ORDER: NewsKind[] = ["development", "rezoning", "lots", "restaurant", "big", "trees", "sign"];
/** The top of the page: proposals first, then the biggest jobs, trees, signs. */
export function buildNews(building: BigRow[], planning: PlanningRow[], zip: string, take = 6): NewsItem[] {
  return [...planningNews(planning, zip), ...bigProjects(building, zip)]
    .sort((a, b) => NEWS_ORDER.indexOf(a.kind) - NEWS_ORDER.indexOf(b.kind) || (b.value ?? 0) - (a.value ?? 0) || (b.date ?? "").localeCompare(a.date ?? ""))
    .slice(0, take);
}
