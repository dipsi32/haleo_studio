// The city's stamp: each permit, read as whether it got its final sign-off (the inspector's
// stamp on finished work), and for the ones that didn't, which to look at first. Pure, so
// the permit history (PermitTimeline) and its tally say the same thing. Tested.
//
// Honest by construction: "Look at this first" is our read of what the work touches
// (walls, wiring, roof, gas and sewer lines: baseTier 1), never a claim the work is unsafe.
import type { RecordRow } from "./homeRecord";
import { baseTier, isLoose, plainScope, standing, whyItMatters } from "./homeTriage";

export type StampKind = "first" | "close" | "sealed" | "underway" | "none" | "record";
export type Stamp = {
  kind: StampKind;
  /** "Signed off", "Look at this first". */
  label: string;
  /** The city's own words for where it stands: "Signed off Mar 2025", "Expired Jan 2024, no final". */
  city: string;
  /** Why it's graded so, for the ones that need something: "Electrical work, mostly inside the walls." */
  why: string | null;
};

export function stampOf(r: RecordRow): Stamp {
  if (isLoose(r)) {
    const first = baseTier(r) === 1;
    return { kind: first ? "first" : "close", label: first ? "Look at this first" : "Worth closing out", city: standing(r), why: whyItMatters(r) };
  }
  if (r.state === "finaled") return { kind: "sealed", label: "Signed off", city: standing(r), why: null };
  if (r.state === "in_progress") return { kind: "underway", label: "Underway", city: "Open under two years, final not due yet", why: null };
  if (r.state === "cancelled") return { kind: "none", label: "Nothing to do", city: "Cancelled", why: null };
  // Mostly older permits the city closed with no final on record. Say exactly that, no more.
  const rest = r.stateLabel.replace(/^closed,\s*/i, "");
  return { kind: "record", label: /^closed/i.test(r.stateLabel) ? "Closed" : "On file", city: rest.charAt(0).toUpperCase() + rest.slice(1), why: null };
}

export type Group = "attention" | "sealed" | "rest";
export const groupOf = (k: StampKind): Group => (k === "first" || k === "close" ? "attention" : k === "sealed" ? "sealed" : "rest");

export type Tally = { first: number; close: number; sealed: number; underway: number; none: number; record: number; total: number };

export function tallyOf(rows: RecordRow[]): Tally {
  const t: Tally = { first: 0, close: 0, sealed: 0, underway: 0, none: 0, record: 0, total: rows.length };
  for (const r of rows) t[stampOf(r).kind] += 1;
  return t;
}

const WORD = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const word = (n: number) => WORD[n] ?? String(n);
const lower = (s: string) => (/^[A-Z][A-Z0-9]/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));

/**
 * The section's lead, in the stamp's terms: how many have it, how many never got it,
 * and which to start with. Plain enough to read aloud.
 */
export function stampLead(rows: RecordRow[]): string {
  const t = tallyOf(rows);
  const missing = t.first + t.close;
  const intro = "When an inspector signs off finished work, the permit gets the city's final stamp.";
  if (!missing) {
    const has = t.sealed && t.sealed === t.total - t.none ? "Every one that went ahead has it." : `${word(t.sealed)} ${t.sealed === 1 ? "has" : "have"} it, and none is missing one.`;
    return `${intro} ${has}${t.underway ? ` ${word(t.underway)} ${t.underway === 1 ? "is" : "are"} still underway.` : ""}`;
  }
  const start = rows.find((r) => stampOf(r).kind === "first") ?? rows.find((r) => stampOf(r).kind === "close")!;
  const old = t.record ? ` ${word(t.record)} older ${t.record === 1 ? "one was" : "ones were"} closed with no final on record.` : "";
  return `${intro} ${word(t.sealed)} of yours ${t.sealed === 1 ? "has" : "have"} it. ${word(missing)} never got it: start with the ${start.year ? `${start.year} ` : ""}${lower(plainScope(start))}.${old}`;
}
