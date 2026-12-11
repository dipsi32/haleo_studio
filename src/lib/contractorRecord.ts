// A contractor's city record: what San José's own permit data says about them,
// in plain words, and nothing it doesn't (docs/contractor-city-record.md).
//
// What the city publishes: three open-data feeds, active, under inspection and
// expired. What it doesn't: finished, signed-off permits. Those simply leave the
// feeds. So we never show a sign-off rate (it would count only the misses), and
// we only call a status current when we saw it in the feeds recently.
//
// Pure; tested in contractorRecord.test.ts. (Not cityRecord.ts, which is a home's record from the city portal.)
import { workKind } from "./houseReport";
import { streetOf } from "./areaContractors";

export type RecordPermit = {
  issued_date: string | null;
  status: string | null;
  address: string | null;
  description: string | null;
  work_type: string | null;
  seen_at?: string | null;
};

export type RecordItem = { street: string | null; kind: string; year: number | null };

export type ContractorRecord = {
  /** Every permit we hold for them, and the year of the first. */
  total: number;
  since: number | null;
  latest: string | null;
  /** Whether we read the city's current status for any of them recently. */
  current: boolean;
  /** Under city inspection now, issued in the last two years. */
  underway: number;
  /** Under inspection but issued more than two years ago: still open. */
  longOpen: RecordItem[];
  /** Expired before the city signed off. */
  expired: RecordItem[];
};

const DAY = 864e5;
/** A status we saw longer ago than this may have changed: the permit could have been signed off since. */
export const FRESH_DAYS = 21;
const OPEN_YEARS = 2;

type State = "underway" | "expired" | "other";
const stateOf = (status: string | null): State =>
  /inspection/i.test(status ?? "") ? "underway" : /expired/i.test(status ?? "") ? "expired" : "other";

const itemOf = (p: RecordPermit): RecordItem => {
  const k = workKind({ description: p.description, type: p.work_type });
  const y = Number(p.issued_date?.slice(0, 4));
  return {
    street: streetOf(p.address),
    kind: k === "Other work" ? "Permitted work" : k,
    year: Number.isFinite(y) && y > 1900 ? y : null,
  };
};

export const contractorRecord = (permits: RecordPermit[], o: { now?: Date } = {}): ContractorRecord => {
  const now = (o.now ?? new Date()).getTime();
  const dated = permits.filter((p) => p.issued_date);
  const years = dated.map((p) => Number(p.issued_date!.slice(0, 4))).filter((y) => y > 1900);
  const latest = dated.map((p) => p.issued_date!).sort().at(-1) ?? null;
  const fresh = permits.filter((p) => p.seen_at && now - new Date(p.seen_at).getTime() <= FRESH_DAYS * DAY);
  const age = (p: RecordPermit) => (p.issued_date ? (now - new Date(p.issued_date).getTime()) / (365.25 * DAY) : Infinity);
  const newestFirst = (a: RecordPermit, b: RecordPermit) => String(b.issued_date ?? "").localeCompare(String(a.issued_date ?? ""));
  return {
    total: permits.length,
    since: years.length ? Math.min(...years) : null,
    latest,
    current: fresh.length > 0,
    underway: fresh.filter((p) => stateOf(p.status) === "underway" && age(p) < OPEN_YEARS).length,
    longOpen: fresh.filter((p) => stateOf(p.status) === "underway" && age(p) >= OPEN_YEARS).sort(newestFirst).map(itemOf),
    expired: fresh.filter((p) => stateOf(p.status) === "expired").sort(newestFirst).map(itemOf),
  };
};

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "Kitchen on Willow St, 2019" */
export const itemLine = (i: RecordItem) => [i.kind, i.street ? `on ${i.street}` : null].filter(Boolean).join(" ") + (i.year ? `, ${i.year}` : "");

/** The facts, one line each, in the order a homeowner weighs them. Empty when we hold nothing. */
export const recordLines = (r: ContractorRecord, likeYours?: { count: number; word: string } | null): string[] => {
  if (!r.total) return [];
  const lines = [
    `${plural(r.total, "permit")} in San José${r.since ? ` since ${r.since}` : ""}${likeYours && likeYours.count > 0 ? `, ${likeYours.count} for ${likeYours.word}` : ""}`,
  ];
  if (!r.current) return lines;
  if (r.underway) lines.push(`${plural(r.underway, "job")} under city inspection right now`);
  if (r.expired.length) lines.push(`${plural(r.expired.length, "permit")} expired before the city signed off`);
  if (r.longOpen.length) lines.push(`${plural(r.longOpen.length, "permit")} still open after ${OPEN_YEARS}+ years`);
  return lines;
};

/** What the city doesn't publish, said once, so nobody reads a gap as a verdict. */
export const RECORD_LIMIT =
  "San José publishes open, in-progress and expired permits, not finished ones. So this shows what's still open or expired, not how many jobs they finished. It's what they filed with the city, not how well they built.";

/** The question worth asking, written for this contractor, when the record has one. */
export const recordQuestion = (r: ContractorRecord): string | null => {
  const e = r.expired[0];
  if (e) return `Ask them about the ${itemLine(e).replace(/^(\w)/, (m) => m.toLowerCase())} permit: it expired before the city signed off. There's often a simple reason, and a good contractor will have one.`;
  const o = r.longOpen[0];
  if (o) return `Ask them about the ${itemLine(o).replace(/^(\w)/, (m) => m.toLowerCase())} permit: it's been open with the city for over ${OPEN_YEARS} years.`;
  return null;
};

/** What a neighbor can post back to the thread: the facts and where they came from. */
export const shareText = (name: string, r: ContractorRecord, url: string): string => {
  const facts = recordLines(r);
  return `${name}, from San José's permit records: ${facts.join(". ")}. ${url}`;
};
