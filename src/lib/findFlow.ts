// "Find the three who fit" (/find, docs/find-flow.md): the homeowner says the
// project in one sentence, sees the three who fit, answers two taps, adds
// photos if they like, and sends. This file holds the words and the mapping
// from those taps to the brief (IntakeData) that every contractor receives.
// Pure; tested in findFlow.test.ts.
// Types only: intake.ts itself loads the photo converters, which a test can't.
import type { IntakeData, ProjectGoal, Room, Timeline } from "./intake";
import type { RoomSize } from "./roomFacts";
import { sizeBuckets } from "./roomFacts";
import { JOBS, type JobKey } from "./projectCrews";
import { houseAddress } from "./houseLookup";

export type Vibe = { key: string; label: string };

/** The sentence for each job: "I'd love my [kitchen] to feel [more open]." */
export type Madlib = {
  /** Words before the job token. */
  before: string;
  /** The job token, as it reads in the sentence. */
  noun: string;
  /** Words between the job and the vibe. */
  link: string;
  vibes: Vibe[];
};

export const MADLIB: Record<JobKey, Madlib> = {
  kitchen: {
    before: "I'd love my",
    noun: "kitchen",
    link: "to feel",
    vibes: [
      { key: "open", label: "more open" },
      { key: "cook", label: "easier to cook in" },
      { key: "bright", label: "brighter" },
      { key: "ours", label: "like it's finally ours" },
      { key: "sell", label: "ready to sell" },
    ],
  },
  bathroom: {
    before: "I'd love my",
    noun: "bathroom",
    link: "to feel",
    vibes: [
      { key: "spa", label: "like a spa" },
      { key: "clean", label: "easier to keep clean" },
      { key: "safe", label: "safe as we get older" },
      { key: "bright", label: "brighter" },
      { key: "sell", label: "ready to sell" },
    ],
  },
  adu: {
    before: "I'd love",
    noun: "an ADU or addition",
    link: "for",
    vibes: [
      { key: "family", label: "family to live in" },
      { key: "rent", label: "rental income" },
      { key: "space", label: "room to grow" },
      { key: "office", label: "a home office" },
    ],
  },
  garage: {
    before: "I'd love to turn",
    noun: "my garage",
    link: "into",
    vibes: [
      { key: "home", label: "a place to live" },
      { key: "rent", label: "a rental" },
      { key: "office", label: "a home office" },
      { key: "studio", label: "a studio" },
    ],
  },
  roof: {
    before: "I'd love a",
    noun: "roof",
    link: "that's",
    vibes: [
      { key: "dry", label: "leak-free" },
      { key: "solar", label: "ready for solar" },
      { key: "long", label: "good for decades" },
      { key: "sell", label: "ready to sell" },
    ],
  },
  other: {
    before: "I'd love",
    noun: "something fixed",
    link: "so it's",
    vibes: [
      { key: "good", label: "done for good" },
      { key: "safe", label: "safe" },
      { key: "new", label: "like new" },
      { key: "sell", label: "ready to sell" },
    ],
  },
};

/** The job tokens, in the order a homeowner thinks of them. */
export const JOB_TOKENS: { key: JobKey; label: string }[] = JOBS.map((j) => ({ key: j.key, label: j.key === "other" ? "Something else" : j.label }));

export const vibeOf = (job: JobKey, key: string | null | undefined): Vibe | null => MADLIB[job].vibes.find((v) => v.key === key) ?? null;

/** "I'd love my kitchen to feel more open." Without a vibe, the sentence stops at the job. */
export function sentence(job: JobKey, vibe?: string | null): string {
  const m = MADLIB[job];
  const v = vibeOf(job, vibe);
  return v ? `${m.before} ${m.noun} ${m.link} ${v.label}.` : `${m.before} ${m.noun}.`;
}

/** Where the sentence lands: /find?street=…&zip=…&job=kitchen&vibe=open */
export function findUrl(o: { street: string; zip: string; job: JobKey; vibe?: string | null }): string {
  const q = new URLSearchParams({ street: o.street.trim().replace(/\s+/g, " "), zip: o.zip.trim(), job: o.job });
  if (o.vibe) q.set("vibe", o.vibe);
  return `/find?${q.toString()}`;
}

// ───── Two quick things: the space, and when ─────

/** What the project is, in the brief's own terms. */
export function roomsFor(job: JobKey): { rooms: Room[]; goals: ProjectGoal[]; room: Room } {
  switch (job) {
    case "kitchen":
      return { rooms: ["kitchen"], goals: [], room: "kitchen" };
    case "bathroom":
      return { rooms: ["bathroom"], goals: [], room: "bathroom" };
    case "adu":
      return { rooms: [], goals: ["adu-addition"], room: "addition" };
    case "garage":
      return { rooms: [], goals: ["garage-conversion"], room: "addition" };
    case "roof":
      return { rooms: [], goals: ["roof"], room: "other" };
    default:
      return { rooms: [], goals: ["other-job"], room: "other" };
  }
}

export type SizeOption = { value: RoomSize["bucket"]; label: string; range?: string };

/** "How big is the space?", in terms that fit the job. A roof is the home's size; an ADU, the new space. */
export function sizeOptions(job: JobKey): { question: string; options: SizeOption[] } {
  const unsure: SizeOption = { value: "unsure", label: "Not sure" };
  if (job === "adu" || job === "garage")
    return {
      question: job === "garage" ? "How big is the garage?" : "How big a space are you picturing?",
      options: [
        { value: "small", label: job === "garage" ? "One car" : "Studio", range: job === "garage" ? "about 250 sq ft" : "under 500 sq ft" },
        { value: "medium", label: job === "garage" ? "Two cars" : "One bedroom", range: job === "garage" ? "about 400 sq ft" : "500–800 sq ft" },
        { value: "large", label: job === "garage" ? "Bigger" : "Two bedrooms", range: job === "garage" ? "500+ sq ft" : "800–1,200 sq ft" },
        unsure,
      ],
    };
  const room = job === "kitchen" ? "kitchen" : job === "bathroom" ? "bathroom" : job === "roof" ? "full-home" : null;
  return {
    question: job === "roof" ? "How big is the house?" : job === "other" ? "How big is the area?" : `How big is the ${job}?`,
    options: [...sizeBuckets(room).map((b) => ({ value: b.value, label: b.label, range: b.range })), unsure],
  };
}

/** The size they picked, in the same terms they picked it in, for the brief: "Medium home, 1,200–2,000 sq ft". */
export function sizeLine(job: JobKey, bucket: RoomSize["bucket"] | null | undefined): string | null {
  const o = bucket && bucket !== "unsure" ? sizeOptions(job).options.find((x) => x.value === bucket) : null;
  return o ? `${o.label}${o.range ? `, ${o.range}` : ""}` : null;
}

export const START_OPTIONS: { value: Timeline; label: string }[] = [
  { value: "asap", label: "As soon as I can" },
  { value: "1-3", label: "In 1–3 months" },
  { value: "3-6", label: "In 3–6 months" },
  { value: "exploring", label: "Just getting quotes" },
];

export type FindAnswers = {
  street: string;
  zip: string;
  job: JobKey;
  vibe?: string | null;
  size?: RoomSize["bucket"] | null;
  start?: Timeline | null;
  /** "Anything you'd like fixed?" */
  fixes?: string[];
  /** Their own words, optional. */
  note?: string;
};

/**
 * The brief, from their taps. A fresh brief every time: nothing left over
 * from an earlier project rides along to these contractors.
 */
export function intakeFor(a: FindAnswers): Partial<IntakeData> & Pick<IntakeData, "painPoints" | "media"> {
  const { rooms, goals, room } = roomsFor(a.job);
  return {
    rooms,
    goals,
    room,
    goalNote: sentence(a.job, a.vibe),
    address: houseAddress(a.street, a.zip),
    roomSize: a.size ? { bucket: a.size } : undefined,
    timeline: a.start ?? undefined,
    painPoints: a.fixes ?? [],
    notes: a.note?.trim() || undefined,
    media: [],
    budgetSkipped: true,
  };
}

/** "17 permits · 4 inspections · 36 city documents, back to 1960". Only what the record holds. */
export function historyCounts(h: { permits: number; inspections: number; docs: number; since: number | null }): string {
  const n = (x: number, one: string) => `${x} ${one}${x === 1 ? "" : "s"}`;
  const parts = [h.permits ? n(h.permits, "permit") : null, h.inspections ? n(h.inspections, "inspection") : null, h.docs ? n(h.docs, "city document") : null].filter(Boolean);
  return parts.join(" · ") + (parts.length && h.since ? `, back to ${h.since}` : "");
}

/** "Alder & Pine, Marlow Remodeling and Brightline" */
export function nameList(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}
