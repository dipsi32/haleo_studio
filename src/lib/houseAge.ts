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
    check: "Curling or missing shingles, seen from the street, mean it's wearing out.",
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
    check: "The date's on a sticker on the tank.",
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
    check: "The date's on a label inside the furnace door.",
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
    check: "Older brands like Federal Pacific and Zinsco are worth an electrician's look.",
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

const kwOf = (phrase: string | null): number | null => {
  const m = phrase?.match(/(\d+(?:\.\d+)?)\s*kW/i);
  const n = m ? Number(m[1]) : NaN;
  return n > 0 && n < 100 ? n : null;
};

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
  /** Life left, 0 to 1, against the top of the typical range. Null when we can't date it. */
  left: number | null;
  /** A solar system's size, when the permit names it ("7.2 kW rooftop solar"). */
  kw: number | null;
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
        left: null,
        kw: null,
        line: since ? `No permit on file since ${since}` : "No permit on file",
        next:
          part.key === "water-heater"
            ? `Often swapped without a permit, so it may be newer than the file shows. ${part.check}`
            : `Maybe replaced without a permit, maybe never: the file can't say. ${part.check}`,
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
          : `${typical}. No replacing it for about ${yrs(lo - age)}.`;
    const what = scopeParts(r).find((p) => part.match(p.phrase))?.phrase ?? null;
    parts.push({ part, life: [lo, hi], lifeNote: special ? null : part.lifeNote ?? null, status, year: r.year, age, permit: r.permit, noFinal: isLoose(r), what: what && what.toLowerCase() !== part.name.toLowerCase() ? what : null, line, next, left: Math.max(0, Math.min(1, 1 - age / hi)), kw: kwOf(what) });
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

/* ── The service sticker: the one tune-up worth doing, whatever the age ──────────────────
   Like the oil-change sticker on a windshield: what, and when. Where a payoff can be put in
   numbers, the numbers come with their math and their source, and say "about". */

export type Tuneup = {
  /** "Clean the panels" */
  title: string;
  /** "Once a year, after the dry season" */
  when: string;
  /** Why it pays, in plain words. */
  why: string;
  /** The payoff, when it can be put in numbers. */
  gain: { big: string; small: string | null; math: string } | null;
  /** One more true thing worth knowing, when there is one. */
  extra: string | null;
  /** Where the numbers or the advice come from. */
  source: string;
};

/** About how much a kW of rooftop solar makes in a year in San José (kWh). Conservative for a real roof. */
export const SJ_KWH_PER_KW = 1450;
/** What a dry California summer's dust typically costs a panel, low to high. */
export const SOILING: [number, number] = [0.03, 0.05];
/** PG&E's residential rate, roughly, in dollars per kWh. Exports under the post-2023 rules earn far less. */
export const PGE_RATE = 0.4;
/** How fast panels fade with age, per year (NREL's long-run median). */
export const FADE = 0.005;

const round10 = (n: number) => Math.round(n / 10) * 10;
const num = (n: number) => round10(n).toLocaleString("en-US");

export function tuneupFor(a: Aged): Tuneup | null {
  switch (a.part.key) {
    case "solar": {
      let gain: Tuneup["gain"] = null;
      if (a.kw) {
        const made = a.kw * SJ_KWH_PER_KW;
        const [lo, hi] = SOILING.map((f) => made * f);
        // Before the 2023 rules, exported power was credited at about the retail rate; after, far less, so no dollar figure.
        const retail = a.year !== null && a.year < 2023;
        gain = {
          big: `About ${num(lo)}–${num(hi)} kWh a year back`,
          small: retail ? `Roughly $${num(lo * PGE_RATE)}–$${num(hi * PGE_RATE)} a year at PG&E's ~40¢ a kWh` : null,
          math: `${a.kw} kW × about ${SJ_KWH_PER_KW.toLocaleString("en-US")} kWh per kW a year in San José × 3–5% lost to a dry summer's dust`,
        };
      }
      const faded = a.age !== null && a.age >= 3 ? Math.round(a.age * FADE * 100) : 0;
      return {
        title: "Clean the panels",
        when: "Once a year, after the dry season",
        why: "Dust, pollen and bird droppings build up over a rainless summer and block light. It's roof work, so most people hire it out.",
        gain,
        extra:
          a.age !== null && a.age >= 10
            ? `Panels also fade about half a percent a year, so yours make about ${faded}% less than new; cleaning can't fix that part. At ${a.age} years, have the inverter checked too: it usually wears out well before the panels.`
            : faded
              ? `Panels also fade about half a percent a year, so yours make about ${faded}% less than new. Cleaning fixes the dust, not that part.`
              : null,
        source: "Our estimate, from typical San José sun, California studies of dust on panels, and NREL's research on how panels age",
      };
    }
    case "water-heater":
      return {
        title: "Flush the tank",
        when: "Once a year",
        why: "Sediment settles at the bottom and the burner has to heat through it, so it works harder and wears out sooner.",
        gain: null,
        extra:
          a.status === "past"
            ? "On a tank this old, a flush can stir up a leak. Ask a plumber whether it's worth it, or time to replace."
            : "Water heating is about a fifth of a home's energy use, so a tank that works harder shows up on the bill.",
        source: "U.S. Department of Energy",
      };
    case "cooling":
      return {
        title: "Swap the filter, book a tune-up",
        when: "Filter every 1–3 months, tune-up every spring",
        why: "A clogged filter makes the system push air through a wall of dust.",
        gain: { big: "5–15% less energy", small: "from a clean filter alone", math: "The U.S. Department of Energy's figure for replacing a dirty, clogged air conditioner filter" },
        extra: null,
        source: "U.S. Department of Energy",
      };
    case "furnace":
      return {
        title: "Swap the filter, book a tune-up",
        when: "Filter every 1–3 months, tune-up every fall",
        why: "A clogged filter makes the blower work harder. A tune-up also checks the burner and the carbon monoxide safety parts before the cold sets in.",
        gain: null,
        extra: null,
        source: "U.S. Department of Energy",
      };
    case "roof":
      return {
        title: "Clear the gutters, check the flashing",
        when: "Every fall, before the rains",
        why: "Clogged gutters back water up under the roof's edge, and the metal around vents and chimneys is where small leaks start.",
        gain: null,
        extra: null,
        source: "Our inference",
      };
    case "panel":
      return {
        title: "Check it has room for what's next",
        when: "Before an EV charger, heat pump or induction stove",
        why: "An electrician's load calculation tells you whether your panel can take it, or needs an upgrade first. Better to know before you buy the car.",
        gain: null,
        extra: null,
        source: "Our inference",
      };
    case "battery":
      return {
        title: "Check how much it still holds",
        when: "Once a year, in its app",
        why: "Batteries slowly lose capacity. Most warranties promise a set share for about 10 years, so if yours has slipped below it, the warranty may cover it.",
        gain: null,
        extra: null,
        source: "Our inference",
      };
    default:
      return null;
  }
}
