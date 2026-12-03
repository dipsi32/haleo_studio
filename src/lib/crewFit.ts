// Why these contractors, for this job, at this home. The house page used to
// hand over a list; this says, in a line, why each one is on it, and which one
// to start with. Every fact is a count or a date from San José's records
// (permits, inspection sign-offs), or from this home's own permit history.
//
//   crewFacts   the 2 to 4 facts that make a crew fit: their permits for this
//               job, how recently, your street, related trades, city sign-offs
//   leadLine    "Start with Bay Builders": the reasons, in one sentence
//   headsUps    where this home's record meets the job (an EV charger and a
//               kitchen, solar and a new roof), with the question to ask
//   orderNote   how the list is ordered, said plainly
//
// Honest by construction: counts, dates and streets, never a score. A check
// that hasn't come back says so ("Checking…") or is left out, never shown as
// fine. A permit record isn't a finished job, so we say "permits", not "jobs".
// Pure; tested in crewFit.test.ts.
import { isCurrent, type Job, type ProjectCrew } from "./projectCrews";
import type { Inspection } from "./trackRecord";
import type { RecordRow } from "./homeRecord";
import { workKind } from "./houseReport";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const monthOf = (iso: string | null | undefined) => (iso && /^\d{4}-\d{2}/.test(iso) ? `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}` : null);
/** "ADU or addition" → "ADU or addition", "Heating and cooling" → "heating and cooling". */
const said = (kind: string) => kind.toLowerCase().replace(/\badu\b/, "ADU").replace(/\bev\b/, "EV");
/** "Urban Pacific Builders Inc." reads "Urban Pacific Builders Inc" mid-sentence, so a period never doubles. */
export const bare = (name: string) => name.replace(/\.+$/, "");
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
/** A kind of work, mid-sentence: "kitchen", "ADU or addition", "EV charger or panel". */
export const kindWord = (k: string) => k.toLowerCase().replace(/\b(adu|ev)\b/g, (x) => x.toUpperCase());
/** "2 kitchen and 1 bathroom permit in 95124": across the rooms they named, each kind counted. */
const splitPermits = (c: ProjectCrew, kinds: string[], zip: string) => {
  const last = c.kindCounts?.[kinds[kinds.length - 1]] ?? 0;
  return `${and(kinds.map((k) => `${c.kindCounts?.[k] ?? 0} ${kindWord(k)}`))} permit${last === 1 ? "" : "s"} in ${zip}`;
};
const yearAgo = (iso: string | null, now: Date) => !!iso && now.getTime() - new Date(iso).getTime() < 365 * 864e5;

export type FactTone = "good" | "plain" | "note";
export type FitFact = { id: "home" | "job" | "recent" | "street" | "trade" | "signoffs"; text: string; tone: FactTone };

/** A permit on this home's record, reduced to what matching needs. */
export type HomeWork = { kind: string; what: string; year: number | null; contractor: string | null; open: boolean; words: string };

export const homeWork = (rows: RecordRow[]): HomeWork[] =>
  rows.map((r) => {
    const words = `${r.what} ${r.detail?.description ?? ""}`;
    return {
      kind: workKind({ description: words, type: r.detail?.type ?? null }),
      what: r.what,
      year: r.year,
      contractor: r.contractor,
      open: r.state === "expired" || r.state === "open",
      words,
    };
  });

/** "BAY BUILDERS & REMODELING, INC." and "Bay Builders & Remodeling" are the same crew. */
const key = (s: string) =>
  s
    .toLowerCase()
    .replace(/\b(inc|llc|co|corp|corporation|ltd|lp|dba|the)\b\.?/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Work this crew did on this very home, the latest first. */
export const onThisHome = (crew: { name: string }, home: HomeWork[]): HomeWork | null => {
  const k = key(crew.name);
  if (k.length < 4) return null;
  return [...home].filter((h) => h.contractor && key(h.contractor) === k).sort((a, b) => (b.year ?? 0) - (a.year ?? 0))[0] ?? null;
};

// Trades that travel with a job: a kitchen or an addition needs new circuits,
// a bathroom needs plumbing, a new roof on a solar home means panels off and on.
const RELATED: Partial<Record<Job["key"], { kinds: string[]; said: string }>> = {
  kitchen: { kinds: ["Electrical", "EV charger or panel"], said: "electrical" },
  adu: { kinds: ["Electrical", "EV charger or panel"], said: "electrical" },
  garage: { kinds: ["Electrical", "EV charger or panel"], said: "electrical" },
  bathroom: { kinds: ["Plumbing", "Water heater"], said: "plumbing" },
  roof: { kinds: ["Solar"], said: "solar" },
};

/** The city's sign-offs across their latest permits (fetch-permit-inspections). Null until it answers. */
export const signoffs = (insp: Inspection[] | null | undefined) => {
  const found = (insp ?? []).filter((i) => i.found);
  if (!found.length) return null;
  return {
    checked: found.length,
    signoffs: found.reduce((n, i) => n + (i.approvals ?? []).filter((a) => a.status === "complete").length, 0),
    finaled: found.filter((i) => i.lifecycle === "closed").length,
  };
};

export function crewFacts(
  c: ProjectCrew,
  job: Job | null,
  zip: string,
  opts: { home?: HomeWork[]; inspections?: Inspection[] | null; checking?: boolean; now?: Date } = {},
): FitFact[] {
  const now = opts.now ?? new Date();
  const named = job && (job.key !== "other" || job.kind || job.kinds?.length) ? job : null;
  const out: FitFact[] = [];

  const here = onThisHome(c, opts.home ?? []);
  if (here) out.push({ id: "home", text: `Worked on your home${here.year ? ` in ${here.year}` : ""} (${here.what.toLowerCase()})`, tone: "good" });

  // This job, in the city's records.
  // Several kinds of work (a kitchen and a bathroom): each one, counted.
  const split = !c.general && named?.kinds && named.kinds.length > 1 ? named.kinds.filter((k) => (c.kindCounts?.[k] ?? 0) > 0) : [];
  out.push({
    id: "job",
    text: c.general
      ? `${plural(c.jobPermits, "remodel permit")} in ${zip}, room not named`
      : split.length
        ? splitPermits(c, split, zip)
        : named
        ? `${plural(c.jobPermits, named.permits.replace(/s$/, ""))} in ${zip}`
        : `${plural(c.jobPermits, "building permit")} in ${zip}${c.kinds.length ? `: ${c.kinds.slice(0, 2).map(said).join(", ")}` : ""}`,
    tone: "plain",
  });

  // How recently.
  const latest = c.jobLatest ?? c.latest;
  if (latest) {
    const busy = c.lastYear >= 3 ? `, ${c.lastYear} permits this past year` : "";
    out.push(
      yearAgo(latest, now)
        ? { id: "recent", text: `Latest ${monthOf(latest)}${busy}`, tone: "good" }
        : isCurrent(latest, now)
          ? { id: "recent", text: `Latest ${monthOf(latest)}`, tone: "plain" }
          : { id: "recent", text: `Last one ${latest.slice(0, 4)}`, tone: "note" },
    );
  }

  // Your street, or the streets near you they've worked on.
  if (c.mine) out.push({ id: "street", text: "Worked on your street", tone: "good" });
  else if (c.streets.length) out.push({ id: "street", text: `Worked on ${c.streets.slice(0, 2).map((s) => s.name).join(" and ")}`, tone: "plain" });

  // A related trade this job will need.
  const rel = named ? RELATED[named.key] : undefined;
  if (rel) {
    const n = rel.kinds.reduce((s, k) => s + (c.kindCounts?.[k] ?? 0), 0);
    if (n > 0) out.push({ id: "trade", text: `Also pulls ${rel.said} permits (${n})`, tone: "plain" });
  }

  // The city's inspection sign-offs, when we've asked.
  const s = signoffs(opts.inspections);
  if (s) {
    out.push(
      s.signoffs > 0
        ? { id: "signoffs", text: `${plural(s.signoffs, "city sign-off")} on their latest ${s.checked}${s.finaled ? ` · ${s.finaled} closed out` : ""}`, tone: "good" }
        : { id: "signoffs", text: `No city sign-offs yet on their latest ${s.checked}; often still underway`, tone: "note" },
    );
  } else if (opts.checking) {
    out.push({ id: "signoffs", text: "Checking city sign-offs…", tone: "plain" });
  }
  return out;
}

const and = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/**
 * The answer first: "Start with Bay Builders & Remodeling." and why, in one
 * sentence ("They worked on Lenora Ave, have the most kitchen permits in
 * 95124 (7) and pulled one as recently as Sep 2026.").
 */
export function leadLine(top: ProjectCrew, ranked: ProjectCrew[], job: Job | null, zip: string, opts: { home?: HomeWork[]; street?: string | null; now?: Date } = {}): string {
  const now = opts.now ?? new Date();
  const named = job && (job.key !== "other" || job.kind || job.kinds?.length) ? job : null;
  const what = named ? named.permits : "building permits";
  const parts: string[] = [];
  const here = onThisHome(top, opts.home ?? []);
  if (here) parts.push(`worked on your home${here.year ? ` in ${here.year}` : ""}`);
  if (top.mine) parts.push(`worked on ${opts.street ?? "your street"}`);
  // "The most" only when it's true: strictly more than anyone else on the list.
  const most = ranked.length > 1 && ranked.every((c) => c === top || c.jobPermits < top.jobPermits);
  const split = !top.general && named?.kinds && named.kinds.length > 1 ? named.kinds.filter((k) => (top.kindCounts?.[k] ?? 0) > 0) : [];
  if (top.general) parts.push(`have ${plural(top.jobPermits, "general remodel permit")} in ${zip}`);
  else if (split.length) parts.push(`have ${splitPermits(top, split, zip)}`);
  else if (top.jobPermits > 0) parts.push(most ? `have the most ${what} in ${zip} (${top.jobPermits})` : `have ${plural(top.jobPermits, what.replace(/s$/, ""))} in ${zip}`);
  const latest = top.jobLatest ?? top.latest;
  if (latest && yearAgo(latest, now)) parts.push(`pulled one as recently as ${monthOf(latest)}`);
  if (!parts.length) return "";
  return `They ${and(parts)}.`;
}

export type HeadsUp = {
  id: string;
  /** From this home's record: "An EV charger went in (2021)." */
  fact: string;
  /** Our read, to the homeowner: the question to ask. */
  ask: string;
  /** The same, to the contractor, for the quote request: "please check panel capacity". */
  forThem: string;
};

/**
 * Where this home's record meets the job: what a good contractor would want to
 * know before quoting, and the question to ask them. The fact is the city's
 * record; the ask is our read, and the page labels it that way.
 */
export function headsUps(job: Job | null, home: HomeWork[]): HeadsUp[] {
  if (!job || job.key === "other" || !home.length) return [];
  const out: HeadsUp[] = [];
  const latest = (kind: string) => home.filter((h) => h.kind === kind).sort((a, b) => (b.year ?? 0) - (a.year ?? 0))[0];
  const yr = (h: HomeWork) => (h.year ? ` (${h.year})` : "");
  const thing = `this ${job.ask ?? "project"}`;

  if (job.key === "kitchen" || job.key === "adu" || job.key === "garage") {
    const e = latest("EV charger or panel");
    if (e) {
      const ev = /\bev\b|charger|vehicle/i.test(e.words);
      const panel = /panel|service|meter|\bamp/i.test(e.words);
      out.push(
        ev && !panel
          ? { id: "panel", fact: `An EV charger went in${yr(e)}.`, ask: `Chargers take a big share of a home's electrical panel, and ${thing} adds more. Ask them to check panel capacity before they quote.`, forThem: `an EV charger went in${yr(e)}, so please check panel capacity` }
          : panel
            ? { id: "panel", fact: `The electrical panel was upgraded${yr(e)}.`, ask: `That may leave room for the new circuits. Ask them to confirm it does, so it isn't a surprise line item.`, forThem: `the panel was upgraded${yr(e)}; please confirm it has room` }
            : { id: "panel", fact: `Electrical service work is on record${yr(e)}.`, ask: `Ask them to check panel capacity before they quote.`, forThem: `there's electrical service work on record${yr(e)}, so please check panel capacity` },
      );
    }
  }

  const sun = latest("Solar");
  if (sun && job.key === "roof") out.push({ id: "solar", fact: `Solar panels were installed${sun.year ? ` in ${sun.year}` : ""}.`, ask: "Replacing the roof means removing and reinstalling them, so ask each roofer whether that's in the quote.", forThem: `there's solar on the roof${yr(sun)}; please include taking it off and back on, or say who would` });
  if (sun && (job.key === "adu" || job.key === "garage")) out.push({ id: "solar", fact: `Solar panels were installed${sun.year ? ` in ${sun.year}` : ""}.`, ask: "If the work touches the roof or the electrical panel, the solar may need rework. Ask them to plan for it.", forThem: `there's solar on the house${yr(sun)}, in case the work touches the roof or panel` });

  if (job.key === "roof") {
    const r = latest("Roof");
    if (r?.year) out.push({ id: "roof", fact: `A roof permit from ${r.year} is on record.`, ask: "If that roof is still sound, ask whether a repair would do before a full replacement.", forThem: `the roof was last permitted in ${r.year}; if a repair would do, I'd like to know` });
  }

  const open = home.filter((h) => h.open);
  if (open.length && job.key !== "roof") {
    out.push({
      id: "open",
      fact: `${open.length === 1 ? "An earlier permit" : `${open.length} earlier permits`} never got a final sign-off.`,
      ask: "A new permit can bring an inspector who asks to close those out. Ask them to look and price it in.",
      forThem: `${open.length === 1 ? "an earlier permit" : `${open.length} earlier permits`} never got a final sign-off`,
    });
  }
  return out.slice(0, 2);
}

/** How the list is ordered, in one line under it. */
export const orderNote = (job: Job | null) =>
  `Your street first, then crews doing this lately, then the most ${job && (job.key !== "other" || job.kind || job.kinds?.length) ? job.permits : "building permits"}. Counts from the city, not ratings.`;

/** For the quote request's "Good to know before you quote:" line, in the contractor's terms. */
export const forContractor = (h: HeadsUp[]) => {
  if (!h.length) return null;
  const t = h.map((x) => x.forThem).join("; ");
  return `${t.charAt(0).toUpperCase()}${t.slice(1)}.`;
};
