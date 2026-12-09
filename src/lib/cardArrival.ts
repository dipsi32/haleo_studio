// The house card's way back: what a friend sees when they open the link on a
// shared card. The link carries three public facts about the shared home (its
// street name, never the house number; how many permits; the earliest year;
// how many lack a final sign-off), so the page and the link preview can say
// "A home on Lenora Ave: 14 permits on file, back to 1960. What's on yours?"
// No imports: functions/house.ts (the link preview) uses this too.

export type CardTeaser = { on: string; permits: number; since: number | null; open: number };

const NUM = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const n = (x: number) => (x < NUM.length ? NUM[x] : String(x));
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "2844 LEXFORD AVE" → "Lexford Ave": only ever the street, so the card's link never gives away a house. */
export const streetName = (street: string) =>
  street
    .trim()
    .replace(/\s+/g, " ")
    .replace(/^\d+[a-z]?\s+/i, "")
    .toLowerCase()
    .replace(/\b([a-z])/g, (m) => m.toUpperCase());

/** The card's link, carrying the teaser. */
export function teaserParams(t: CardTeaser): Record<string, string> {
  return { ref: "card", on: t.on, p: String(t.permits), ...(t.since ? { y: String(t.since) } : {}), ...(t.open ? { u: String(t.open) } : {}) };
}

/** Read back from a link, or null. Anything odd (an edited link) is dropped, never shown. */
export function readTeaser(q: URLSearchParams, now = new Date()): CardTeaser | null {
  if (q.get("ref") !== "card") return null;
  const on = (q.get("on") ?? "").trim();
  const permits = Number(q.get("p"));
  if (!/^[A-Za-z0-9][A-Za-z0-9 .'-]{1,38}$/.test(on) || /^\d+\s/.test(on) || !Number.isInteger(permits) || permits < 0 || permits > 500) return null;
  const y = Number(q.get("y"));
  const since = Number.isInteger(y) && y >= 1900 && y <= now.getFullYear() ? y : null;
  const u = Number(q.get("u") ?? 0);
  const open = Number.isInteger(u) && u > 0 && u <= permits ? u : 0;
  return { on, permits, since, open };
}

/** "14 permits on file, back to 1960" / "no permits on file". */
export function teaserFacts(t: CardTeaser): string {
  if (!t.permits) return "no permits on file";
  const base = `${n(t.permits)} permit${t.permits === 1 ? "" : "s"} on file${t.since && t.permits > 1 ? `, back to ${t.since}` : t.since ? `, from ${t.since}` : ""}`;
  return t.open ? `${base}. ${cap(n(t.open))} never got a final sign-off` : base;
}

/** The friend's headline: what was found on that home, then the question about theirs. */
export function teaserHeadline(t: CardTeaser): { lead: string; turn: string } {
  return { lead: `A home on ${t.on}: ${teaserFacts(t)}.`, turn: "What's on file for yours?" };
}

/** The sender's message, in their voice: the home's own numbers, then the question. "Every one signed off" only when every one was (`done`). */
export function teaserMessage(t: CardTeaser, place: string, link: string, done = t.permits): string {
  const facts = !t.permits
    ? "no permits on file, plus its fire, flood and quake maps"
    : `${n(t.permits)} permit${t.permits === 1 ? "" : "s"}${t.since ? (t.permits > 1 ? ` back to ${t.since}` : ` from ${t.since}`) : ""}${
        t.open ? `, and ${n(t.open)} never got a final sign-off` : done < t.permits ? "" : t.permits === 1 ? ", signed off" : ", every one signed off"
      }`;
  return `Just looked up the city's file on ${place}: ${facts}. Took a minute, free. What's on file for yours? ${link}`;
}
