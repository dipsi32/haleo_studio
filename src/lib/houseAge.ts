/**
 * How old is everything? The house-age card on the home history: each part of the
 * house that wears out, the year of its last permit, and where that sits against a
 * typical lifespan, so people see what's due before it fails, and who nearby has
 * done that exact work.
 *
 * Honest, line by line:
 *  - The year is the city's (Public record): the newest permit that names the part.
 *  - The lifespan is a rule of thumb from home-inspection guides (Our inference),
 *    never a reading of this house. We say "typical", and how to check for real.
 *  - No permit on file is never "fine": it's "We can't date it", in grey, with the
 *    two-minute way to find out. Plenty of water heaters are swapped without one.
 *  - A part whose newest permit never got a final sign-off says so.
 * Pure; tested in houseAge.test.ts. Drawn by components/house/HouseAge.tsx.
 */
import type { RecordRow } from "./homeRecord";
import { isLoose, scopeParts } from "./homeTriage";
import type { AreaCrew } from "./areaContractors";
import { crewsForJob, type Job, type ProjectCrew } from "./projectCrews";

export type PartKey = "roof" | "water-heater" | "furnace" | "cooling" | "panel" | "solar" | "battery";

export type Part = {
  key: PartKey;
  /** "Water heater" */
  name: string;
  /** Typical years of life, low to high. A rule of thumb, labelled so. */
  life: [number, number];
  /** What the rule of thumb assumes, when it matters ("asphalt shingle"). */
  lifeNote?: string;
  /** Shown even with no permit on file: the parts every house has. */
  core: boolean;
  /** Who does this work: "plumber". */
  trade: string;
  /** "plumbers who've done water heaters" */
  pros: string;
  /** The city's kinds of work that count as doing this (supabase/functions/_shared/workKind.ts). */
  kinds: string[];
  /** The two-minute check they can do themselves. */
  check: string;
  /** Their words for a quote request. */
  ask: string;
  /** /find's job, when it has one for this. */
  job: "roof" | "other";
  /** Does this permit name the part? */
  match: (phrase: string) => boolean;
};

export const PARTS: Part[] = [
  {
    key: "roof",
    name: "Roof",
    life: [20, 30],
    lifeNote: "an asphalt shingle roof; tile and metal last longer",
    core: true,
    trade: "roofer",
    pros: "roofers",
    kinds: ["Roof"],
    check: "From the street: curling or missing shingles, or grit in the gutters, mean it's wearing out.",
    ask: "Replace or repair my roof",
    job: "roof",
    match: (p) => p === "reroof",
  },
  {
    key: "water-heater",
    name: "Water heater",
    life: [8, 12],
    lifeNote: "a tank water heater; tankless ones last longer",
    core: true,
    trade: "plumber",
    pros: "plumbers who've done water heaters",
    kinds: ["Water heater"],
    check: "The install date is on the sticker on the side of the tank.",
    ask: "Replace my water heater",
    job: "other",
    match: (p) => p === "water heater",
  },
  {
    key: "furnace",
    name: "Furnace",
    life: [15, 25],
    core: true,
    trade: "HVAC contractor",
    pros: "HVAC contractors",
    kinds: ["Heating and cooling"],
    check: "The date is on the label inside the furnace door, usually in the garage, attic or a hall closet.",
    ask: "Replace my furnace",
    job: "other",
    match: (p) => /^new furnace/.test(p),
  },
  {
    key: "cooling",
    name: "Heat pump or AC",
    life: [10, 15],
    core: false,
    trade: "HVAC contractor",
    pros: "HVAC contractors",
    kinds: ["Heating and cooling"],
    check: "The date is on the label of the outdoor unit.",
    ask: "Replace my heat pump or air conditioner",
    job: "other",
    match: (p) => p === "heat pump or air conditioning",
  },
  {
    key: "panel",
    name: "Electrical panel",
    life: [25, 40],
    core: true,
    trade: "electrician",
    pros: "electricians",
    kinds: ["EV charger or panel", "Electrical"],
    check: "Open the panel door. Some older brands, like Federal Pacific and Zinsco, are worth an electrician's look.",
    ask: "Upgrade my electrical panel",
    job: "other",
    match: (p) => p === "electrical panel or service" || p === "EV charger and electrical service",
  },
  {
    key: "solar",
    name: "Solar panels",
    life: [25, 30],
    core: false,
    trade: "solar installer",
    pros: "solar installers",
    kinds: ["Solar"],
    check: "Your inverter's app or display shows whether it's producing; inverters often need replacing before the panels do.",
    ask: "Service or replace my solar",
    job: "other",
    match: (p) => /solar/.test(p),
  },
  {
    key: "battery",
    name: "Home battery",
    life: [10, 15],
    core: false,
    trade: "solar installer",
    pros: "battery installers",
    kinds: ["Solar"],
    check: "The battery's app shows how much it still holds compared with new.",
    ask: "Service or replace my home battery",
    job: "other",
    match: (p) => p === "battery storage",
  },
];

/** When the permit's own words say it's a longer-lived kind: tankless, tile or metal. */
function lifeOf(part: Part, r: RecordRow): [number, number] | null {
  const t = `${r.what} ${r.detail.description ?? ""}`.toUpperCase();
  if (part.key === "water-heater" && /TANKLESS|ON[- ]DEMAND/.test(t)) return [15, 20];
  if (part.key === "roof" && /\bTILE\b|METAL|STANDING SEAM/.test(t)) return [40, 60];
  return null;
}

/** past: older than its typical life. due: inside the range, its last stretch. ok: plenty left. unknown: no permit to date it by. */
export type Status = "past" | "due" | "ok" | "unknown";

export type Aged = {
  part: Part;
  /** Typical years of life for this one: a tankless heater or a tile roof outlasts the default. */
  life: [number, number];
  /** The default range's assumption, when it was used ("a tank water heater"). */
  lifeNote: string | null;
  status: Status;
  /** Year of the newest permit that names it. */
  year: number | null;
  age: number | null;
  permit: string | null;
  /** That permit never got a final sign-off. */
  noFinal: boolean;
  /** What that permit was, in plain words: "EV charger and electrical service". */
  what: string | null;
  /** The headline for this part, in plain words. */
  line: string;
  /** What to do, or why not to worry. */
  next: string;
};

const ORDER: Status[] = ["past", "due", "unknown", "ok"];

export const STATUS_LABEL: Record<Status, string> = {
  past: "Past its typical life",
  due: "In its last stretch",
  unknown: "Can't date it",
  ok: "Plenty of life left",
};

const yrs = (n: number) => `${n} year${n === 1 ? "" : "s"}`;

/** Every part, oldest worry first: past, due, can't date, fine. */
export function houseAge(rows: RecordRow[], now = new Date()): { parts: Aged[]; since: number | null; attention: number } {
  const year = now.getFullYear();
  const real = rows.filter((r) => r.state !== "cancelled");
  const years = real.map((r) => r.year).filter((y): y is number => !!y);
  const since = years.length ? Math.min(...years) : null;

  const parts: Aged[] = [];
  for (const part of PARTS) {
    const hits = real
      .filter((r) => r.year !== null && scopeParts(r).some((p) => part.match(p.phrase)))
      .sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
    const r = hits[0];
    if (!r) {
      if (!part.core) continue;
      parts.push({
        part,
        life: part.life,
        lifeNote: null,
        status: "unknown",
        year: null,
        age: null,
        permit: null,
        noFinal: false,
        what: null,
        line: since ? `No permit on file since ${since}` : "No permit on file",
        next:
          part.key === "water-heater"
            ? `Water heaters are often swapped without a permit, so yours may be newer than the file shows. ${part.check}`
            : `It may have been replaced without a permit, or never. The city's file can't say which. ${part.check}`,
      });
      continue;
    }
    const age = Math.max(0, year - (r.year as number));
    const special = lifeOf(part, r);
    const [lo, hi] = special ?? part.life;
    const status: Status = age > hi ? "past" : age >= lo ? "due" : "ok";
    const typical = `Most last ${lo} to ${hi} years`;
    const line = age === 0 ? `New this year (${r.year})` : `${yrs(age)} old, from ${r.year}`;
    const next =
      status === "past"
        ? `${typical}, so yours is past that. Plan for it now, on your schedule, not on the day it fails.`
        : status === "due"
          ? `${typical}. Worth getting a quote now, so you're choosing, not scrambling.`
          : `${typical}. Nothing to do for about ${yrs(lo - age)}.`;
    const what = scopeParts(r).find((p) => part.match(p.phrase))?.phrase ?? null;
    parts.push({ part, life: [lo, hi], lifeNote: special ? null : part.lifeNote ?? null, status, year: r.year, age, permit: r.permit, noFinal: isLoose(r), what: what && what.toLowerCase() !== part.name.toLowerCase() ? what : null, line, next });
  }
  parts.sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || (b.age ?? -1) - (a.age ?? -1));
  return { parts, since, attention: parts.filter((p) => p.status === "past" || p.status === "due").length };
}

/** The card's headline: the answer first. */
export function ageHeadline(parts: Aged[]): string {
  const past = parts.filter((p) => p.status === "past");
  const due = parts.filter((p) => p.status === "due");
  const lead = past[0] ?? due[0];
  if (lead) {
    const n = past.length + due.length;
    const first = `Your ${lead.part.name.toLowerCase()} is ${yrs(lead.age as number)} old.`;
    return n > 1 ? `${first} ${n - 1} more ${n - 1 === 1 ? "part is" : "parts are"} getting there too.` : first;
  }
  const unknown = parts.filter((p) => p.status === "unknown");
  if (unknown.length) return `Nothing on file is past its typical life. ${unknown.length === 1 ? "One part" : `${unknown.length} parts`} we can't date from the permits.`;
  return "Everything on file has plenty of life left.";
}

/** A quote request already in their words: "Replace my water heater (16 years old, from 2010)". */
export const askFor = (a: Aged) => (a.year ? `${a.part.ask} (${a.age} years old, from ${a.year})` : a.part.ask);

/** Who in their ZIP has pulled permits for this exact work, their street first. Counts from the city, never a rating. */
export function prosFor(crews: AreaCrew[], part: Part, street: string | null, limit = 3, now = new Date()): ProjectCrew[] {
  const job: Job = { key: "other", label: part.name, kind: null, kinds: part.kinds, plural: part.pros, permits: `${part.name.toLowerCase()} permits`, ask: part.ask };
  return crewsForJob(crews, job, street, limit, now).filter((c) => c.jobPermits > 0);
}

/** "4 water heater permits in 95124 · latest Mar 2026" */
export function proLine(c: ProjectCrew, part: Part, zip: string): string {
  const what = part.key === "panel" ? "panel or electrical" : part.key === "furnace" || part.key === "cooling" ? "heating and cooling" : part.name.toLowerCase();
  const latest = c.jobLatest && /^\d{4}-\d{2}/.test(c.jobLatest) ? ` · latest ${MONTHS[Number(c.jobLatest.slice(5, 7)) - 1]} ${c.jobLatest.slice(0, 4)}` : "";
  return `${c.jobPermits} ${what} permit${c.jobPermits === 1 ? "" : "s"} in ${zip}${latest}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
