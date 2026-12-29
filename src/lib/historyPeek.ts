// The home-history card's numbers and the rows it shows: the facts that make
// the history worth having, in this home's own counts. Pure; tested in historyPeek.test.ts.
import type { RecordRow } from "./homeRecord";

const LOOSE = new Set(["expired", "open"]);
export const isLoose = (r: Pick<RecordRow, "state">) => LOOSE.has(r.state);

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** What the city filed under the permits, by kind: "Inspection Notice", "Plans · Building", the rest is permit paperwork. */
export type DocKinds = { inspections: number; plans: number };

/** "36 documents from the city's files (14 inspection notices, 3 sets of plans and the permit paperwork)" */
export const docsPhrase = (total: number, k: DocKinds) => {
  const rest = total - k.inspections - k.plans;
  const parts = [
    k.inspections ? plural(k.inspections, "inspection notice") : null,
    k.plans ? plural(k.plans, "set of plans", "sets of plans") : null,
    rest > 0 && (k.inspections || k.plans) ? "the permit paperwork" : null,
  ].filter(Boolean) as string[];
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}` : parts[0];
  return `${plural(total, "document")} from the city's files${list ? ` (${list})` : ""}`;
};

export const docKinds = (rows: Pick<RecordRow, "docs">[]): DocKinds => {
  const kinds = rows.flatMap((r) => (r.docs ?? []).map((d) => d.kind ?? ""));
  return { inspections: kinds.filter((k) => /inspection/i.test(k)).length, plans: kinds.filter((k) => /^plans\b/i.test(k)).length };
};

export type HistoryPeek = {
  permits: number;
  notes: number;
  /** Documents the city filed under these permits (scanned PDFs), and what they are. */
  scans: number;
  kinds: DocKinds;
  loose: number;
  /** How many have the city's final sign-off: "every one" is said only when this is all of them. */
  signed: number;
  /** "14 permits. 4 inspection results. 36 documents from the city's files." */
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
  const counts = [permits ? `${plural(permits, "permit")}.` : null, notes ? `${plural(notes, "inspection result")}.` : null, scans ? `${plural(scans, "document")} from the city's files.` : null]
    .filter(Boolean)
    .join(" ");
  return {
    permits,
    notes,
    scans,
    kinds: docKinds(real),
    loose,
    signed: real.filter((r) => r.state === "finaled").length,
    counts,
    finding: loose ? (loose === permits && permits > 1 ? "None of them got a final sign-off." : `${loose} never got a final sign-off.`) : null,
    rows: shown,
    rest: morePermits > 0 ? [`${plural(morePermits, "more permit")}`, hiddenLoose > 0 ? `${hiddenLoose} more never signed off` : null].filter(Boolean).join(" · ") : null,
  };
};
