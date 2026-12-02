// "Who's built it near you": the contractors in the homeowner's ZIP with
// permits for the job they picked, from San José's records. Ranked the way a
// homeowner would weigh it: who has done this exact kind of job most, with
// anyone who has worked on their own street first. When few crews filed the
// job by name (kitchens and bathrooms are often filed as "remodel"), the crews
// with general remodel permits follow, labelled as such, never passed off as
// kitchen specialists.
import { onStreet, type AreaCrew } from "./areaContractors";
import type { ProjectGoal, Room } from "./intake";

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
  const tag = (c: AreaCrew, general: boolean): ProjectCrew => {
    const kind = job.kind && !general ? job.kind : general ? "Remodel" : null;
    return {
      ...c,
      jobPermits: kind ? c.kindCounts?.[kind] ?? 0 : c.count,
      jobLatest: kind ? c.kindLatest?.[kind] ?? null : c.latest,
      mine: onStreet(c, street),
      general,
    };
  };
  const rank = (a: ProjectCrew, b: ProjectCrew) =>
    Number(b.mine) - Number(a.mine) ||
    Number(isCurrent(b.jobLatest ?? b.latest, now)) - Number(isCurrent(a.jobLatest ?? a.latest, now)) ||
    b.jobPermits - a.jobPermits ||
    (b.jobLatest ?? "").localeCompare(a.jobLatest ?? "") ||
    b.count - a.count;

  if (!job.kind) {
    // "Who's built near you", before they've named a project: builders, not installers.
    // Ranked by building work (remodels, kitchens, baths, additions, roofs); everyone else only if that's thin.
    const built = (c: AreaCrew) => BUILDING.reduce((n, k) => n + (c.kindCounts?.[k] ?? 0), 0);
    const builders = crews
      .filter((c) => built(c) > 0)
      .map((c) => ({ ...tag(c, false), jobPermits: built(c), jobLatest: BUILDING.map((k) => c.kindLatest?.[k] ?? "").sort().pop() || c.latest }))
      .sort(rank);
    if (builders.length >= 3) return builders.slice(0, limit);
    const seen = new Set(builders.map((c) => c.id));
    return [...builders, ...crews.filter((c) => !seen.has(c.id)).map((c) => tag(c, false)).sort(rank)].slice(0, limit);
  }

  const exact = crews.filter((c) => (c.kindCounts?.[job.kind!] ?? 0) > 0).map((c) => tag(c, false)).sort(rank);
  if (exact.length >= 3 || job.kind === "Roof" || job.kind === "ADU or addition") return exact.slice(0, limit);
  // Kitchens and bathrooms: fill with general remodelers, labelled.
  const seen = new Set(exact.map((c) => c.id));
  const general = crews
    .filter((c) => !seen.has(c.id) && (c.kindCounts?.Remodel ?? 0) > 0)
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
