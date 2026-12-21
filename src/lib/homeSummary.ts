// The /house page's "In short": a home's permit record, explained to someone
// who has never read one. Three parts:
//   1. the answer, in one line ("One thing worth a closer look."), and what it is;
//   2. what to do, most urgent first, one step per thing on the record;
//   3. every permit on file, in plain words, each with one of four statuses.
// It never says more than the record does: a permit we couldn't read is
// "not on record", never "fine". The city's own words stay on every permit.
// Pure; tested in homeSummary.test.ts.
import { CITY_PERMIT_ARCHIVE, CITY_PERMIT_SEARCH, type RecordRow } from "./homeRecord";
import { workKind, type Reader } from "./houseReport";
import type { CoverRead, QuakeRead } from "./homeReady";

export type Status = "done" | "underway" | "unfinished" | "cancelled" | "unknown";

export type SummaryItem = {
  permit: string | null;
  year: number | null;
  /** "New roof", "Solar panels". */
  name: string;
  /** What we can add from the city's words: "5.2 kW", "320 sq ft". */
  size: string | null;
  /** The city's own description, as filed. */
  cityWords: string;
  status: Status;
  /** One word or two, the same everywhere on the page. */
  statusWord: string;
  by: string | null;
};

export type SummaryStep = {
  id: "close" | "watch" | "keep" | "check" | "quake" | "cover";
  title: string;
  why: string;
  /** Where the button goes: a section further down the page, or a link. */
  go: { label: string; to: string };
};

export type HomeSummary = {
  /** The answer first. */
  headline: string;
  /** The specific thing, in a sentence. */
  sub: string;
  /** What it means, labelled Our read: the honest limit of the record, never a verdict on the work. */
  meaning: string;
  facts: { label: string; value: string; status: Status | "total" }[];
  steps: SummaryStep[];
  items: SummaryItem[];
};

// The kinds homeowners use, as the name of the work itself.
const NAME: Record<string, string> = {
  Solar: "Solar panels",
  Roof: "New roof",
  Kitchen: "Kitchen remodel",
  Bathroom: "Bathroom remodel",
  "EV charger or panel": "EV charger or electrical panel",
  "Heating and cooling": "Heating and cooling",
  "Water heater": "New water heater",
  "Windows and doors": "Windows or doors",
  "Pool or spa": "Pool or spa",
  Plumbing: "Plumbing work",
  Electrical: "Electrical work",
  Remodel: "Remodel",
};

const sentence = (s: string) => {
  const t = s.toLowerCase().trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
};

/** "REROOF 28 SQ TEAR OFF, CLASS A COMP SHINGLE" → "New roof". Falls back to the city's first phrase, in sentence case. */
export const plainName = (what: string, type: string | null = null): string => {
  const kind = workKind({ description: what, type });
  if (kind === "ADU or addition") return /\badu\b|accessory dwelling/i.test(what) ? "ADU (backyard home)" : /garage conv/i.test(what) ? "Garage conversion" : "Addition";
  if (NAME[kind]) return NAME[kind];
  const first = what.split(/[,;(]| - /)[0].trim();
  const short = first.length > 42 ? `${first.slice(0, 40).replace(/\s+\S*$/, "")}…` : first;
  return short ? sentence(short) : "Permitted work";
};

/** The work, short, for the middle of a sentence: "water heater", "kitchen remodel", "ADU". */
export const shortName = (what: string, type: string | null = null): string => {
  const short = plainName(what, type).replace(/^New /, "").replace(/ \(backyard home\)$/, "");
  return /^(ADU|EV)\b/.test(short) ? short : short.charAt(0).toLowerCase() + short.slice(1);
};

/** The size of the job, when the city wrote it down: "5.2 kW", "320 sq ft", "50 gal". */
export const sizeOf = (what: string): string | null => {
  const kw = /(\d+(?:\.\d+)?)\s*kw\b/i.exec(what);
  if (kw) return `${kw[1]} kW`;
  const sf = /(\d[\d,]*)\s*(?:sq\.?\s*ft|sf|square feet)\b/i.exec(what);
  if (sf) return `${sf[1]} sq ft`;
  const gal = /(\d+)\s*gal/i.exec(what);
  if (gal) return `${gal[1]} gal`;
  return null;
};

const STATUS: Record<RecordRow["state"], { status: Status; word: string }> = {
  finaled: { status: "done", word: "Signed off" },
  in_progress: { status: "underway", word: "Underway" },
  expired: { status: "unfinished", word: "Never signed off" },
  open: { status: "unfinished", word: "Never signed off" },
  cancelled: { status: "cancelled", word: "Cancelled" },
  unknown: { status: "unknown", word: "Not on record" },
};

const tidy = (s: string) => {
  const t = s.trim();
  if (t !== t.toUpperCase()) return t;
  return t.toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase()).replace(/\b(Llc|Inc|Hvac)\b/g, (m) => (m === "Inc" ? "Inc" : m.toUpperCase()));
};

export const summaryItem = (r: RecordRow): SummaryItem => ({
  permit: r.permit,
  year: r.year,
  name: plainName(r.what, r.detail.type),
  size: sizeOf(`${r.what} ${r.detail.description ?? ""}`),
  // The city's own label for the job ("EV Charger And Service") beats the permit type's
  // boilerplate ("Plumbing, electrical or mechanical work only"), which reads as heating
  // and cooling. Only a label that says nothing ("Building Permit") gives way to the description.
  cityWords: r.what && !/^(building permit|permitted work)$/i.test(r.what.trim()) ? r.what : r.detail.description || r.what,
  status: STATUS[r.state].status,
  statusWord: STATUS[r.state].word,
  by: r.contractor && !/owner/i.test(r.contractor) ? tidy(r.contractor) : r.contractor ? "The owner" : null,
});

const N = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
const count = (n: number) => N[n] ?? String(n);
/** "the 2009 water heater": the work, short, for the middle of a sentence. */
const named = (i: SummaryItem) => `the ${i.year ? `${i.year} ` : ""}${shortName(i.cityWords)}`;

export const homeSummary = (input: {
  rows: RecordRow[];
  reader: Reader;
  buyer?: boolean;
  closeOutHref?: string | null;
  /** Is the house ready (homeReady.ts): the earthquake card and the insurance card, when we read them. */
  ready?: { quake: QuakeRead | null; cover: CoverRead | null };
  /** Only part of the record was read (the city's own file didn't answer): say so, count nothing as the whole. */
  partial?: boolean;
}): HomeSummary => {
  const items = input.rows.map(summaryItem);
  const on = items.filter((i) => i.status !== "cancelled");
  const done = on.filter((i) => i.status === "done");
  const underway = on.filter((i) => i.status === "underway");
  const unfinished = on.filter((i) => i.status === "unfinished");
  const unknown = on.filter((i) => i.status === "unknown");
  const years = on.map((i) => i.year).filter((y): y is number => !!y);
  const since = years.length ? Math.min(...years) : null;
  const home = input.buyer ? "this home" : "your home";

  // 1. The answer.
  let headline: string;
  let sub: string;
  if (!on.length) {
    headline = "No permits found.";
    sub = `We found no permits for ${home} in the city's online records. Work from before they went online may only be in the city's archive.`;
  } else if (unfinished.length) {
    headline = `${count(unfinished.length)} ${unfinished.length === 1 ? "thing" : "things"} worth a closer look.`;
    const lead = unfinished[0];
    sub =
      unfinished.length === 1
        ? `The permit for ${named(lead)} was never signed off by the city.${done.length ? ` ${done.length === 1 ? "The other finished permit is" : "Everything else that finished is"} signed off.` : ""}`
        : `${count(unfinished.length)} permits were never signed off by the city, the newest for ${named(lead)}.`;
  } else if (underway.length) {
    headline = "All clear, with work underway.";
    sub = `Nothing left unfinished. ${underway.length === 1 ? `The permit for ${named(underway[0])} is` : `${count(underway.length)} permits are`} still open with the city, which is normal while work is going on.`;
  } else {
    headline = "All clear on paper.";
    sub = `Every permit on file for ${home} was signed off by the city.${unknown.length ? ` ${count(unknown.length)} ${unknown.length === 1 ? "doesn't" : "don't"} show a status, so we can't say for ${unknown.length === 1 ? "that one" : "those"}.` : ""}`;
  }

  // What it means: our read, said plainly, with the record's limits.
  const meaning = !on.length
    ? "No permits online doesn't mean no work was done. Older permits can live only in the city's paper archive, and some work never got a permit."
    : unfinished.length
      ? `A permit without a final sign-off is worth a question. On its own it doesn't mean the work was bad. It means the record doesn't show the last inspection.${input.buyer ? " Worth asking the seller before you make an offer." : ""}`
      : underway.length
        ? "Open permits are normal while work is going on. The thing to watch is that each one gets its final inspection when the work is done."
        : "That covers the work the city knows about. Anything done without a permit wouldn't show up here.";

  // 2. The numbers behind it.
  const facts: HomeSummary["facts"] = [{ label: since ? `Permits since ${since}` : "Permits on file", value: String(on.length), status: "total" }];
  if (on.length) facts.push({ label: "Signed off", value: String(done.length), status: "done" });
  if (underway.length) facts.push({ label: "Underway", value: String(underway.length), status: "underway" });
  if (unfinished.length || on.length) facts.push({ label: "Never signed off", value: String(unfinished.length), status: "unfinished" });

  // 3. What to do, most urgent first. Never more than three: a quake can cost the house,
  // an unfinished permit comes up at the sale, a permit underway can expire, and an insurance gap
  // only shows when it's too late to fix.
  const steps: SummaryStep[] = [];
  const quake = input.ready?.quake;
  // A retrofit that never got its final is already the close-out step: say it once.
  const quakeIsClose = quake?.status === "unfinished" && unfinished.length > 0 && /seismic|retrofit|brace|bolt/i.test(`${unfinished[0].cityWords} ${unfinished[0].name}`);
  if (quake && !quakeIsClose) steps.push({ id: "quake", title: quake.title, why: quake.sub, go: { label: "See what it takes", to: "#quake" } });
  if (unfinished.length) {
    const lead = unfinished[0];
    steps.push({
      id: "close",
      title: input.buyer ? `Ask the seller about ${named(lead)} permit` : `Get ${named(lead)} permit signed off`,
      why: input.buyer
        ? "Ask before you close. Getting it signed off can mean an inspection, and sometimes opening a wall."
        : "Often it's one final inspection. Until then it stays open on the home's record, and it tends to come up when you sell or pull your next permit.",
      go: { label: input.buyer ? "See the message to send" : "See how to close it out", to: "#close-out" },
    });
  }
  if (underway.length) {
    steps.push({
      id: "watch",
      title: `Get an email when the city moves ${named(underway[0])} permit`,
      why: "Inspections marked done, the final, or an expiry date coming up. So nothing sits open by accident.",
      go: { label: "Keep me posted", to: "#keep-posted" },
    });
  }
  if (input.ready?.cover) {
    steps.push({ id: "cover", title: input.ready.cover.title, why: "What your address is exposed to, and what to ask your insurer.", go: { label: "See the gap", to: "#cover" } });
  }
  if (unknown.length && steps.length < 3) {
    steps.push({
      id: "check",
      title: `Check the ${count(unknown.length).toLowerCase()} ${unknown.length === 1 ? "permit" : "permits"} with no status`,
      why: "The city's record doesn't say if the work was signed off. The city's own permit page may.",
      go: { label: "Open the city's permit search", to: CITY_PERMIT_SEARCH },
    });
  }
  if (!on.length) {
    steps.push({
      id: "check",
      title: "Check the city's archive for older permits",
      why: "San José's older permits are scanned into a separate archive we don't read yet.",
      go: { label: "Open the city's archive", to: CITY_PERMIT_ARCHIVE },
    });
  }
  if (!steps.length) {
    steps.push({
      id: "keep",
      title: on.length ? "Keep this for when you sell" : "Keep this for later",
      why: on.length
        ? "A buyer's agent or inspector will ask what's been done and whether it was signed off. This answers it."
        : "If you ever do work that needs a permit, it will show up here once the city issues it.",
      go: { label: "Share or save it", to: "#share-card" },
    });
  }

  // Only the open-data feeds answered: a few recent permits. Never let them read as the history.
  if (input.partial) {
    headline = "We've only read part of your home's file.";
    sub = `The city's full permit file didn't answer just now, so these are only the ${on.length === 1 ? "one recent permit" : `${on.length} recent permits`} in its open data, not the whole history. Give it a minute and try again.`;
    facts.splice(0, facts.length, { label: "Read so far", value: String(on.length), status: "total" });
  }
  const said = input.partial
    ? "The open data only carries recent permits that are still open or expired. The city's full file has the rest, including the ones that were signed off."
    : meaning;
  return { headline, sub, meaning: said, facts, steps: steps.slice(0, 3), items };
};

/** The one-line explainer, for someone who has never read a permit. Our read. */
export const SIGNED_OFF =
  "A permit is the city's OK to do the work. \"Signed off\" means an inspector came back and checked the finished job. One that was never signed off stays open on the home's record.";
