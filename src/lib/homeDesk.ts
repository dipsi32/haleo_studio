// Everything an owner does on a home's history, kept with their account (home_desk,
// docs/home-desk.md): the job list, who they asked, the notes they sent, the download,
// why they're here. This file is the pure part: the log, and how "where you left off"
// reads. The hook that loads and saves it is useHomeDesk.ts.
import type { JobItem } from "./jobList";

export type Crew = { id: string; name: string };

export type DeskEntry =
  /** They marked a quote request sent (QuoteRequest), to these crews. */
  | { kind: "asked"; at: string; job: string | null; who: Crew[] }
  /** They copied or shared a note we wrote. `about` reads after "the note about": "the 2016 reroof". */
  | { kind: "note"; at: string; what: string; about: string; via: "copy" | "share"; permit?: string | null }
  /** They downloaded the whole history. */
  | { kind: "pdf"; at: string };

export type Desk = {
  jobs: JobItem[];
  jobsSeeded: boolean;
  intent: string | null;
  log: DeskEntry[];
};

export const EMPTY_DESK: Desk = { jobs: [], jobsSeeded: false, intent: null, log: [] };
export const LOG_MAX = 200;

const day = (iso: string) => iso.slice(0, 10);
const sameThing = (a: DeskEntry, b: DeskEntry) => {
  if (a.kind !== b.kind) return false;
  if (a.kind === "note" && b.kind === "note") return a.what === b.what && (a.permit ?? null) === (b.permit ?? null);
  if (a.kind === "asked" && b.kind === "asked") return a.job === b.job;
  return true;
};

/** Add what they just did. The same thing again on the same day replaces it, so a log is what happened, not every tap. */
export function addEntry(log: DeskEntry[], e: DeskEntry): DeskEntry[] {
  const kept = log.filter((x) => !(sameThing(x, e) && day(x.at) === day(e.at)));
  return [...kept, e].slice(-LOG_MAX);
}

/** "Dec 12", or "Dec 12, 2025" when it wasn't this year. */
export function shortDay(iso: string, now = new Date()): string {
  const d = new Date(iso);
  const sameYear = d.getFullYear() === now.getFullYear();
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }) });
}

/** "today", "yesterday", or "on Dec 12": for a sentence. */
export function onDay(iso: string, now = new Date()): string {
  const d = new Date(iso);
  const days = Math.round((new Date(now.toDateString()).getTime() - new Date(d.toDateString()).getTime()) / 86400000);
  return days === 0 ? "today" : days === 1 ? "yesterday" : `on ${shortDay(iso, now)}`;
}

/** Lower-case a phrase's first letter for mid-sentence, but not an acronym's ("EV charger" stays). */
export function midSentence(s: string): string {
  return /^[A-Z][A-Z0-9]/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1);
}

/** "Acme Builders", "Acme Builders and Bay Roofing", "Acme Builders, Bay Roofing and 2 more". */
export function names(who: Crew[]): string {
  const n = who.map((w) => w.name.trim()).filter(Boolean);
  if (n.length <= 2) return n.join(" and ");
  return `${n.slice(0, 2).join(", ")} and ${n.length - 2} more`;
}

/** "Water heater: replace it" → "water heater". */
const jobName = (j: JobItem) => {
  const t = j.title.split(":")[0].trim();
  return midSentence(t);
};

export function jobsLine(jobs: JobItem[]): string | null {
  if (!jobs.length) return null;
  const shown = jobs.slice(0, 2).map(jobName);
  const rest = jobs.length - shown.length;
  const list = rest > 0 ? `${shown.join(", ")} and ${rest} more` : shown.join(" and ");
  return `${jobs.length === 1 ? "1 job" : `${jobs.length} jobs`} on your job list: ${list}`;
}

export type LeftOffLine = { when: string | null; text: string };
export type LeftOff = { lines: LeftOffLine[]; next: { label: string; to: string } | null };

const latest = <K extends DeskEntry["kind"]>(log: DeskEntry[], kind: K) =>
  [...log].reverse().filter((e): e is Extract<DeskEntry, { kind: K }> => e.kind === kind);

/**
 * Where they left off, newest first: the job list as it stands, then the last few things
 * they did. Null when there's nothing of theirs yet (their first visit, or nothing done).
 */
export function leftOff(desk: Desk, now = new Date()): LeftOff | null {
  const lines: LeftOffLine[] = [];
  const jl = jobsLine(desk.jobs);
  // The list as we started it, untouched, isn't something they did.
  const touched = desk.jobs.some((j) => j.suggested === false) || desk.log.length > 0;
  if (jl && touched) lines.push({ when: null, text: jl });

  const asked = latest(desk.log, "asked").slice(0, 2);
  const notes = latest(desk.log, "note").slice(0, 2);
  const pdf = latest(desk.log, "pdf")[0];
  const done: { at: string; text: string }[] = [
    ...asked.map((e) => ({ at: e.at, text: `You asked ${names(e.who)}${e.job ? ` about ${e.job}` : ""}` })),
    ...notes.map((e) => ({ at: e.at, text: `You ${e.via === "share" ? "sent" : "copied"} the note about ${e.about}` })),
    ...(pdf ? [{ at: pdf.at, text: "You downloaded the whole history" }] : []),
  ].sort((a, b) => b.at.localeCompare(a.at));
  for (const d of done.slice(0, 4)) lines.push({ when: shortDay(d.at, now), text: d.text });
  if (!lines.length) return null;

  const lastAsked = asked[0];
  const next = desk.jobs.length
    ? lastAsked
      ? { label: "Your job list and who you asked", to: "#job-list" }
      : { label: "Pick up your job list", to: "#job-list" }
    : null;
  return { lines, next };
}

/** One line per home for /account: "3 jobs on your list · asked 2 crews Dec 12 · weekly check on". */
export function deskLine(d: Pick<Desk, "jobs" | "log">, notify: boolean | null, now = new Date()): string | null {
  const bits: string[] = [];
  if (d.jobs.length) bits.push(d.jobs.length === 1 ? "1 job on your list" : `${d.jobs.length} jobs on your list`);
  const a = latest(d.log, "asked")[0];
  if (a) bits.push(`asked ${a.who.length === 1 ? a.who[0].name : `${a.who.length} crews`} ${shortDay(a.at, now)}`);
  else {
    const n = latest(d.log, "note")[0];
    if (n) bits.push(`note about ${n.about} ${n.via === "share" ? "sent" : "copied"} ${shortDay(n.at, now)}`);
  }
  if (notify === true) bits.push("weekly check on");
  return bits.length ? bits.join(" · ") : null;
}

/** What this browser kept before the account did (useJobList's and QuoteRequest's old local copies). */
export function fromLocal(
  jobs: { items: JobItem[]; seeded: boolean } | null,
  request: { job: string | null; sent: Crew[]; at: string } | null,
): Desk | null {
  if (!jobs && !request) return null;
  return {
    jobs: jobs?.items ?? [],
    jobsSeeded: !!jobs?.seeded,
    intent: null,
    log: request && request.sent.length ? [{ kind: "asked", at: request.at, job: request.job, who: request.sent }] : [],
  };
}

/** Read a saved row defensively: anything malformed is dropped, never thrown. */
export function readDesk(row: { jobs?: unknown; jobs_seeded?: unknown; intent?: unknown; log?: unknown } | null): Desk | null {
  if (!row) return null;
  const jobs = Array.isArray(row.jobs) ? (row.jobs as JobItem[]).filter((j) => j && typeof j.key === "string" && typeof j.title === "string") : [];
  const log = Array.isArray(row.log)
    ? (row.log as DeskEntry[]).filter((e) => e && typeof e.at === "string" && (e.kind === "pdf" || (e.kind === "asked" && Array.isArray(e.who)) || (e.kind === "note" && typeof e.about === "string")))
    : [];
  return { jobs, jobsSeeded: row.jobs_seeded === true, intent: typeof row.intent === "string" ? row.intent : null, log };
}
