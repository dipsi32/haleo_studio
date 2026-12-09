// "Who's built it near you": the contractors in the homeowner's ZIP with
// permits for the job they picked, from San José's records. Ranked the way a
// homeowner would weigh it: who has done this exact kind of job most, with
// anyone who has worked on their own street first. When few crews filed the
// job by name (kitchens and bathrooms are often filed as "remodel"), the crews
// with general remodel permits follow, labelled as such, never passed off as
// kitchen specialists.
import { onStreet, type AreaCrew } from "./areaContractors";
import type { ProjectGoal, Room } from "./intake";
import { EQUIPMENT } from "../../supabase/functions/_shared/workKind";

export type JobKey = "kitchen" | "bathroom" | "adu" | "garage" | "roof" | "other";

export type Job = {
  key: JobKey;
  /** The chip, in the homeowner's words. */
  label: string;
  /** The kind of work in the city's records (houseReport workKind), null for "something else". */
  kind: string | null;
  /** In a sentence: "Who's built kitchens near you". */
  plural: string;
  /** "kitchen permits" */
  permits: string;
  /** In the quote request: "I'm planning a kitchen remodel". Null for "something else". */
  ask: string | null;
  /**
   * Several kinds of work at once (a kitchen and a bathroom; a whole home).
   * When set, it's used instead of `kind`. Crews who've done more of them rank first.
   */
  kinds?: string[];
};

export const JOBS: Job[] = [
  { key: "kitchen", label: "Kitchen", kind: "Kitchen", plural: "kitchens", permits: "kitchen permits", ask: "kitchen remodel" },
  { key: "bathroom", label: "Bathroom", kind: "Bathroom", plural: "bathrooms", permits: "bathroom permits", ask: "bathroom remodel" },
  { key: "adu", label: "ADU or addition", kind: "ADU or addition", plural: "ADUs and additions", permits: "ADU and addition permits", ask: "ADU or addition" },
  { key: "garage", label: "Garage conversion", kind: "ADU or addition", plural: "garage conversions and ADUs", permits: "ADU and conversion permits", ask: "garage conversion" },
  { key: "roof", label: "Roof", kind: "Roof", plural: "roofs", permits: "roof permits", ask: "new roof" },
  { key: "other", label: "Something else", kind: null, plural: "work like yours", permits: "permits", ask: null },
];

export const jobOf = (key: string | null | undefined): Job | null => JOBS.find((j) => j.key === key) ?? null;

/** The kinds of work that build or change a home, as opposed to installing equipment. */
export const BUILDING = ["Remodel", "Kitchen", "Bathroom", "ADU or addition", "Roof", "Windows and doors"];

export type ProjectCrew = AreaCrew & {
  jobPermits: number;
  /** Their latest permit for this kind of work (or any, for "something else"). */
  jobLatest: string | null;
  mine: boolean;
  general: boolean;
  /** How many of the job's kinds of work they have permits for (a kitchen and a bathroom: 2). */
  breadth?: number;
};

/**
 * An installer: nearly all their permits are equipment (solar, chargers, HVAC).
 * One stray remodel permit doesn't make a solar company a remodeler, so they
 * never fill a remodel or "who's built near you" list.
 */
export const isInstaller = (c: Pick<AreaCrew, "count" | "kindCounts">): boolean => {
  const eq = Object.entries(c.kindCounts ?? {}).reduce((n, [k, v]) => n + (EQUIPMENT.has(k) ? v : 0), 0);
  return c.count >= 5 && eq / c.count >= 0.8;
};

/** Worked in the last three years: a crew that's still doing this, not one that was. */
const STALE_YEARS = 3;
export const isCurrent = (iso: string | null, now = new Date()) => !!iso && now.getTime() - new Date(iso).getTime() < STALE_YEARS * 365.25 * 864e5;

/** Up to `limit` crews for this job near the home. "Something else": the most active crews in the ZIP. */
/**
 * The order, said plainly (orderNote in crewFit.ts): their street first, then
 * crews still doing this work (a permit in the last three years) ahead of
 * crews who did it once, then the most permits for this job, then the most
 * recent. Counts and dates from the city, never a rating.
 */
export function crewsForJob(crews: AreaCrew[], job: Job, street: string | null, limit = 6, now = new Date()): ProjectCrew[] {
  const ks = job.kinds?.length ? job.kinds : job.kind ? [job.kind] : null;
  const tag = (c: AreaCrew, general: boolean): ProjectCrew => {
    const mine = onStreet(c, street);
    if (general) return { ...c, jobPermits: c.kindCounts?.Remodel ?? 0, jobLatest: c.kindLatest?.Remodel ?? null, mine, general, breadth: 0 };
    if (!ks) return { ...c, jobPermits: c.count, jobLatest: c.latest, mine, general, breadth: 0 };
    const has = ks.filter((k) => (c.kindCounts?.[k] ?? 0) > 0);
    return {
      ...c,
      jobPermits: ks.reduce((n, k) => n + (c.kindCounts?.[k] ?? 0), 0),
      jobLatest: ks.map((k) => c.kindLatest?.[k] ?? "").sort().pop() || null,
      mine,
      general,
      breadth: has.length,
    };
  };
  const rank = (a: ProjectCrew, b: ProjectCrew) =>
    Number(b.mine) - Number(a.mine) ||
    // Several kinds of work: who has done more of them comes first.
    (ks && ks.length > 1 ? (b.breadth ?? 0) - (a.breadth ?? 0) : 0) ||
    Number(isCurrent(b.jobLatest ?? b.latest, now)) - Number(isCurrent(a.jobLatest ?? a.latest, now)) ||
    b.jobPermits - a.jobPermits ||
    (b.jobLatest ?? "").localeCompare(a.jobLatest ?? "") ||
    b.count - a.count;

  if (!ks) {
    // "Who's built near you", before they've named a project: builders, not installers.
    // Ranked by building work (remodels, kitchens, baths, additions, roofs); everyone else only if that's thin.
    const built = (c: AreaCrew) => BUILDING.reduce((n, k) => n + (c.kindCounts?.[k] ?? 0), 0);
    const builders = crews
      .filter((c) => built(c) > 0 && !isInstaller(c))
      .map((c) => ({ ...tag(c, false), jobPermits: built(c), jobLatest: BUILDING.map((k) => c.kindLatest?.[k] ?? "").sort().pop() || c.latest }))
      .sort(rank);
    if (builders.length >= 3) return builders.slice(0, limit);
    const seen = new Set(builders.map((c) => c.id));
    return [...builders, ...crews.filter((c) => !seen.has(c.id)).map((c) => tag(c, false)).sort(rank)].slice(0, limit);
  }

  const exact = crews.map((c) => tag(c, false)).filter((c) => c.jobPermits > 0).sort(rank);
  // Kitchens and bathrooms (often filed as "remodel"): fill with general remodelers, labelled.
  const fills = ks.some((k) => k === "Kitchen" || k === "Bathroom") && !ks.includes("Remodel");
  if (exact.length >= 3 || !fills) return exact.slice(0, limit);
  const seen = new Set(exact.map((c) => c.id));
  const general = crews
    .filter((c) => !seen.has(c.id) && (c.kindCounts?.Remodel ?? 0) > 0 && !isInstaller(c))
    .map((c) => tag(c, true))
    .sort(rank);
  return [...exact, ...general].slice(0, limit);
}

/** The jobs people come in with, as one-tap starts. Each opens the brief with the job already picked. */
export type JobStart = { label: string; rooms?: Room[]; goals?: ProjectGoal[] };
export const JOB_STARTS: JobStart[] = [
  { label: "Kitchen", rooms: ["kitchen"] },
  { label: "Bathroom", rooms: ["bathroom"] },
  { label: "ADU or addition", goals: ["adu-addition"] },
  { label: "Garage conversion", goals: ["garage-conversion"] },
  { label: "Roof", goals: ["roof"] },
  { label: "Something else" },
];
