/**
 * The home history, read for the person and not the archive: what matters right now,
 * what's installed and how old it is, what's worth a look, and the next step for why
 * they came (planning a remodel, selling, just bought, a quick repair).
 *
 * Every line comes from the city's own file. Where the file is silent we say so: a
 * permit with no final sign-off is a gap in the record, not a finding about the house.
 * Pure; tested in homeTriage.test.ts. Drawn by components/house/HomeTriage.tsx.
 */
import type { RecordRow, RecordState } from "./homeRecord";

/** Before this, a permit goes in the older-history drawer, so the recent work comes first. */
export const RECENT_FROM = 2000;

export type SystemKey = "roof" | "electrical" | "hvac" | "plumbing" | "structure";
export const SYSTEMS: { key: SystemKey; title: string; trade: string }[] = [
  { key: "roof", title: "Roof & solar", trade: "roofer or solar installer" },
  { key: "electrical", title: "Electrical & EV", trade: "electrician" },
  { key: "hvac", title: "Heating & cooling", trade: "HVAC contractor" },
  { key: "plumbing", title: "Plumbing & water", trade: "plumber" },
  { key: "structure", title: "Structure & layout", trade: "general contractor" },
];

type Part = { phrase: string; system: SystemKey | null };

// The city's generic line for trade-only permits: it names every trade, so it says nothing.
const GENERIC = /^plumbing, electrical or mechanical work only/i;

/** The permit's scope in plain words, piece by piece, each tagged with the system it touches. */
export function scopeParts(r: Pick<RecordRow, "what" | "detail">): Part[] {
  const scope = r.detail.description && !GENERIC.test(r.detail.description) ? r.detail.description : "";
  const t = `${r.what} \n${scope}`.toUpperCase();
  const out: Part[] = [];
  const add = (phrase: string, system: SystemKey | null) => !out.some((p) => p.phrase === phrase) && out.push({ phrase, system });

  // The scope's own words first ("FRONT ADDITION FOR (N) FOYER"); the title alone says only "Addition".
  const addition = scope.toUpperCase().match(/\b(FRONT|REAR|SIDE|SECOND[- ]STORY)?\s*ADDITION\b(?:\s+FOR\s+\(N\)\s*([A-Z]+))?/);
  if (addition) {
    const side = addition[1] ? `${addition[1].toLowerCase()} ` : "";
    const room = addition[2] && addition[2].length > 2 ? `${addition[2].toLowerCase()} ` : "";
    add(`${side}${room}addition`, "structure");
  }
  const kitchen = /KITCHEN/.test(t);
  const bath = /(MASTER|PRIMARY)\s+BATH/.test(t) ? "primary bath" : /\bBATH(ROOM)?S?\b/.test(t) ? "bathroom" : null;
  if (kitchen && bath) add(`kitchen and ${bath} remodel`, "structure");
  else if (kitchen) add("kitchen remodel", "structure");
  else if (bath) add(`${bath} remodel`, "structure");
  if (/\bFAU\b|FURNACE/.test(t)) add(/FAU IN ATTIC|FURNACE IN (THE )?ATTIC/.test(t) ? "new furnace in the attic" : "new furnace", "hvac");
  if (/HEAT PUMP|AIR CONDITION|\bA\/C\b|CONDENSER/.test(t)) add("heat pump or air conditioning", "hvac");
  const kw = t.match(/(\d+(?:\.\d+)?)\s*KW/);
  if (/SOLAR|PHOTOVOLTAIC|\bPV\b/.test(t)) add(kw ? `${kw[1]} kW${/ROOF\s*MOUNT/.test(t) ? " rooftop" : ""} solar` : "solar panels", "roof");
  if (/BATTERY|STORAGE/.test(t) && /SOLAR|PV|BATTERY/.test(t)) add("battery storage", "electrical");
  if (/RE-?ROOF/.test(t)) add("reroof", "roof");
  if (/\bEV\b|ELECTRIC VEHICLE/.test(t)) add(/SERVICE/.test(t) ? "EV charger and electrical service" : "EV charger", "electrical");
  else if (/SERVICE UPGRADE|PANEL|SUB-?PANEL/.test(t)) add("electrical panel or service", "electrical");
  if (/WATER HEATER/.test(t)) add("water heater", "plumbing");
  if (/REPIPE|SEWER|GAS LINE/.test(t)) add("plumbing lines", "plumbing");
  if (/SEISMIC|BOLT/.test(t)) add("seismic bolting", "structure");
  if (/PORCH/.test(t)) add(/COVERED PORCH/.test(t) ? "covered porch" : "porch", "structure");
  if (/DEMO[^\n]*FIREPLACE|FIREPLACE[^\n]*(REMOVE|DEMO)/.test(t)) add("fireplace removed", "structure");
  if (/LAUNDRY/.test(t)) add("laundry room", "structure");
  if (/SKYLIGHT/.test(t)) add("skylight", "structure");
  if (/WINDOW|SLIDING DOOR/.test(t)) add("windows and doors", "structure");
  if (!out.length) {
    // Only the city's one-line name to go on: say no more than it does.
    if (/^MECHANICAL/.test(t)) add("mechanical (heating, cooling or vents) work", "hvac");
    else if (/^PLUMBING WORK/.test(t)) add("plumbing work", "plumbing");
    else if (/^ELECTRICAL WORK/.test(t)) add("electrical work", "electrical");
    else if (/ALTERATION|REMODEL|ADDITION/.test(t)) add("addition or alterations", "structure");
  }
  return out;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** One line, in plain words: "Front foyer addition, kitchen and primary bath remodel, new furnace in the attic". */
export function plainScope(r: Pick<RecordRow, "what" | "detail">, max = 3): string {
  const parts = scopeParts(r).map((p) => p.phrase);
  if (!parts.length) return cap(r.what.toLowerCase() === "building permit" ? "building permit (the city's file doesn't say for what)" : r.what);
  const shown = parts.slice(0, max);
  return cap(shown.join(", ")) + (parts.length > max ? `, plus ${parts.length - max} smaller ${parts.length - max === 1 ? "change" : "changes"}` : "");
}

/** A short name for one permit: "EV charger and electrical service", "reroof". */
export const shortName = (r: Pick<RecordRow, "what" | "detail">): string => {
  const parts = scopeParts(r);
  const built = parts.filter((p) => p.system === "structure");
  // An addition that came with a remodel is both: "front foyer addition and remodel".
  if (built.length > 1 && /addition/.test(built[0].phrase)) return `${built[0].phrase} and remodel`;
  return parts[0]?.phrase ?? r.what.toLowerCase();
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const monthYear = (iso: string | null | undefined): string | null =>
  iso && /^\d{4}-\d{2}/.test(iso) ? `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}` : null;

const LOOSE = new Set<RecordState>(["expired", "open"]);
export const isLoose = (r: Pick<RecordRow, "state">) => LOOSE.has(r.state);

/** What the city's file says about where it stands, in one short line. */
export function standing(r: RecordRow): string {
  if (r.state === "finaled") return monthYear(r.detail.finaled) ? `Signed off ${monthYear(r.detail.finaled)}` : "Signed off";
  if (r.state === "expired") return monthYear(r.detail.expires) ? `Expired ${monthYear(r.detail.expires)}, no final` : "Expired, no final";
  if (r.state === "open") return "Open over two years, no final";
  if (r.state === "in_progress") return "In progress";
  return r.stateLabel;
}

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
export const countWord = (n: number) => WORDS[n] ?? String(n);
const plural = (n: number, one: string, many = `${one}s`) => (n === 1 ? one : many);

export type Installed = { label: string; year: number | null; age: number | null; state: RecordState; standing: string; loose: boolean; permit: string | null };
export type SystemGroup = { key: SystemKey; title: string; items: Installed[] };

/** What's installed, by system, newest first, with how long ago and where each stands with the city. */
export function systemsOf(rows: RecordRow[], now = new Date()): SystemGroup[] {
  const year = now.getFullYear();
  return SYSTEMS.map(({ key, title }) => {
    const items = rows
      .filter((r) => r.state !== "cancelled")
      .flatMap((r) => {
        const parts = scopeParts(r).filter((p) => p.system === key);
        if (!parts.length) return [];
        const label = cap(parts.slice(0, 2).map((p) => p.phrase).join(", "));
        return [{ label, year: r.year, age: r.year ? year - r.year : null, state: r.state, standing: standing(r), loose: isLoose(r), permit: r.permit }];
      });
    return { key, title, items };
  }).filter((g) => g.items.length);
}

/** The systems a permit touches. */
export const systemKeys = (r: RecordRow): SystemKey[] => [...new Set(scopeParts(r).map((p) => p.system).filter((s): s is SystemKey => !!s))];

/**
 * Closing it out is trade work the owner doesn't have to plan (a reroof, an EV charger,
 * a water heater, a furnace): the kind Haleo could take to final sign-off for them.
 * Never an addition or a remodel, which can mean plans and the building inspector.
 */
/** One swap-in-place job the file names exactly: an inspector can see it all in one visit. */
const EASY = new Set(["EV charger", "EV charger and electrical service", "water heater", "new furnace", "new furnace in the attic", "heat pump or air conditioning"]);
/** Older than this and the job may have changed hands, or the city may ask for more. */
const CLOSEOUT_YEARS = 10;

export function easyCloseout(r: RecordRow, now = new Date()): boolean {
  if (!isLoose(r) || r.year === null || now.getFullYear() - r.year > CLOSEOUT_YEARS) return false;
  const parts = scopeParts(r);
  return parts.length > 0 && parts.every((p) => EASY.has(p.phrase));
}

const ago = (a: string | null, b: string | null): string | null => {
  if (!a || !b) return null;
  const months = (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + (Number(b.slice(5, 7)) - Number(a.slice(5, 7)));
  if (months === 0) return "the same month as";
  const m = Math.abs(months);
  const span = m < 12 ? `${countWord(m).toLowerCase()} ${plural(m, "month")}` : `${countWord(Math.round(m / 12)).toLowerCase()} ${plural(Math.round(m / 12), "year")}`;
  return `${span} ${months > 0 ? "after" : "before"}`;
};

/** Clues across permits worth saying out loud, each from the file's own dates. */
export function patterns(rows: RecordRow[]): string[] {
  const real = rows.filter((r) => r.state !== "cancelled");
  const roof = real.find((r) => scopeParts(r).some((p) => p.phrase === "reroof"));
  const solar = real.find((r) => scopeParts(r).some((p) => /solar/.test(p.phrase)));
  const out: string[] = [];
  if (roof && solar && (isLoose(roof) || isLoose(solar))) {
    const when = ago(solar.detail.issued ?? solar.detail.applied, roof.detail.issued ?? roof.detail.applied);
    const open = isLoose(roof) && !isLoose(solar) ? "The solar got its final sign-off; the roof never did." : isLoose(solar) && !isLoose(roof) ? "The roof got its final sign-off; the solar never did." : "Neither got a final sign-off.";
    out.push(
      `Your ${roof.year} reroof permit came ${when ?? "near"} the ${solar.year} solar permit, on the same roof. ${open} If anyone works on the roof or the panels, mention both.`,
    );
  }
  return out;
}

export type Triage = {
  /** Since 2000, never signed off: the ones worth a look. Newest first. */
  watch: RecordRow[];
  /** Since 2000, everything else: signed off, or in progress. */
  recent: RecordRow[];
  /** Before 2000: tucked away, so the recent work comes first. */
  older: RecordRow[];
  olderSpan: [number, number] | null;
  systems: SystemGroup[];
  patterns: string[];
  /** The newest signed-off work that changed the house itself. */
  big: RecordRow | null;
  headline: string;
  sub: string;
};

const bigName = (r: RecordRow) => {
  const parts = scopeParts(r).filter((p) => p.system === "structure").map((p) => p.phrase);
  if (parts.some((p) => /addition/.test(p)) && parts.length > 1) return "addition and remodel";
  return parts[0] ?? "remodel";
};

export function triage(rows: RecordRow[], now = new Date()): Triage {
  const real = rows.filter((r) => r.state !== "cancelled");
  const isRecent = (r: RecordRow) => (r.year ?? 0) >= RECENT_FROM;
  const watch = real.filter((r) => isRecent(r) && isLoose(r));
  const recent = real.filter((r) => isRecent(r) && !isLoose(r));
  const older = real.filter((r) => !isRecent(r));
  const years = older.map((r) => r.year).filter((y): y is number => !!y);
  const big = recent.find((r) => r.state === "finaled" && systemKeys(r).includes("structure")) ?? null;
  const n = watch.length;
  const allOlder = big && watch.every((w) => (w.year ?? 0) < (big.year ?? 0));
  const headline = n
    ? `${big ? `Good news: your ${big.year} ${bigName(big)} is signed off. ` : ""}${countWord(n)} ${big && allOlder ? "older " : ""}${plural(n, "permit")} never got a final sign-off.`
    : recent.length
      ? `Every permit since ${RECENT_FROM} got its final sign-off.`
      : `No permits since ${RECENT_FROM}. The file goes back to ${years.length ? Math.min(...years) : "its start"}.`;
  const sub = n ? `Here's what that means for you, and one thing to do about each.` : "Here's what's installed, and how long ago.";
  return {
    watch,
    recent,
    older,
    olderSpan: years.length ? [Math.min(...years), Math.max(...years)] : null,
    systems: systemsOf(rows, now),
    patterns: patterns(rows),
    big,
    headline,
    sub,
  };
}

/** What a missing final sign-off usually means, said once per permit, without guessing about this one. */
export const REASSURE =
  "Common, and usually paperwork: the work often got done, but nobody booked the final inspection before the permit ran out. The city's file can't tell us which happened here.";

export const tradeFor = (r: RecordRow) => SYSTEMS.find((s) => s.key === systemKeys(r)[0])?.trade ?? "contractor";

/** A note they can send as is, about one permit. */
export function permitNote(r: RecordRow, place: string): string {
  const where = r.state === "expired" && monthYear(r.detail.expires) ? `Expired ${monthYear(r.detail.expires)}` : "Still open";
  return [
    `Hi, can you check this permit at ${place} while you're here?`,
    "",
    // The whole scope, not just its first part: "New furnace, water heater".
    `${OPEN} ${r.year ?? "Year unknown"} · ${plainScope(r)}`,
    `Permit ${r.permit ?? "number not on file"} · ${where}, no final inspection`,
    "",
    "Can it be closed out?",
    SOURCE,
  ].join("\n");
}

export type Intent = "remodel" | "selling" | "bought" | "repair";
export type Zone = "watch" | "recent" | "systems" | "older";
export type Action = { label: string; kind: "copy"; text: string } | { label: string; kind: "scroll"; to: Zone } | { label: string; kind: "find" } | { label: string; kind: "download" };

export const INTENTS: { key: Intent; chip: string; why: string }[] = [
  { key: "remodel", chip: "Planning a remodel", why: "Ready for your contractor's first visit" },
  { key: "selling", chip: "Selling or refi", why: "Answers before a buyer asks" },
  { key: "bought", chip: "Just bought", why: "What to ignore, what to check" },
  { key: "repair", chip: "Quick repair", why: "What's behind the walls, by system" },
];

/* ── What to do first: only once they've said why they're here ─────────────────────────
   A missing final sign-off isn't a finding about the house, so how much one matters depends
   on what the work was and what they're about to do. The order is our read (labelled so on
   the page); each reason says only what the work was, from the city's own words. */

export type Tier = 1 | 2 | 3;

/** What to call each tier, for why they're here: an action, not a mood. */
export const TIER_LABELS: Record<Intent, Record<Tier, string>> = {
  selling: { 1: "Close out before you list", 2: "Have an answer ready", 3: "Lower priority" },
  bought: { 1: "Check first", 2: "Check this year", 3: "Lower priority" },
  remodel: { 1: "Sort out before work starts", 2: "Mention at the first visit", 3: "Lower priority" },
  repair: { 1: "Tell your tech first", 2: "Mention if it comes up", 3: "Lower priority" },
};

/** Before they've said why they're here: the order by what the work was. */
export const TIER_DEFAULT: Record<Tier, string> = { 1: "Look at these first", 2: "Worth closing out", 3: "Lower priority" };
export const tierLabels = (intent: Intent | null): Record<Tier, string> => (intent ? TIER_LABELS[intent] : TIER_DEFAULT);

/** Smaller, visible work: still worth closing out, rarely the first thing anyone asks about. */
const LIGHT = /^(porch|covered porch|skylight|windows and doors|laundry room|fireplace removed)$/;

/** What the work was, in a few plain words: the reason it's where it is in the order. */
export function whyItMatters(r: RecordRow): string {
  const parts = scopeParts(r);
  const keys = systemKeys(r);
  if (parts.some((p) => p.system === "structure" && !LIGHT.test(p.phrase))) return "It changed the house itself: rooms, walls or layout.";
  if (keys.includes("electrical")) return "Electrical work, mostly inside the walls.";
  if (parts.some((p) => p.phrase === "plumbing lines")) return "Pipes, gas or sewer lines, mostly out of sight.";
  if (keys.includes("roof")) return "On the roof, where nobody sees it day to day.";
  if (keys.includes("hvac")) return "Heating or cooling equipment.";
  if (keys.includes("plumbing")) return "Plumbing work.";
  if (parts.length) return "A smaller change you can see from inside or out.";
  return "The city's file doesn't say what the work was.";
}

/** The base order, by what the work was: the house itself and what's inside the walls first. */
export function baseTier(r: RecordRow): Tier {
  const parts = scopeParts(r);
  const keys = systemKeys(r);
  if (parts.some((p) => p.system === "structure" && !LIGHT.test(p.phrase))) return 1;
  if (keys.includes("electrical") || keys.includes("roof") || parts.some((p) => p.phrase === "plumbing lines")) return 1;
  if (keys.includes("hvac") || keys.includes("plumbing") || !parts.length) return 2;
  return 3;
}

/** Where one permit goes, for why they're here. */
export function tierFor(r: RecordRow, intent: Intent | null): Tier {
  const keys = systemKeys(r);
  const base = baseTier(r);
  if (!intent) return base;
  if (intent === "repair") {
    // A tech works on what's behind the walls: those first, whatever else the permit covered.
    if (keys.some((k) => k === "electrical" || k === "hvac" || k === "plumbing")) return 1;
    return base === 3 ? 3 : 2;
  }
  if (intent === "remodel") {
    // New work meets the old where it touches the structure or the wiring.
    if (keys.includes("structure") && base === 1) return 1;
    if (keys.includes("electrical")) return 1;
    return base === 3 ? 3 : 2;
  }
  return base;
}

export type Ranked = { r: RecordRow; tier: Tier; label: string; why: string };

/** The open permits, in the order to deal with them: tier, then newest first. */
export function ranked(t: Pick<Triage, "watch">, intent: Intent | null): Ranked[] {
  return t.watch
    .map((r) => {
      const tier = tierFor(r, intent);
      return { r, tier, label: tierLabels(intent)[tier], why: whyItMatters(r) };
    })
    .sort((a, b) => a.tier - b.tier || (b.r.year ?? 0) - (a.r.year ?? 0));
}

/** "One to close out before you list, two to have an answer ready for." */
export function rankedTitle(list: Ranked[], intent: Intent): string {
  if (!list.length)
    return intent === "selling" ? "Nothing to close out before you list." : intent === "remodel" ? "Nothing open to slow your next permit." : "Nothing open on file since 2000.";
  const by = ([1, 2, 3] as Tier[]).map((tier) => ({ tier, n: list.filter((x) => x.tier === tier).length })).filter((x) => x.n);
  const phrase = (tier: Tier, n: number) => {
    const w = countWord(n).toLowerCase();
    const L = TIER_LABELS[intent][tier];
    if (tier === 3) return `${w} lower priority`;
    // "Close out before you list" → "one to close out before you list"; "Check first" → "one to check first".
    return `${w} to ${L.charAt(0).toLowerCase()}${L.slice(1)}`;
  };
  const s = by.map((x) => phrase(x.tier, x.n)).join(", ");
  return `${s.charAt(0).toUpperCase()}${s.slice(1)}.`;
}

export type Plan = { title: string; body: string; order: Zone[]; watchTitle: string; recentTitle: string; primary: Action; secondary: Action };


/* Every note they copy or share reads in one glance: a line that says what it is, then one
   line per permit, ✓ for signed off and ○ for no final sign-off (an open circle: not closed yet). */
const DONE = "✓";
const OPEN = "○";
const SOURCE = "From the City of San José's permit records.";
const lines = (mark: string, rows: RecordRow[]) => rows.map((r) => `${mark} ${r.year ?? "—"} · ${cap(shortName(r))}`);

/** The page for why they came: the advice, the order of what follows, and the one-tap next step. */
export function planFor(intent: Intent, t: Triage, place: string, readOn: string): Plan {
  const n = t.watch.length;
  const done = t.recent.filter((r) => r.state === "finaled");
  const recentTitle = `Signed off since ${RECENT_FROM}`;
  if (intent === "remodel")
    return {
      title: n ? `Flag ${countWord(n).toLowerCase()} older ${plural(n, "permit")} before you start.` : "Nothing open to slow your next permit.",
      body: n
        ? "Open permits are public, so the city sees them when you apply for new work. Tell your contractor at the first visit, so nobody is surprised mid-project."
        : `Every permit since ${RECENT_FROM} has its final sign-off. Hand your contractor what's installed, below.`,
      order: ["watch", "recent", "systems", "older"],
      watchTitle: "Bring these up at the first visit",
      recentTitle,
      primary: {
        label: "Copy contractor permit brief",
        kind: "copy",
        text: (n
          ? [
              `Heads up on ${place}: ${countWord(n).toLowerCase()} ${plural(n, "permit")} on file ${n === 1 ? "has" : "have"} no final sign-off.`,
              "",
              ...lines(OPEN, t.watch),
              "",
              "Can we check whether any need closing out before or during the new work?",
              SOURCE,
            ]
          : [`For our project at ${place}: every permit since ${RECENT_FROM} is signed off.`, ...(done.length ? ["", ...lines(DONE, done)] : []), "", SOURCE]
        ).join("\n"),
      },
      secondary: { label: "Find contractors", kind: "find" },
    };
  if (intent === "selling")
    return {
      title: n ? `Most of the work is documented. Have answers ready for ${countWord(n).toLowerCase()}.` : "Every permit since 2000 is signed off.",
      body: n
        ? `The ${countWord(n).toLowerCase()} without a final sign-off are what a buyer's agent or inspector is most likely to ask about. Closing them out before you list takes them off the table.`
        : "That's the easy conversation. Keep the PDF handy for your agent.",
      order: ["watch", "recent", "systems", "older"],
      watchTitle: "What a buyer may ask about",
      recentTitle: "Signed-off work worth showing",
      primary: {
        label: "Copy summary for your agent",
        kind: "copy",
        text: [
          `Permits on file · ${place}`,
          `City of San José records, read ${readOn}`,
          "",
          "Signed off:",
          ...(done.length ? lines(DONE, done) : [`None since ${RECENT_FROM}`]),
          ...(n ? ["", "No final sign-off on record:", ...lines(OPEN, t.watch)] : []),
        ].join("\n"),
      },
      secondary: { label: "Download everything (PDF)", kind: "download" },
    };
  if (intent === "repair") {
    const latest = t.systems.map((g) => {
      const it = g.items[0];
      const mark = it.loose ? OPEN : it.state === "finaled" ? DONE : "·";
      return `${mark} ${g.title}: ${cap(it.label)}, ${it.year ?? "year unknown"}${it.loose ? " (no final sign-off)" : ""}`;
    });
    return {
      title: "What's behind the walls, from the city's file.",
      body: n ? "Show your tech before they start. Anything with a permit that never got a final sign-off is marked." : "Show your tech before they start: what's installed, and when.",
      order: ["systems", "watch", "recent", "older"],
      watchTitle: "Open permits",
      recentTitle,
      primary: {
        label: "Copy note for your tech",
        kind: "copy",
        text: [
          `What's installed at ${place}:`,
          "",
          ...(latest.length ? latest : [`No system work on file since ${RECENT_FROM}`]),
          "",
          "Please flag anything tied to these.",
          `${SOURCE} ${DONE} signed off, ${OPEN} no final sign-off.`,
        ].join("\n"),
      },
      secondary: { label: "See what's installed", kind: "scroll", to: "systems" },
    };
  }
  return {
    title: n ? "Paperwork gaps, not findings. Check the first ones first." : "Every permit since 2000 is signed off.",
    body: n
      ? "A missing final sign-off means the city never recorded the last inspection. The work may be fine; the file just can't say. A licensed pro can tell you in one visit."
      : "Here's what's installed, and how long ago, so you know what you've got.",
    order: ["watch", "systems", "recent", "older"],
    watchTitle: "Check first",
    recentTitle: "Signed off since 2000",
    primary: n ? { label: "Find a licensed pro to check them", kind: "find" } : { label: "See what's installed", kind: "scroll", to: "systems" },
    secondary: { label: "Download everything (PDF)", kind: "download" },
  };
}
