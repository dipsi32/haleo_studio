// The paid history shows only the newest few permits on screen, so the page stays calm;
// the PDF carries every one. This is the line under the fold. Pure; historyFold.test.ts.
import type { RecordRow } from "./homeRecord";

/** How many permits the history page shows before the fold. */
export const ON_SCREEN = 3;

/** "14 more permits, back to 1960, are in your PDF." What's past the fold, said plainly. */
export const foldLine = (rows: Pick<RecordRow, "year">[], shown: number): string | null => {
  const rest = rows.slice(shown);
  if (!rest.length) return null;
  const oldest = rest.reduce<number | null>((m, x) => (x.year && (!m || x.year < m) ? x.year : m), null);
  return `${rest.length} more ${rest.length === 1 ? "permit" : "permits"}${oldest ? `, back to ${oldest},` : ""} ${rest.length === 1 ? "is" : "are"} in your PDF.`;
};
