// Close-out: when a permit on the house never got its final inspection, the
// /house page stops at "here's who closes it", not "here's your problem".
//
//   - what it means for this reader (owner, seller, buyer), said as a reason
//     to act, never as a code rule or a threat,
//   - a message already written: to the contractor who pulled it, or, for a
//     buyer, to the seller,
//   - a way to find someone who does that kind of work nearby (/find, with
//     the address and the kind of work filled in).
// One permit leads (the newest); the rest are counted, not listed.
// Pure; tested in closeOut.test.ts.
import type { RecordRow } from "./homeRecord";
import type { HouseAs } from "./homeIntent";
import { lower, tidyName, workKind, type Reader } from "./houseReport";
import type { PartKey } from "./projectScope";
import { shortName } from "./homeSummary";

/** The city's kind of work, as the /find job that would close it out. */
const PART_FOR_KIND: Record<string, PartKey> = {
  Kitchen: "kitchen",
  Bathroom: "bathroom",
  "ADU or addition": "adu",
  Roof: "roof",
  Plumbing: "plumbing",
  "Water heater": "plumbing",
  Electrical: "electrical",
  "EV charger or panel": "electrical",
  "Heating and cooling": "hvac",
  "Windows and doors": "windows",
};
export const partForKind = (kind: string): PartKey => PART_FOR_KIND[kind] ?? "other";

export type CloseOutAsk = {
  /** Who it's for, so the button can say so. */
  to: "contractor" | "seller";
  label: string;
  text: string;
};

export type CloseOut = {
  count: number;
  /** "Kitchen remodel, 2019" — the one that leads. */
  title: string;
  /** The plain part, then the quieter turn. */
  headline: [string, string];
  /** Why it matters to this reader. Our read, labelled as such on screen. */
  meaning: string;
  ask: CloseOutAsk | null;
  find: { href: string; label: string };
  /** "And 2 more, the oldest from 2011." */
  more: string | null;
  /** What leads: the ready message (recent work, contractor on file) or finding someone (old or unknown). */
  lead: "ask" | "find";
  /** For the events: the kind of work and whether we know who did it. */
  kind: string;
  known: boolean;
};

const unfinishedOf = (rows: RecordRow[]) => rows.filter((r) => r.state === "expired" || r.state === "open");

/** Past this, the contractor who pulled it may be long gone: finding someone leads. */
const OLD_YEARS = 5;

export const closeOut = (input: { rows: RecordRow[]; reader: Reader; as?: HouseAs | null; street: string; zip: string; now?: Date }): CloseOut | null => {
  const { rows, reader, street, zip } = input;
  const thisYear = (input.now ?? new Date()).getFullYear();
  const open = unfinishedOf(rows);
  if (!open.length) return null;
  const r = open[0];
  const buyer = reader === "deal" && input.as !== "seller";
  const seller = reader === "deal" && input.as === "seller";
  const kind = workKind({ description: r.detail.description ?? r.what, subtype: r.detail.type });
  // The city's words go to whoever pulled it; the headline says the work plainly.
  const what = lower(r.what);
  const plain = shortName(r.detail.description ?? r.what, r.detail.type);
  const when = r.year ? ` from ${r.year}` : "";
  const ref = r.permit ? ` (permit ${r.permit})` : "";
  const who = r.contractor ? tidyName(r.contractor) : null;
  const how = r.state === "expired" ? "expired without a final inspection" : "has been open for over two years";

  const headline: [string, string] = buyer
    ? [`The ${plain}${when}`, "never got its final sign-off."]
    : [`Your ${plain}${when}`, "never got its final sign-off."];

  const meaning = buyer
    ? "Ask the seller to get it finaled before you close, or to price it in. It's much easier to sort out now than after the keys change hands."
    : seller
      ? "Buyers' agents and inspectors read the same record. Closing it out now keeps it out of the negotiation."
      : `Often all it takes is one final inspection${r.year && thisYear - r.year <= 2 ? ", and it's easiest while the work is fresh" : ""}. Worth doing before your next project or a sale.`;

  const ask: CloseOutAsk | null = buyer
    ? {
        to: "seller",
        label: "Copy a note for the seller",
        text: `The city's records show a permit at ${street}, San Jose ${zip} (${what}${ref}) that ${how}. Can we get it finaled, or priced in, before we close?`,
      }
    : who
      ? {
          to: "contractor",
          label: `Text ${who}`,
          text: `Hi, this is the homeowner at ${street}. The city still shows the ${what}${ref} without a final inspection. Could you help us book the final and close it out? Thanks!`,
        }
      : null;

  const old = !!r.year && thisYear - r.year > OLD_YEARS;
  const lead: CloseOut["lead"] = ask && (buyer || !old) ? "ask" : "find";
  const q = new URLSearchParams({ street, zip, job: partForKind(kind), from: "closeout" });
  const rest = open.slice(1);
  const oldest = rest.reduce<number | null>((m, x) => (x.year && (!m || x.year < m) ? x.year : m), null);
  return {
    count: open.length,
    title: `${what.charAt(0).toUpperCase()}${what.slice(1)}${r.year ? `, ${r.year}` : ""}`,
    headline,
    meaning,
    ask,
    find: { href: `/find?${q.toString()}`, label: lead === "ask" && !buyer ? "Or find someone else to close it out" : "Find someone to close it out" },
    more: rest.length ? `And ${rest.length} more${oldest ? `, the oldest from ${oldest}` : ""}. The full history lists each one.` : null,
    lead,
    kind,
    known: !!who,
  };
};

/** On /find, arriving from a close-out: one line that keeps the reason in view. */
export const closeOutNote = (rows: RecordRow[]): string | null => {
  const r = unfinishedOf(rows)[0];
  if (!r) return null;
  return `Closing out the ${lower(r.what)}${r.year ? ` from ${r.year}` : ""}. These contractors have pulled permits for work like it near you.`;
};
