// The home-history card's numbers and the rows it shows: the facts that make
// the history worth having, in this home's own counts. Pure; tested in historyPeek.test.ts.
import type { RecordRow } from "./homeRecord";

const LOOSE = new Set(["expired", "open"]);
export const isLoose = (r: Pick<RecordRow, "state">) => LOOSE.has(r.state);

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export type HistoryPeek = {
  permits: number;
  notes: number;
  scans: number;
  loose: number;
  /** "14 permits. 4 inspection notes. 36 city scans." */
  counts: string;
  /** "3 never got a final sign-off." — the city's fact, said plainly. Null when everything closed. */
  finding: string | null;
  /** Up to `n` real rows, newest first, with the unfinished ones pulled into view. */
  rows: RecordRow[];
  /** "11 more permits · 1 more never signed off" */
  rest: string | null;
};

export const historyPeek = (all: RecordRow[], n = 3): HistoryPeek => {
  // Cancelled applications aren't work on the house.
  const real = all.filter((r) => r.state !== "cancelled");
  const permits = real.length;
  const notes = real.reduce((k, r) => k + (r.detail?.inspections?.length ?? 0), 0);
  const scans = real.reduce((k, r) => k + (r.docs?.length ?? 0), 0);
  const loose = real.filter(isLoose).length;

  // The newest permit, then the unfinished ones, then whatever else is newest: a signed-off
  // row beside the unfinished ones shows the difference, and nothing unfinished hides behind finished work.
  const picks = [...new Set([real[0], ...real.filter(isLoose), ...real].filter(Boolean))].slice(0, n);
  const shown = picks.sort((a, b) => real.indexOf(a) - real.indexOf(b));

  const hiddenLoose = loose - shown.filter(isLoose).length;
  const morePermits = permits - shown.length;
  const counts = [permits ? `${plural(permits, "permit")}.` : null, notes ? `${plural(notes, "inspection note")}.` : null, scans ? `${plural(scans, "city scan")}.` : null]
    .filter(Boolean)
    .join(" ");
  return {
    permits,
    notes,
    scans,
    loose,
    counts,
    finding: loose ? (loose === permits && permits > 1 ? "None of them got a final sign-off." : `${loose} never got a final sign-off.`) : null,
    rows: shown,
    rest: morePermits > 0 ? [`${plural(morePermits, "more permit")}`, hiddenLoose > 0 ? `${hiddenLoose} more never signed off` : null].filter(Boolean).join(" · ") : null,
  };
};
