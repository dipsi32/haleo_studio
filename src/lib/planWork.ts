// The "Planning work on this home?" note at the end of a home's history
// (/house/history). One fact from this home's own record, said the way a
// friend would: permits without a final sign-off are worth raising at the
// first visit. Nothing here is a code rule or a guess about what they cost.

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];

type Row = { state: string; year?: number | null };

/** Permits on the record with no final sign-off yet (expired or still open). */
export function unsigned(rows: Row[]): { n: number; years: number[] } {
  const loose = rows.filter((r) => r.state === "expired" || r.state === "open");
  const years = [...new Set(loose.map((r) => r.year).filter((y): y is number => typeof y === "number"))].sort((a, b) => a - b);
  return { n: loose.length, years };
}

/** "Two permits here don't have a final sign-off yet (1998, 2004)." or null when every one is signed off. */
export function unsignedLine(rows: Row[]): string | null {
  const { n, years } = unsigned(rows);
  if (!n) return null;
  const count = n < WORDS.length ? WORDS[n] : String(n);
  const when = years.length ? ` (${years.length > 3 ? `${years[0]} to ${years[years.length - 1]}` : years.join(", ")})` : "";
  return `${count} ${n === 1 ? "permit here doesn't" : "permits here don't"} have a final sign-off yet${when}.`;
}
