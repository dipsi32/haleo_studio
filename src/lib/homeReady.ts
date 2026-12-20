// "Is my house ready?" Two cards on the /house report, after the permits:
//   1. Earthquake: what the record says about a retrofit, and what to do next
//      (Brace + Bolt's grant, the CEA's discount).
//   2. Insurance: what a standard home policy leaves out, what this address is
//      exposed to, and the questions to ask an insurer.
// Every program rule below was read from the program's own site, on READ_ON,
// and the card says so. We never say a house is safe, never quote a premium,
// and never call a map we couldn't read "clear". Pure; tested in homeReady.test.ts.
import type { RecordRow, RecordState } from "./homeRecord";
import type { GroundRow } from "./houseReport";

/** When we last read the program pages below. Shown on every card that uses them. */
export const READ_ON = "December 2026";

/** Earthquake Brace + Bolt, the state's retrofit grant (crmp.org, read READ_ON). */
export const EBB = {
  name: "Earthquake Brace + Bolt",
  grant: "$3,000",
  extra: "$7,000",
  incomeCap: "$94,480",
  /** "An EBB seismic retrofit is only done on wood-framed, pre-1980 homes with a raised foundation." */
  before: 1980,
  /** What a licensed contractor's retrofit typically costs, by the program's own numbers. */
  cost: "$3,000 to $7,000",
  /** Registration was closed when we read it. */
  open: false,
  /** San José ZIPs on the program's list (its own API, GetProgramZipCodes?ProgramType=EBB). Not on it: 95013, 95114, 95115, 95137. */
  zips: new Set([
    "95002", "95008", "95014", "95030", "95032", "95035", "95037", "95050", "95051", "95070",
    "95110", "95111", "95112", "95113", "95116", "95117", "95118", "95119", "95120", "95121", "95122", "95123", "95124",
    "95125", "95126", "95127", "95128", "95129", "95130", "95131", "95132", "95133", "95134", "95135", "95136", "95138",
    "95139", "95140", "95141", "95148", "95150",
  ]),
  href: "https://www.crmp.org/our-seismic-retrofit-programs/the-retrofits/ebb-retrofit",
  signup: "https://www.crmp.org/sign-up",
};

/** The California Earthquake Authority's discount for retrofitted older homes (read READ_ON). */
export const CEA = {
  name: "California Earthquake Authority",
  upTo: "25%",
  href: "https://www.earthquakeauthority.com/california-earthquake-insurance-policies/earthquake-insurance-policy-premium-discounts",
};

/** The state Department of Insurance, on what a home policy leaves out (read READ_ON). */
export const CDI = {
  quote: "Homeowners, renters, and condominium insurance policies do not cover damage from natural disasters such as earthquakes, floods, and landslides.",
  href: "https://www.insurance.ca.gov/01-consumers/105-type/95-guides/03-res/eq-ins.cfm",
};

/** Where a fact came from, as the badge says it. */
export type FactSource = { kind: "record" | "map" | "program" | "ours" | "unchecked"; label: string };
export type ReadyFact = { label: string; value: string; source: FactSource };

const RECORD: FactSource = { kind: "record", label: "Public record" };
const NOT_CHECKED: FactSource = { kind: "unchecked", label: "Not checked" };

/** A retrofit permit, however the city wrote it: "Seismic retrofit…", "Brace & Bolt Std. Plan Set A", "cripple wall". */
const RETROFIT = /seismic|retrofit|brace\s*(?:&|and|\+)\s*bolt|cripple\s*wall|foundation\s*bolt|anchor\s*bolt/i;
export const isRetrofit = (r: RecordRow) => RETROFIT.test(`${r.what} ${r.detail.type ?? ""} ${r.detail.description ?? ""}`);

// The retrofit that tells us most: signed off beats underway beats unfinished beats cancelled.
const RANK: Record<RecordState, number> = { finaled: 0, in_progress: 1, open: 2, expired: 2, unknown: 3, cancelled: 4 };

export type QuakeStatus = "none" | "unfinished" | "done";

export type QuakeRead = {
  status: QuakeStatus;
  /** The year of the oldest permit on file (the house was there, or going up, by then). */
  oldest: number | null;
  /** Permits on file (cancelled ones aside). */
  permits: number;
  /** The retrofit permit we read, if any. */
  retrofit: { year: number | null; state: RecordState } | null;
  /** The step's title in "In short". */
  title: string;
  sub: string;
  facts: ReadyFact[];
  /** Is their ZIP on Brace + Bolt's list (only asked when the house could still need a retrofit). */
  ebbZip: boolean | null;
};

const seismicFact = (ground: GroundRow[]): ReadyFact => {
  const g = ground.find((x) => x.id === "seismic");
  if (!g || g.status === "unchecked") return { label: "Liquefaction or landslide zone", value: "Not checked", source: NOT_CHECKED };
  return {
    label: "Liquefaction or landslide zone",
    value: g.status === "zone" ? g.title.replace(/ zone$/, "") : "No",
    source: { kind: "map", label: "State map" },
  };
};

/**
 * What the record says about this house and a big quake. Null when it can't say
 * anything useful: no permits read, a retrofit underway (the watch step has it),
 * or no sign the house is older than 1980.
 */
export const quakeRead = (input: { rows: RecordRow[]; ground: GroundRow[]; zip: string }): QuakeRead | null => {
  const { rows, ground } = input;
  const onFile = rows.filter((r) => r.state !== "cancelled");
  if (!rows.length) return null;
  const years = rows.map((r) => r.year).filter((y): y is number => !!y);
  const oldest = years.length ? Math.min(...years) : null;
  const retro = rows.filter(isRetrofit).sort((a, b) => RANK[a.state] - RANK[b.state] || (b.year ?? 0) - (a.year ?? 0))[0] ?? null;
  const y = retro?.year ? `${retro.year} ` : "";
  const permitWord = onFile.length === 1 ? "permit" : "permits";

  const retroFact = (value: string): ReadyFact => ({ label: "Earthquake retrofit permit", value, source: RECORD });
  const oldestFact: ReadyFact[] = oldest ? [{ label: "Oldest permit on file", value: String(oldest), source: RECORD }] : [];
  const base = { oldest, permits: onFile.length, retrofit: retro ? { year: retro.year, state: retro.state } : null };

  if (retro?.state === "in_progress") return null;

  if (retro?.state === "finaled") {
    return {
      ...base,
      status: "done",
      title: `Tell your insurer about your ${y}retrofit`,
      sub: `The city's inspector passed it. If you carry earthquake insurance with the CEA, a retrofitted older home can get up to ${CEA.upTo} off.`,
      facts: [...oldestFact, retroFact(`Signed off${retro.year ? `, ${retro.year}` : ""}`), seismicFact(ground)],
      ebbZip: null,
    };
  }

  if (retro && (retro.state === "open" || retro.state === "expired")) {
    return {
      ...base,
      status: "unfinished",
      title: `Finish the ${y}earthquake retrofit permit`,
      sub: "Until an inspector signs it off, the city's record doesn't show the work was finished. That's the proof a buyer, or an insurer, will want.",
      facts: [...oldestFact, retroFact(`Never signed off${retro.year ? `, ${retro.year}` : ""}`), seismicFact(ground)],
      ebbZip: null,
    };
  }

  // No retrofit on the record (or only a cancelled one): only worth raising for a house we know is older than 1980.
  // A permit from 1979 could be the one that built it, so the line is drawn a year early.
  if (!oldest || oldest >= EBB.before - 1 || !onFile.length) return null;
  const cancelled = retro?.state === "cancelled";
  return {
    ...base,
    status: "none",
    title: "Your house may not be ready for a big quake",
    sub: `Its oldest permit is from ${oldest}, and none of its ${onFile.length} ${permitWord} is an earthquake retrofit.${cancelled ? ` A ${y}retrofit permit was started and then cancelled.` : ""}`,
    facts: [
      ...oldestFact,
      retroFact(cancelled ? `Cancelled${retro?.year ? `, ${retro.year}` : ""}` : `None of ${onFile.length}`),
      seismicFact(ground),
    ],
    ebbZip: EBB.zips.has(input.zip.trim()),
  };
};

/** Their answer to "Is there a crawl space under your floor?", and what it means. Our read, from the CEA's and the program's own descriptions. */
export type Crawl = "yes" | "no" | "unsure";
export const CRAWL_ANSWER: Record<Crawl, string> = {
  yes: "Then it's the kind of house Brace + Bolt was made for. The retrofit bolts the frame to the foundation, and braces the short walls in the crawl space so the house can't slide or topple off.",
  no: "Then it most likely sits on a concrete slab. The CEA says slab houses already hold up better in a quake, and their earthquake premiums reflect that. A Brace + Bolt retrofit isn't for them.",
  unsure: "Look along the bottom of the outside walls. Small vents there, or steps up to the front door, usually mean a crawl space underneath.",
};

export type CoverRead = {
  title: string;
  facts: ReadyFact[];
  /** Written for them, to send to their insurer as is. */
  questions: string[];
};

/** A map's answer in a word or two: the label beside it already says which map. */
const shortValue = (g: GroundRow): string => {
  if (g.id === "seismic") return g.status === "zone" ? g.title.replace(/ zone$/, "") : "No";
  if (g.id === "fire") return g.status === "zone" ? g.title.replace(/ fire hazard zone$/, "") : "No";
  const zone = /\(zone ([^)]+)\)|\(([A-Z0-9]+)\)$/.exec(g.title);
  const z = zone?.[1] ?? zone?.[2];
  if (g.status === "zone") return `Yes${z ? `, zone ${z}` : ""}`;
  if (g.status === "unrated") return `Not rated${z ? ` (zone ${z})` : ""}`;
  return `Minimal risk${z ? ` (zone ${z})` : ""}`;
};

/** What a standard home policy leaves out, what this address is exposed to, and what to ask. */
export const coverRead = (input: { ground: GroundRow[]; quake: QuakeRead | null }): CoverRead => {
  const row = (id: GroundRow["id"], label: string): ReadyFact => {
    const g = input.ground.find((x) => x.id === id);
    if (!g || g.status === "unchecked") return { label, value: "Not checked", source: NOT_CHECKED };
    return { label, value: shortValue(g), source: { kind: "map", label: g.source === "California Geological Survey" ? "State map" : g.source } };
  };
  const flood = input.ground.find((x) => x.id === "flood");
  const q = input.quake;
  const questions = [
    "Does my policy cover earthquake damage, or would I need a separate earthquake policy?",
    "If I add earthquake cover, what would my deductible be in dollars, not as a percent?",
    q?.status === "done"
      ? `My house was retrofitted${q.retrofit?.year ? ` in ${q.retrofit.year}` : ""}. What discount would I get, and what proof do you need?`
      : q?.status === "none"
        ? "If I retrofit the foundation, what discount would I get?"
        : flood?.status === "zone"
          ? "My address is in a FEMA flood zone. Does my lender require flood insurance, and what would it cost?"
          : "Would flood cover make sense for my house, and what would it cost?",
  ];
  return {
    title: "Earthquake and flood aren't in a standard policy",
    facts: [
      row("seismic", "Liquefaction or landslide zone"),
      row("flood", "Flood zone"),
      row("fire", "Wildfire zone"),
      { label: "Your current policy", value: "Ask your insurer", source: NOT_CHECKED },
    ],
    questions,
  };
};

/** The quake check, sent to a neighbor: the tool, never this address. */
export const QUAKE_SHARE = "Is your house quake-ready? Haleo goes through the city's permits on your home and the state's earthquake maps, and tells you what it found.";
