/**
 * The job list on the home history: everything worth a contractor's visit, gathered in
 * one place so it goes out as one bigger job. Aged parts to replace, the tune-ups on their
 * service stickers, and permits with no final sign-off that a contractor can close out
 * while they're there.
 *
 * Why one list: a homeowner would rather live through one disruption than three, and a
 * job with several pieces is worth a contractor's drive. The crews shown for it are the
 * ones in the ZIP who've pulled permits for the most of it, counted from the city's
 * records, never rated.
 * Pure; tested in jobList.test.ts. Drawn by components/house/JobList.tsx.
 */
import { onStreet, type AreaCrew } from "./areaContractors";
import type { RecordRow } from "./homeRecord";
import {
  monthYear,
  shortName,
  systemKeys,
  tradeFor,
  type SystemKey,
} from "./homeTriage";
import type { Aged, Tuneup } from "./houseAge";
import { isCurrent } from "./projectCrews";

export type JobKind = "replace" | "tune" | "closeout";

export type JobItem = {
  /** "replace:water-heater", "tune:solar", "closeout:2016-104140 RS" */
  key: string;
  kind: JobKind;
  /** "Water heater: replace it" */
  title: string;
  /** "18 years old, from 2008" */
  detail: string;
  /** "plumber" */
  trade: string;
  /** The city's kinds of work that count as doing this (workKind), for matching crews. */
  kinds: string[];
  /** True: we put it there from their records (startingList). False: they added it. Missing: saved before we tracked it. */
  suggested?: boolean;
};

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function replaceItem(a: Aged): JobItem {
  return {
    key: `replace:${a.part.key}`,
    kind: "replace",
    title: `${a.part.name}: replace it`,
    detail:
      a.year !== null
        ? `${a.age} years old, from ${a.year}`
        : "Can't date it from the permits",
    trade: a.part.trade,
    kinds: a.part.kinds,
  };
}

export function tuneItem(a: Aged, t: Tuneup): JobItem {
  return {
    key: `tune:${a.part.key}`,
    kind: "tune",
    title: `${a.part.name}: ${lower(t.title)}`,
    detail: t.when,
    trade: a.part.trade,
    kinds: a.part.kinds,
  };
}

/** The city's kinds of work for each system a permit touches. */
const SYSTEM_KINDS: Record<SystemKey, string[]> = {
  roof: ["Roof", "Solar"],
  electrical: ["EV charger or panel", "Electrical"],
  hvac: ["Heating and cooling"],
  plumbing: ["Plumbing", "Water heater"],
  structure: ["Remodel", "ADU or addition", "Kitchen", "Bathroom"],
};

export function closeoutItem(r: RecordRow): JobItem {
  const kinds = [...new Set(systemKeys(r).flatMap((k) => SYSTEM_KINDS[k]))];
  const when =
    r.state === "expired" && monthYear(r.detail.expires)
      ? `expired ${monthYear(r.detail.expires)}`
      : "still open";
  return {
    key: `closeout:${r.permit ?? `${r.year}-${r.what}`}`,
    kind: "closeout",
    title: `Close out the ${r.year ?? ""} ${shortName(r)} permit`.replace(
      /\s+/g,
      " ",
    ),
    detail: `Permit ${r.permit ?? "number not on file"}, ${when}, no final inspection`,
    trade: tradeFor(r),
    kinds: kinds.length ? kinds : ["Remodel"],
  };
}

/**
 * Where the list starts: what's past its typical life or in its last stretch, plus the open
 * permits in the same trades (the crew is already coming). Never a tune-up on its own: those
 * are theirs to add.
 */
export function startingList(parts: Aged[], open: RecordRow[]): JobItem[] {
  const replace = parts
    .filter((a) => a.status === "past" || a.status === "due")
    .map(replaceItem);
  if (!replace.length) return [];
  const kinds = new Set(replace.flatMap((i) => i.kinds));
  const closeouts = open
    .map(closeoutItem)
    .filter((i) => i.kinds.some((k) => kinds.has(k)));
  return [...replace, ...closeouts];
}

export type ListCrew = {
  crew: AreaCrew;
  /** The items on the list they've pulled permits for. */
  covers: JobItem[];
  mine: boolean;
  /** Their latest permit for any of it. */
  latest: string | null;
  /** Picked to cover part of the list no one before them had. */
  fills: boolean;
};

/**
 * The crews to ask, so every item on the list has someone who's done it: the crew who's
 * pulled permits for the most of what's still uncovered, again and again (their street
 * first, then still working, then the most permits for it), then the next best to compare.
 * `fills` marks the crews picked to cover something; the rest are there for a second quote.
 */
export function crewsForList(
  crews: AreaCrew[],
  items: JobItem[],
  street: string | null,
  limit = 5,
  now = new Date(),
): ListCrew[] {
  if (!items.length) return [];
  const has = (c: AreaCrew, i: JobItem) =>
    i.kinds.some((k) => (c.kindCounts?.[k] ?? 0) > 0);
  const permits = (c: AreaCrew) =>
    [...new Set(items.flatMap((i) => i.kinds))].reduce(
      (n, k) => n + (c.kindCounts?.[k] ?? 0),
      0,
    );
  const pool = crews
    .map((crew) => {
      const covers = items.filter((i) => has(crew, i));
      const latest =
        [...new Set(covers.flatMap((i) => i.kinds))]
          .map((k) => crew.kindLatest?.[k] ?? "")
          .sort()
          .pop() || null;
      return {
        crew,
        covers,
        mine: onStreet(crew, street),
        latest,
        fills: false,
      };
    })
    .filter((x) => x.covers.length > 0);
  const tie = (a: ListCrew, b: ListCrew) =>
    Number(b.mine) - Number(a.mine) ||
    Number(isCurrent(b.latest, now)) - Number(isCurrent(a.latest, now)) ||
    permits(b.crew) - permits(a.crew);
  const picked: ListCrew[] = [];
  const open = new Set(items.map((i) => i.key));
  while (open.size && picked.length < limit) {
    const gain = (x: ListCrew) =>
      x.covers.filter((i) => open.has(i.key)).length;
    const best = pool
      .filter((x) => !picked.includes(x) && gain(x) > 0)
      .sort((a, b) => gain(b) - gain(a) || tie(a, b))[0];
    if (!best) break;
    best.fills = true;
    best.covers.forEach((i) => open.delete(i.key));
    picked.push(best);
  }
  const rest = pool
    .filter((x) => !picked.includes(x))
    .sort((a, b) => b.covers.length - a.covers.length || tie(a, b));
  return [...picked, ...rest].slice(0, limit);
}

/** Who's ticked to start: the crews that cover the list, topped up to three so there's something to compare. */
export const defaultPicks = (list: ListCrew[]) => {
  const fill = list.filter((x) => x.fills);
  return [...fill, ...list.filter((x) => !x.fills)].slice(
    0,
    Math.max(3, fill.length),
  );
};

/** True when one crew has pulled permits for everything on the list. */
export const oneCrew = (list: ListCrew[], items: JobItem[]) =>
  list.some((x) => x.covers.length === items.length);

/** "the water heater", "the open 2008 permit" */
const shortOf = (i: JobItem) =>
  i.kind === "closeout"
    ? `the open ${i.title.match(/\d{4}/)?.[0] ?? ""} permit`.replace("  ", " ")
    : `the ${i.title.split(":")[0].toLowerCase()}`;

const and = (xs: string[]) =>
  xs.length < 2
    ? xs.join("")
    : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;

/**
 * What a crew is asked for: the items they've done, and a line on the rest, so they see the
 * size of what's happening at the house without being asked to quote work they don't do.
 */
export function askFor(
  x: ListCrew | undefined,
  items: JobItem[],
): { lines: string[]; also: string | null } {
  const mine = x
    ? items.filter((i) => x.covers.some((c) => c.key === i.key))
    : items;
  const others = items.filter((i) => !mine.includes(i));
  return {
    lines: requestLines(mine.length ? mine : items),
    also:
      others.length && mine.length
        ? `I'm also lining up ${and(others.map(shortOf))} for the same stretch, so the work could overlap.`
        : null,
  };
}

const WORDS = [
  "no",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
];
const word = (n: number) => WORDS[n] ?? String(n);

/** "Four jobs to consider": theirs to weigh, not a plan we made for them. */
export const listTitle = (n: number) =>
  `${cap(word(n))} ${n === 1 ? "job" : "jobs"} to consider`;

/**
 * The line under the title. Who started the list, and who's in charge of it now: them.
 * Nothing is sent to anyone until they choose who and press send.
 */
export function listSub(items: JobItem[]): string {
  const ours = items.filter((i) => i.suggested).length;
  // Saved before we kept track of who added what: don't guess.
  const known = items.some((i) => i.suggested !== undefined);
  const lead = !known
    ? "This list is yours."
    : ours === items.length
      ? `We started ${items.length === 1 ? "it with the one thing" : `it with the ${word(items.length)} things`} your records point to.`
      : ours > 0
        ? "Some of these came from your records, the rest you added."
        : "Everything here, you added.";
  return `${lead} Keep what matters to you, take off what doesn't, add more with "Add to job list" above. Nothing goes to anyone until you send it.`;
}

/** "Covers 2 of your 3: water heater, furnace" */
export function coverLine(x: ListCrew, total: number): string {
  const names = [
    ...new Set(
      x.covers.map((i) =>
        i.kind === "closeout" ? "permit closeout" : i.title.split(":")[0],
      ),
    ),
  ];
  return `${x.covers.length === total ? `Permits for all ${total}` : `Permits for ${x.covers.length} of your ${total}`}: ${names.join(", ").toLowerCase()}`;
}

/** The one-line read on the list, from what the records show about who's done it. */
export function bundleNote(
  items: JobItem[],
  list: ListCrew[],
  zip: string,
): string | null {
  if (items.length < 2) return null;
  const all = list.find((x) => x.covers.length === items.length);
  if (all)
    return `${all.crew.name} has pulled permits for all of it. One crew, one visit, one stretch of disruption instead of several.`;
  const fill = list.filter((x) => x.fills).length;
  if (fill > 1)
    return `No one in ${zip} has permits for all of it, so each crew below gets their part and hears the rest is happening the same weeks. Fewer disruptions for you, a bigger job for them.`;
  return "Done together, it's one bigger job: worth a contractor's drive, and fewer weeks of people in your house.";
}

/** The list as it goes in the quote request, one line each. */
export const requestLines = (items: JobItem[]) =>
  items.map((i) => `${cap(i.title)} (${lower(i.detail)})`);
