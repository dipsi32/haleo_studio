// "Will this need a permit?" On /find's sharper-quotes step, read from what
// they've told us: the parts of the project, the things they want fixed and
// their own note. Our read, labelled as such, never a code rule: we say what
// the kind of work usually involves and what to ask the contractor, and we
// lean on the city's records (some work rarely appears in them at all).
// Pure; tested in permitRead.test.ts.
import { PARTS, type PartKey } from "./projectScope";

export type PermitLevel = "likely" | "maybe" | "unlikely";

export type PermitRead = {
  level: PermitLevel;
  /** "Likely needs a city permit" */
  headline: string;
  /** Why we think so, in their words where we can. */
  why: string;
  /** The useful next move. */
  ask: string;
};

/** Parts that are permit work by their nature: structure, roof, systems. */
const SYSTEM_PARTS: Partial<Record<PartKey, string>> = {
  adu: "Building a new unit or adding on",
  garage: "Turning a garage into living space",
  roof: "Replacing a roof",
  whole: "A whole-home remodel",
  electrical: "Electrical work",
  plumbing: "Plumbing work",
  hvac: "Heating and cooling work",
  windows: "Replacing windows and doors",
};

/** What they picked to fix that usually means moving walls, plumbing or wiring. */
const SYSTEM_FIXES: Record<string, string> = {
  "Layout doesn't work": "a new layout",
  "No island": "adding an island",
  Cramped: "making it bigger",
  "No room to cook together": "opening it up",
  "Tiny shower": "a bigger shower",
  "No bathtub": "adding a tub",
  "Bad ventilation": "better ventilation",
  "Single vanity": "a second sink",
  "Bad flow": "changing the flow",
  "Disconnected from dining": "opening it to the dining room",
  "Appliances need upgrading": "new appliances",
  "Poor lighting": "new lighting",
};

/** Words in their own note that point the same way. */
const NOTE_SIGNS: [RegExp, string][] = [
  [/\b(knock|take|tear|open|remove)\w*\b.{0,20}\bwalls?\b|\bwalls?\b/i, "changing walls"],
  [/\blayout\b|\bmov(e|ing)\b.{0,20}\b(sink|toilet|shower|stove|kitchen|bath)/i, "moving things around"],
  [/\bplumb|\bpipes?\b|\bgas line\b/i, "plumbing"],
  [/\bwir(e|ing)\b|\belectric|\boutlets?\b|\bpanel\b|\bcircuit/i, "wiring"],
  [/\bwindows?\b|\bskylights?\b|\bdoors?\b/i, "windows or doors"],
  [/\bvent(ilation)?\b|\bexhaust\b|\bfan\b/i, "ventilation"],
  [/\bbeams?\b|\bstructur|\bfoundation\b|\baddition\b/i, "structural work"],
];

const ASK_LIKELY = "Ask each contractor to pull the permit and include it in their quote.";

const joinAnd = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

export const permitRead = (input: { parts: PartKey[]; fixes?: string[]; note?: string }): PermitRead | null => {
  const parts = input.parts.filter((k) => k !== "other" && PARTS[k]);
  if (!parts.length) return null;

  const system = parts.map((k) => SYSTEM_PARTS[k]).filter((x): x is string => !!x);
  if (system.length) {
    return {
      level: "likely",
      headline: "Likely needs a city permit",
      why: `${system[0]} usually goes through one in San José.`,
      ask: ASK_LIKELY,
    };
  }

  const said = [
    ...(input.fixes ?? []).map((f) => SYSTEM_FIXES[f]).filter((x): x is string => !!x),
    ...NOTE_SIGNS.filter(([re]) => re.test(input.note ?? "")).map(([, w]) => w),
  ];
  const uniq = Array.from(new Set(said)).slice(0, 2);
  if (uniq.length) {
    return {
      level: "likely",
      headline: "Likely needs a city permit",
      why: `You mentioned ${joinAnd(uniq)}. That usually means moving plumbing, wiring or walls, which goes through the city.`,
      ask: ASK_LIKELY,
    };
  }

  if (parts.every((k) => PARTS[k].permitless)) {
    const what = joinAnd(parts.map((k) => PARTS[k].short));
    return {
      level: "unlikely",
      headline: "Probably no permit needed",
      why: `${what.charAt(0).toUpperCase()}${what.slice(1)} on ${parts.length > 1 ? "their" : "its"} own rarely shows up in the city's permit records.`,
      ask: "If the work grows to touch plumbing, wiring or walls, ask whether it needs one.",
    };
  }

  return {
    level: "maybe",
    headline: "May need a city permit",
    why: "New finishes, cabinets and fixtures in the same spot often don't. Moving plumbing, wiring or walls does.",
    ask: "Ask each contractor whether your scope needs one, and to include it in the quote if so.",
  };
};
