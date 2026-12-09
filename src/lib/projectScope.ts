// What the homeowner is doing, across the whole range (docs/find-flow.md):
//
//   the whole home  → "I'd love my whole home redone, down to the studs."
//   a few rooms     → "I'd love my kitchen to feel more open, and my bathroom
//                      like a spa." Each room keeps its own goal; up to three.
//   one big job     → an ADU, a garage conversion, a roof (one crew each)
//   just one trade  → "I just need new flooring in the kitchen."
//
// One vocabulary for all of it: each part is a sentence fragment (Madlib),
// the permit kinds that show who does it, and how it lands in the brief.
// Honesty: a trade the city rarely permits (flooring, cabinets, painting,
// landscaping, fences) can't be matched from permits, and the page says so.
// Pure; tested in projectScope.test.ts.
import type { ProjectGoal, Room } from "./intake";
import type { RoomSize } from "./roomFacts";
import { JOBS, type Job, type JobKey } from "./projectCrews";
import { kindWord } from "./crewFit";
import { intakeFor, MADLIB, ownWords, sizeOptions, type Madlib, type SizeOption } from "./findFlow";

export type TradeKey = "flooring" | "cabinets" | "painting" | "plumbing" | "electrical" | "hvac" | "windows" | "landscaping" | "fence";
export type PartKey = JobKey | "whole" | "living" | "bedroom" | TradeKey;

export type Part = Madlib & {
  key: PartKey;
  /** The tile or chip. */
  label: string;
  /** In a headline or the brief: "kitchen", "flooring", "whole home". */
  short: string;
  group: "room" | "project" | "trade";
  /** The city's kinds of work that show who does this. Empty: nothing in the records to match on. */
  kinds: string[];
  /**
   * The city rarely permits it, so no record shows who specializes in it.
   * "remodelers": we show the crews pulling remodel permits, said plainly. "none": we show no list.
   */
  permitless?: "remodelers" | "none";
  room: Room;
  goals: ProjectGoal[];
  /** Asks "how big?" (a plumber doesn't need the square footage). */
  sized: boolean;
};

const fromJob = (key: JobKey, extra: Partial<Part>): Part => ({
  ...MADLIB[key],
  key,
  label: JOBS.find((j) => j.key === key)!.label,
  short: MADLIB[key].noun.replace(/^(an?|my) /, ""),
  group: "project",
  kinds: JOBS.find((j) => j.key === key)!.kind ? [JOBS.find((j) => j.key === key)!.kind!] : [],
  room: "other",
  goals: [],
  sized: true,
  ...extra,
});

const trade = (key: TradeKey, p: Omit<Part, "key" | "group" | "room" | "before"> & { room?: Room }): Part => ({ before: "I just need", room: "other", ...p, key, group: "trade" });

export const PARTS: Record<PartKey, Part> = {
  whole: {
    key: "whole",
    label: "Whole home",
    short: "whole home",
    group: "project",
    before: "I'd love my",
    noun: "whole home",
    link: "redone,",
    ask: "How far are you going?",
    hint: "so it finally fits how we live",
    vibes: [
      { key: "studs", label: "down to the studs" },
      { key: "layout", label: "with a new layout" },
      { key: "rooms", label: "room by room" },
      { key: "sell", label: "ready to sell" },
    ],
    kinds: ["Remodel", "Kitchen", "Bathroom", "ADU or addition"],
    room: "full-home",
    goals: ["whole-home"],
    sized: true,
  },
  kitchen: fromJob("kitchen", { group: "room", room: "kitchen" }),
  bathroom: fromJob("bathroom", { group: "room", room: "bathroom" }),
  living: {
    key: "living",
    label: "Living room",
    short: "living room",
    group: "room",
    before: "I'd love my",
    noun: "living room",
    link: "to feel",
    ask: "How do you want it to feel?",
    hint: "like somewhere we actually gather",
    vibes: [
      { key: "cozy", label: "cozier" },
      { key: "open", label: "more open" },
      { key: "bright", label: "brighter" },
      { key: "ours", label: "like it's finally ours" },
    ],
    kinds: ["Remodel"],
    room: "living",
    goals: [],
    sized: true,
  },
  bedroom: {
    key: "bedroom",
    label: "Bedroom",
    short: "bedroom",
    group: "room",
    before: "I'd love my",
    noun: "bedroom",
    link: "to feel",
    ask: "How do you want it to feel?",
    hint: "like a hotel we never leave",
    vibes: [
      { key: "calm", label: "calmer" },
      { key: "retreat", label: "like a retreat" },
      { key: "bright", label: "brighter" },
      { key: "bigger", label: "bigger" },
    ],
    kinds: ["Remodel"],
    room: "bedroom",
    goals: [],
    sized: true,
  },
  adu: fromJob("adu", { room: "addition", goals: ["adu-addition"] }),
  garage: fromJob("garage", { room: "addition", goals: ["garage-conversion"], kinds: ["ADU or addition"] }),
  roof: fromJob("roof", { goals: ["roof"] }),
  other: fromJob("other", { goals: ["other-job"], sized: true }),

  flooring: trade("flooring", {
    label: "Flooring",
    short: "flooring",
    noun: "new flooring",
    link: "in",
    ask: "Where?",
    hint: "the hallway and the stairs",
    vibes: [
      { key: "kitchen", label: "the kitchen" },
      { key: "baths", label: "the bathrooms" },
      { key: "living", label: "the living areas" },
      { key: "all", label: "the whole house" },
    ],
    kinds: ["Remodel"],
    permitless: "remodelers",
    goals: ["other-job"],
    sized: true,
  }),
  cabinets: trade("cabinets", {
    label: "Cabinets & counters",
    short: "cabinets and counters",
    noun: "new cabinets or counters",
    link: "in",
    ask: "Where?",
    hint: "the kitchen island",
    vibes: [
      { key: "kitchen", label: "the kitchen" },
      { key: "bath", label: "a bathroom" },
      { key: "laundry", label: "the laundry" },
      { key: "garage", label: "the garage" },
    ],
    kinds: ["Remodel"],
    permitless: "remodelers",
    goals: ["other-job"],
    sized: false,
  }),
  painting: trade("painting", {
    label: "Painting",
    short: "painting",
    noun: "the house painted",
    link: "",
    ask: "Inside or out?",
    hint: "just the trim and the front door",
    vibes: [
      { key: "in", label: "inside" },
      { key: "out", label: "outside" },
      { key: "both", label: "inside and out" },
    ],
    kinds: ["Remodel"],
    permitless: "remodelers",
    goals: ["exterior"],
    sized: true,
  }),
  plumbing: trade("plumbing", {
    label: "Plumbing",
    short: "plumbing",
    noun: "a plumber",
    link: "for",
    ask: "What for?",
    hint: "a slow drain that keeps coming back",
    vibes: [
      { key: "leak", label: "a leak" },
      { key: "fixtures", label: "new fixtures" },
      { key: "repipe", label: "repiping" },
      { key: "heater", label: "a water heater" },
    ],
    kinds: ["Plumbing", "Water heater"],
    goals: ["plumbing"],
    sized: false,
  }),
  electrical: trade("electrical", {
    label: "Electrical",
    short: "electrical work",
    noun: "an electrician",
    link: "for",
    ask: "What for?",
    hint: "outlets that keep tripping",
    vibes: [
      { key: "panel", label: "a panel upgrade" },
      { key: "ev", label: "an EV charger" },
      { key: "lights", label: "new lights and outlets" },
      { key: "rewire", label: "rewiring" },
    ],
    kinds: ["Electrical", "EV charger or panel"],
    goals: ["electrical"],
    sized: false,
  }),
  hvac: trade("hvac", {
    label: "Heating & cooling",
    short: "heating and cooling",
    noun: "a heating and cooling pro",
    link: "for",
    ask: "What for?",
    hint: "one room that's always too hot",
    vibes: [
      { key: "heatpump", label: "a heat pump" },
      { key: "ac", label: "air conditioning" },
      { key: "furnace", label: "a new furnace" },
      { key: "ducts", label: "the ducts" },
    ],
    kinds: ["Heating and cooling"],
    goals: ["hvac"],
    sized: false,
  }),
  windows: trade("windows", {
    label: "Windows & doors",
    short: "windows and doors",
    noun: "new windows or doors",
    link: "in",
    ask: "Where?",
    hint: "the back, with a sliding door to the yard",
    vibes: [
      { key: "all", label: "the whole house" },
      { key: "few", label: "a few rooms" },
      { key: "one", label: "just one room" },
    ],
    kinds: ["Windows and doors"],
    goals: ["windows-doors"],
    sized: false,
  }),
  landscaping: trade("landscaping", {
    label: "Landscaping",
    short: "landscaping",
    noun: "landscaping",
    link: "in",
    ask: "Where?",
    hint: "a yard that needs less water",
    vibes: [
      { key: "front", label: "the front yard" },
      { key: "back", label: "the backyard" },
      { key: "both", label: "both yards" },
    ],
    kinds: [],
    permitless: "none",
    goals: ["landscape"],
    sized: true,
  }),
  fence: trade("fence", {
    label: "Fence or deck",
    short: "fence or deck",
    noun: "a new fence or deck",
    link: "in",
    ask: "Where?",
    hint: "along the side of the house",
    vibes: [
      { key: "back", label: "the backyard" },
      { key: "front", label: "the front yard" },
      { key: "side", label: "the side yard" },
    ],
    kinds: [],
    permitless: "none",
    goals: ["exterior"],
    sized: false,
  }),
};

/** The big tiles, biggest scope first. */
export const PROJECT_TILES: PartKey[] = ["whole", "kitchen", "bathroom", "adu", "garage", "roof"];
/** "Just one part of it": the trades, as chips. */
export const TRADE_KEYS: TradeKey[] = ["flooring", "cabinets", "painting", "plumbing", "electrical", "hvac", "windows", "landscaping", "fence"];
/** The trades we can match from the city's permits: the ones offered as "just one part of it". Old links to the others still work. */
export const MATCHED_TRADES: TradeKey[] = TRADE_KEYS.filter((k) => !PARTS[k].permitless);
/** Rooms that combine into one remodel. */
export const ROOM_KEYS: PartKey[] = ["kitchen", "bathroom", "living", "bedroom"];
export const MAX_ROOMS = 3;

export const isPart = (k: string | null | undefined): k is PartKey => !!k && k in PARTS;

// ───── A scope: what they picked, each with their own goal ─────

/** One part, with its goal: one or more chips ("open,bright", up to three), or their own words. */
export type Pick = { key: PartKey; vibe?: string | null; words?: string | null };
export const MAX_VIBES = 3;
export type Scope = Pick[];

/** How a part's goal reads: their own words first, else the chip. */
export const goalOf = (p: Pick): string | null => ownWords(p.words) ?? (vibesOf(p).length ? and(vibesOf(p).map((k) => PARTS[p.key].vibes.find((v) => v.key === k)!.label)) : null);

/** The chips they picked, in the order they picked them; anything not this part's is dropped. */
export function vibesOf(p: Pick): string[] {
  const ok = PARTS[p.key].vibes.map((v) => v.key);
  return [...new Set((p.vibe ?? "").split(",").filter((k) => ok.includes(k)))].slice(0, MAX_VIBES);
}
/** Tapping a chip: on if it was off, off if it was on, at most three. */
export function toggleVibe(p: Pick, key: string): Pick {
  const now = vibesOf(p);
  const next = now.includes(key) ? now.filter((k) => k !== key) : [...now, key].slice(-MAX_VIBES);
  return { key: p.key, vibe: next.length ? next.join(",") : null };
}
const cleanVibe = (key: PartKey, raw: string | null | undefined) => vibesOf({ key, vibe: raw }).join(",") || null;

/** Only rooms combine, up to three. */
export const canAddRoom = (scope: Scope): boolean => scope.length > 0 && scope.length < MAX_ROOMS && scope.every((p) => PARTS[p.key].group === "room");
/** The rooms still left to add. */
export const roomsLeft = (scope: Scope): PartKey[] => ROOM_KEYS.filter((k) => !scope.some((p) => p.key === k));

const and = (xs: string[]) => (xs.length <= 1 ? xs.join("") : xs.length === 2 ? `${xs[0]} and ${xs[1]}` : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const words = (...xs: (string | null | undefined)[]) => xs.filter(Boolean).join(" ");

/** "redone," stands on its own ("I'd love my whole home redone."); "to feel" and "for" wait for their goal. */
const standsAlone = (link: string) => /,$/.test(link);

/**
 * One clause. The first says it all ("I'd love my kitchen to feel more open");
 * the rest drop the repeated words ("my bathroom like a spa"), and the same
 * goal again reads "my bathroom too".
 */
function clause(p: Pick, prev: Pick | null, many: boolean): string {
  const m = PARTS[p.key];
  const g = goalOf(p);
  if (!prev) return g ? words(m.before, m.noun, m.link, g) : many ? words(m.before, m.noun, "redone") : words(m.before, m.noun, standsAlone(m.link) ? m.link.slice(0, -1) : "");
  return !g || g === goalOf(prev) ? `my ${m.noun} too` : `my ${m.noun} ${g}`;
}

/** "I'd love my kitchen to feel more open, my bathroom like a spa, and my bedroom calmer." */
export function scopeSentence(scope: Scope): string {
  if (!scope.length) return "";
  const many = scope.length > 1;
  const cs = scope.map((p, i) => clause(p, i ? scope[i - 1] : null, many));
  const body = cs.length === 1 ? cs[0] : cs.length === 2 ? `${cs[0]}, and ${cs[1]}` : `${cs.slice(0, -1).join(", ")}, and ${cs[cs.length - 1]}`;
  return `${body.replace(/,$/, "")}.`;
}

/** In a clause after the first, the goal as it reads there: the same goal again is "too". */
export const laterGoal = (p: Pick, prev: Pick): string | null => {
  const g = goalOf(p);
  return g && g === goalOf(prev) ? "too" : g;
};

/** "kitchen and bathroom", "whole home", "flooring". */
export const scopeShort = (scope: Scope): string => and(scope.map((p) => PARTS[p.key].short));

/**
 * The project, by name, wherever it's named (the headline, the brief, the
 * request): "kitchen remodel", "kitchen and bathroom remodel", "whole-home
 * remodel", "plumbing job", "new roof". Empty for "something else".
 */
export function scopeLabel(scope: Scope): string {
  const first = PARTS[scope[0]?.key ?? "other"];
  if (scope.length > 1) return `${scopeShort(scope)} remodel`;
  if (first.key === "whole") return "whole-home remodel";
  if (first.group === "trade") return `${first.short.replace(/ work$/, "")} job`;
  if (first.key === "other") return "";
  return JOBS.find((j) => j.key === first.key)?.ask ?? `${first.short} remodel`;
}

/**
 * What the city's records say each contractor has done, for the note to them
 * ("your permit records include … work"). Never a trade we couldn't match on.
 */
export function recordWork(scope: Scope): string {
  const parts = scope.map((p) => PARTS[p.key]);
  if (parts.some((p) => p.permitless) || parts[0]?.key === "whole") return "remodel";
  if (parts.length > 1) return parts.map((p) => p.short).join(" or ");
  return parts[0]?.short ?? "remodel";
}

/** The job to rank crews by: one kind of work, or several at once. */
export function scopeJob(scope: Scope): Job {
  const parts = scope.map((p) => PARTS[p.key]);
  const first = parts[0] ?? PARTS.other;
  const single = JOBS.find((j) => j.key === first.key);
  if (parts.length <= 1 && single) return single;
  const kinds = [...new Set(parts.flatMap((p) => p.kinds))];
  const lower = kinds.map(kindWord);
  return {
    key: single && parts.length > 1 ? single.key : "other",
    label: parts.length > 1 ? `${and(parts.map((p) => p.label))}` : first.label,
    kind: null,
    kinds,
    plural: parts.length > 1 ? `${scopeShort(scope)} remodels` : first.key === "whole" ? "whole-home remodels" : first.short,
    permits: kinds.length ? `${and(lower)} permits` : "permits",
    ask: scopeLabel(scope) || null,
  };
}

/** The JobKeys whose heads-ups from the home's record apply (a whole home: a kitchen's, the biggest). */
export function headJobs(scope: Scope): JobKey[] {
  const keys = scope.map((p) => (p.key === "whole" ? "kitchen" : p.key)).filter((k): k is JobKey => JOBS.some((j) => j.key === k));
  return [...new Set(keys)];
}

/** "How big?", for a part, or null when it doesn't matter (a plumber, cabinets). */
export function partSize(key: PartKey): { question: string; options: SizeOption[] } | null {
  const m = PARTS[key];
  if (!m.sized) return null;
  if (key === "whole") return { ...sizeOptions("roof"), question: "How big is the house?" };
  if (JOBS.some((j) => j.key === key)) return sizeOptions(key as JobKey);
  const base = sizeOptions("other");
  return { ...base, question: m.group === "room" ? `How big is the ${m.short}?` : key === "painting" ? "How big is the house?" : "How big is the area?", options: key === "painting" ? sizeOptions("roof").options : base.options };
}

/** The size they picked, in the terms they picked it in. */
export function partSizeLine(key: PartKey, bucket: RoomSize["bucket"] | null | undefined): string | null {
  const o = bucket && bucket !== "unsure" ? partSize(key)?.options.find((x) => x.value === bucket) : null;
  return o ? `${o.label}${o.range ? `, ${o.range}` : ""}` : null;
}

/** The brief's rooms and goals, across every part. */
export function scopeIntake(scope: Scope): { rooms: Room[]; goals: ProjectGoal[]; room: Room } {
  const parts = scope.map((p) => PARTS[p.key]);
  const rooms = [...new Set(parts.filter((p) => p.group === "room" || p.key === "whole").map((p) => p.room))];
  const goals = [...new Set(parts.flatMap((p) => p.goals))];
  return { rooms, goals, room: parts.length > 1 ? rooms[0] ?? "other" : parts[0]?.room ?? "other" };
}

// ───── In the link: /find?job=kitchen&vibe=open&also=bathroom:spa&also=bedroom:~calm at night ─────

const enc = (p: Pick) => `${p.key}:${ownWords(p.words) ? `~${ownWords(p.words)}` : p.vibe ?? ""}`;

export function scopeParams(scope: Scope): [string, string][] {
  const [first, ...rest] = scope;
  if (!first) return [];
  const out: [string, string][] = [["job", first.key]];
  const w = ownWords(first.words);
  if (w) out.push(["words", w]);
  else if (first.vibe) out.push(["vibe", first.vibe]);
  for (const p of rest) out.push(["also", enc(p)]);
  return out;
}

/** Back from the link: unknown parts and anything past three rooms are dropped. */
export function scopeFromParams(q: URLSearchParams): Scope {
  const key = q.get("job");
  const first: Pick = isPart(key) ? { key, vibe: q.get("vibe"), words: ownWords(q.get("words")) } : { key: "other" };
  if (first.vibe) first.vibe = cleanVibe(first.key, first.vibe);
  const scope: Scope = [first];
  for (const raw of q.getAll("also")) {
    const [k, ...rest] = raw.split(":");
    const v = rest.join(":");
    if (!isPart(k) || !canAddRoom(scope) || PARTS[k].group !== "room" || scope.some((p) => p.key === k)) continue;
    scope.push(v.startsWith("~") ? { key: k, words: ownWords(v.slice(1)) } : { key: k, vibe: cleanVibe(k, v) });
  }
  return scope;
}

/** Where the sentence lands: /find?street=…&zip=…&job=kitchen&vibe=open&also=bathroom:spa */
export function scopeUrl(street: string, zip: string, scope: Scope): string {
  const q = new URLSearchParams({ street: street.trim().replace(/\s+/g, " "), zip: zip.trim() });
  for (const [k, v] of scopeParams(scope)) q.append(k, v);
  return `/find?${q.toString()}`;
}

/** "the kitchen and bathroom", "the house", "the roof": the space their photos show. */
export function scopeSpace(scope: Scope): string {
  const first = PARTS[scope[0]?.key ?? "other"];
  if (scope.length > 1) return `the ${scopeShort(scope)}`;
  if (first.key === "whole" || first.key === "painting") return "the house";
  if (first.key === "other" || first.group === "trade") return "the area";
  if (first.key === "adu") return "the space";
  return `the ${first.short}`;
}

/** The headline's last words: "your kitchen and bathroom remodel", "your flooring job", "your project". */
export const scopeTitle = (scope: Scope): string => scopeLabel(scope) || "project";

/**
 * When the city's records can't show who does this, the page says so plainly,
 * once, in place of a claim it can't back. Null when the records can.
 */
export function permitNote(scope: Scope): { kind: "remodelers" | "none"; text: string } | null {
  const p = scope.length === 1 ? PARTS[scope[0].key] : null;
  if (!p?.permitless) return null;
  const rarely = `${p.short[0].toUpperCase()}${p.short.slice(1)} rarely needs a permit in San José, so no city record shows who specializes in it.`;
  return p.permitless === "remodelers"
    ? { kind: "remodelers", text: `${rarely} These are the remodelers pulling permits near you. Ask each one whether they'd take on just the ${p.short}.` }
    : { kind: "none", text: `${rarely} We'd rather show you no one than guess.` };
}

/** Each part's size, for the brief: "Kitchen: Medium, 120–250 sq ft · Bathroom: Small, under 50 sq ft". */
export function sizesLine(scope: Scope, sizes: Partial<Record<PartKey, RoomSize["bucket"]>>): string | null {
  const lines = scope.map((p) => ({ p, line: partSizeLine(p.key, sizes[p.key]) })).filter((x) => x.line);
  if (!lines.length) return null;
  if (scope.length === 1) return lines[0].line;
  return lines.map(({ p, line }) => `${PARTS[p.key].label}: ${line}`).join(" · ");
}

/** The brief, fresh for this scope: every room and goal, and the sentence in their words. */
export function scopeBrief(street: string, zip: string, scope: Scope) {
  return { ...intakeFor({ street, zip, job: "other" }), ...scopeIntake(scope), goalNote: scopeSentence(scope) };
}

/**
 * The project questions, for a home we already know. The address rides along,
 * so the person is never asked for it twice ("don't ask twice": what they've
 * told us, or what we've already read, carries into the next step).
 */
export function projectAskUrl(street?: string | null, zip?: string | null): string {
  const s = (street ?? "").trim().replace(/\s+/g, " ");
  const z = (zip ?? "").trim();
  if (!s || !/^\d{5}$/.test(z)) return "/?for=project";
  return `/?${new URLSearchParams({ for: "project", street: s, zip: z }).toString()}`;
}
