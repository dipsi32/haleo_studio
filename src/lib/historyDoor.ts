// The way into a home's history once it's theirs: what's inside that this
// page doesn't already show. The inspectors' notes, the documents the city filed, who did
// the work, and the oldest thing on file. Counts only from what we read; a
// zero is left out, never shown as "none". Pure; tested in historyDoor.test.ts.
import type { RecordRow } from "./homeRecord";
import { plainName } from "./homeSummary";

export type HistoryDoor = {
  /** "41" / "inspector notes", in the order they're most worth opening. Empty when we read none. */
  inside: { value: number; label: string }[];
  /** "It goes back to 1962: a new roof." Null without a dated permit. */
  oldest: string | null;
  permits: number;
};

const plural = (n: number, one: string, many = `${one}s`) => (n === 1 ? one : many);

export const historyDoor = (rows: RecordRow[]): HistoryDoor => {
  // Cancelled applications aren't work on the house.
  const real = rows.filter((r) => r.state !== "cancelled");
  const notes = real.reduce((k, r) => k + (r.detail?.inspections?.length ?? 0), 0);
  const scans = real.reduce((k, r) => k + (r.docs?.length ?? 0), 0);
  const crews = new Set(
    real
      .flatMap((r) => (r.contractors?.length ? r.contractors : r.contractor ? [r.contractor] : []))
      .filter((c) => c && !/owner/i.test(c))
      .map((c) => c.trim().toLowerCase()),
  ).size;
  const inside = [
    { value: notes, label: `inspector ${plural(notes, "note")}, word for word` },
    { value: scans, label: `${plural(scans, "document")} from the city's files` },
    { value: crews, label: `${plural(crews, "contractor")}, by name` },
  ].filter((x) => x.value > 0);

  const dated = real.filter((r) => r.year);
  const first = dated.reduce<RecordRow | null>((m, r) => (!m || (r.year as number) < (m.year as number) ? r : m), null);
  const name = first ? plainName(first.what, first.detail?.type ?? null) : null;
  const oldest = first && name ? `It goes back to ${first.year}: ${/^(a|an|the) /i.test(name) || /s$/i.test(name) ? lowerFirst(name) : article(name)}.` : null;

  return { inside, oldest, permits: real.length };
};

const lowerFirst = (s: string) => (/^[A-Z]{2}/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));
const article = (s: string) => `${/^[aeiou]/i.test(s) && !/^u[sn]i/i.test(s) ? "an" : "a"} ${lowerFirst(s)}`;
