// Around the Block, the app's side: who's doing what near you, sorted for the page, plus
// the one light line that makes it worth sharing. The permit reading itself is shared
// with the edge function (supabase/functions/_shared/blockFeed.ts).
import { money, streetKey, type BlockItem, type BlockKind, type NewsItem } from "../../supabase/functions/_shared/blockFeed";

export { streetKey, buildFeed, buildNews, kindOf, businessOf, placeOf, money, projectTitle, KIND_LABEL } from "../../supabase/functions/_shared/blockFeed";
export type { BlockItem, BlockKind, FeedRow, NewsItem, NewsKind } from "../../supabase/functions/_shared/blockFeed";

export const BLOCK_NAME = "Around the Block";
export const BLOCK_PATH = "/block";

/** Where a block lives: /block?street=Lenora+Ave&zip=95124 (street optional). */
export function blockUrl(street: string | null | undefined, zip: string, from?: string): string {
  const q = new URLSearchParams();
  const s = (street ?? "").trim().replace(/^\d+[A-Za-z]?\s+/, "");
  if (s) q.set("street", s);
  q.set("zip", zip);
  if (from) q.set("from", from);
  return `${BLOCK_PATH}?${q}`;
}

const DAY = 864e5;
const daysAgo = (iso: string | null, now: Date) => (iso ? Math.floor((now.getTime() - new Date(`${iso}T12:00:00`).getTime()) / DAY) : Infinity);

export type BlockView = {
  street: BlockItem[];
  week: BlockItem[];
  rest: BlockItem[];
  tally: { kind: BlockKind; n: number }[];
  total: number;
};

/** On your street first, then what the city issued this week, then everything else in the ZIP. */
export function viewOf(items: BlockItem[], street: string | null | undefined, now = new Date()): BlockView {
  const key = street ? streetKey(street) : "";
  const mine = key ? items.filter((i) => i.streetKey === key) : [];
  const others = items.filter((i) => !mine.includes(i));
  const week = others.filter((i) => daysAgo(i.issued, now) <= 7);
  const rest = others.filter((i) => !week.includes(i));
  const counts = new Map<BlockKind, number>();
  for (const i of items) if (i.kind !== "other") counts.set(i.kind, (counts.get(i.kind) ?? 0) + 1);
  const tally = [...counts.entries()].map(([kind, n]) => ({ kind, n })).sort((a, b) => b.n - a.n);
  return { street: mine, week, rest, tally, total: items.length };
}

/** Plural nouns for the headline: "63 water heaters". */
const NOUN: Partial<Record<BlockKind, [string, string]>> = {
  "water-heater": ["water heater", "water heaters"],
  roof: ["new roof", "new roofs"],
  solar: ["solar roof", "solar roofs"],
  battery: ["home battery", "home batteries"],
  electrical: ["panel upgrade", "panel upgrades"],
  ev: ["EV charger", "EV chargers"],
  "heat-pump": ["heat pump", "heat pumps"],
  ac: ["AC install", "AC installs"],
  furnace: ["furnace or duct job", "furnace and duct jobs"],
  plumbing: ["plumbing job", "plumbing jobs"],
  sewer: ["sewer line", "sewer lines"],
  "kitchen-bath": ["kitchen or bath refresh", "kitchen and bath refreshes"],
  remodel: ["remodel", "remodels"],
  addition: ["addition", "additions"],
  adu: ["backyard home", "backyard homes"],
  "new-home": ["new home", "new homes"],
  seismic: ["earthquake bolting", "earthquake boltings"],
  foundation: ["foundation repair", "foundation repairs"],
  demolition: ["demolition", "demolitions"],
};
export const noun = (kind: BlockKind, n: number) => {
  const [one, many] = NOUN[kind] ?? ["project", "projects"];
  return `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;
};

/** What a ZIP is "into" right now: a little fun, every number the city's. */
const ERA: Partial<Record<BlockKind, string>> = {
  "water-heater": "its hot-shower era",
  roof: "its new-roof era",
  solar: "its sunshine era",
  battery: "its keep-the-lights-on era",
  "heat-pump": "its heat-pump era",
  ac: "its stay-cool era",
  addition: "its more-room era",
  adu: "its backyard-home era",
  remodel: "its remodel era",
  "kitchen-bath": "its new-faucet era",
  electrical: "its power-up era",
  ev: "its plug-in era",
};
export function headline(zip: string, v: BlockView): string {
  const top = v.tally[0];
  if (!top) return `It's quiet in ${zip} right now.`;
  const era = ERA[top.kind];
  return era ? `${zip} is in ${era}: ${noun(top.kind, top.n)} underway.` : `${zip} right now: ${noun(top.kind, top.n)} underway.`;
}

/** "15 days ago", "today": how fresh a permit is. */
export function freshness(iso: string | null, now = new Date()): string {
  const d = daysAgo(iso, now);
  if (!Number.isFinite(d)) return "date not on file";
  if (d <= 0) return "issued today";
  if (d === 1) return "issued yesterday";
  if (d < 14) return `issued ${d} days ago`;
  const [y, m] = (iso as string).split("-");
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `issued ${MONTHS[Number(m) - 1]} ${y}`;
}

/** What they post back to the thread. */
export function shareText(street: string | null | undefined, zip: string, v: BlockView, news: NewsItem[] = []): string {
  const where = street ? street.replace(/^\d+[A-Za-z]?\s+/, "") : zip;
  const mine = v.street.slice(0, 2).map((i) => `${i.address}: ${i.label.toLowerCase()}`);
  // Lead with the news a neighbor would pass on, then their street.
  const top = news.slice(0, 2).map(newsLine);
  const lines = [...top, ...mine];
  return [`What's going on around ${where}, from the city's records:`, ...(lines.length ? lines : v.tally.slice(0, 3).map((t) => noun(t.kind, t.n)))].join("\n");
}

/** One line of news for a post: "Good Samaritan parking garage (2333 Samaritan Dr): $37M in permits". */
export function newsLine(n: NewsItem): string {
  if (n.kind === "big") return `${n.title} at ${n.address}: ${money(n.value ?? 0)} in permits`;
  return n.title;
}

/** Where "Thinking about one too?" goes: /find with the job it knows, or their own words for the rest. */
export function findFor(kind: BlockKind, label: string): { job: "kitchen" | "bathroom" | "adu" | "roof" | "other"; words: string | null } {
  if (kind === "roof") return { job: "roof", words: null };
  if (kind === "adu") return { job: "adu", words: null };
  if (kind === "kitchen-bath") return { job: "bathroom", words: null };
  if (kind === "remodel" && /kitchen/i.test(label)) return { job: "kitchen", words: null };
  if (kind === "remodel" && /bath/i.test(label)) return { job: "bathroom", words: null };
  return { job: "other", words: label.toLowerCase() };
}
