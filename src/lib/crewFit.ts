// Why these contractors, for this job, at this home. The house page used to
// hand over a list; this says, in a line, why each one is on it, and which one
// to start with. Every fact is a count or a date from San José's records
// (permits, inspection sign-offs), or from this home's own permit history.
//
//   crewChecks  the same five checks on every crew: this kind of job, near
//               you, still doing it, city sign-offs, license (stateLicense.ts)
//   leadLine    "Start with Bay Builders": the reasons, in one sentence
//   headsUps    where this home's record meets the job (an EV charger and a
//               kitchen, solar and a new roof), with the question to ask
//   rankSteps   how the list is ordered, step by step, and what's left to judge
//
// Honest by construction: counts, dates and streets, never a score. A check
// that hasn't come back says so ("Checking…") or is left out, never shown as
// fine. A permit record isn't a finished job, so we say "permits", not "jobs".
// Pure; tested in crewFit.test.ts.
import { isCurrent, type Job, type ProjectCrew } from "./projectCrews";
import type { Inspection } from "./trackRecord";
import type { RecordRow } from "./homeRecord";
import { workKind } from "./houseReport";
import { FIT_QUESTION } from "./jobFit";
import { licenseLine, type StateLicense } from "./stateLicense";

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

/**
 * How to judge a contractor for this job, in the order that matters, the same
 * five lines on every card: has done this kind of job, near you, still doing
 * it, passes the city's inspections, licensed. Each line says what the record
 * shows, or that we haven't checked. A mark is what the line means for this
 * job, never a score.
 */
export type CheckMark = "good" | "plain" | "note" | "unknown" | "checking";
export type CrewCheck = { id: "job" | "near" | "recent" | "signoffs" | "license"; label: string; value: string; mark: CheckMark };

export const CHECK_LABEL: Record<CrewCheck["id"], string> = {
  job: FIT_QUESTION.done_it,
  near: FIT_QUESTION.near_you,
  recent: FIT_QUESTION.active,
  signoffs: FIT_QUESTION.inspections,
  license: FIT_QUESTION.license,
};

/**
 * One line per card, for the folded list on /find: what they've done here and
 * how lately, from the same checks ("1 kitchen permit in 95124 · latest Nov 2026").
 * The rest waits behind "How they check out".
 */
export function crewGlance(checks: CrewCheck[]): string {
  const job = checks.find((c) => c.id === "job")?.value;
  // Just the date: the busy count ("3 permits this past year") waits in the full checks.
  const recent = checks.find((c) => c.id === "recent")?.value.split(" · ")[0];
  return [job, recent && recent[0].toLowerCase() + recent.slice(1)].filter(Boolean).join(" · ");
}

/** How many of the checks line up, and how many are worth asking about or not checked yet. */
export function checkTally(checks: CrewCheck[]): { good: number; ask: number } {
  return { good: checks.filter((c) => c.mark === "good").length, ask: checks.filter((c) => c.mark === "note" || c.mark === "unknown").length };
}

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

export function crewChecks(
  c: ProjectCrew,
  job: Job | null,
  zip: string,
  opts: { inspections?: Inspection[] | null; checking?: boolean; now?: Date; license?: StateLicense | null } = {},
): CrewCheck[] {
  const now = opts.now ?? new Date();
  const named = job && (job.key !== "other" || job.kind || job.kinds?.length) ? job : null;
  const row = (id: CrewCheck["id"], value: string, mark: CheckMark): CrewCheck => ({ id, label: CHECK_LABEL[id], value, mark });
  const out: CrewCheck[] = [];

  // This job, in the city's records; and a trade it travels with.
  // Several kinds of work (a kitchen and a bathroom): each one, counted.
  const split = !c.general && named?.kinds && named.kinds.length > 1 ? named.kinds.filter((k) => (c.kindCounts?.[k] ?? 0) > 0) : [];
  const rel = named ? RELATED[named.key] : undefined;
  const relN = rel ? rel.kinds.reduce((s, k) => s + (c.kindCounts?.[k] ?? 0), 0) : 0;
  const jobText = c.general
    ? `${plural(c.jobPermits, "remodel permit")} in ${zip}; the room isn't named`
    : split.length
      ? splitPermits(c, split, zip)
      : named
        ? `${plural(c.jobPermits, named.permits.replace(/s$/, ""))} in ${zip}`
        : `${plural(c.jobPermits, "building permit")} in ${zip}${c.kinds.length ? `: ${c.kinds.slice(0, 2).map(said).join(", ")}` : ""}`;
  out.push(row("job", `${jobText}${relN ? ` · ${relN} ${rel!.said}` : ""}`, c.general ? "plain" : c.jobPermits > 0 ? "good" : "note"));

  // Your street, or the streets near you.
  out.push(
    c.mine
      ? row("near", "On your street", "good")
      : c.streets.length
        ? row("near", `In ${zip}: ${c.streets.slice(0, 2).map((s) => s.name).join(", ")}`, "plain")
        : row("near", `In ${zip}`, "plain"),
  );

  // How recently.
  const latest = c.jobLatest ?? c.latest;
  if (latest) {
    const busy = c.lastYear >= 2 ? ` · ${c.lastYear} permits this past year` : "";
    out.push(
      yearAgo(latest, now)
        ? row("recent", `Latest ${monthOf(latest)}${busy}`, "good")
        : isCurrent(latest, now)
          ? row("recent", `Latest ${monthOf(latest)}`, "plain")
          : row("recent", `Last one in ${latest.slice(0, 4)}`, "note"),
    );
  }

  // The city's inspection sign-offs, once we've asked.
  const s = signoffs(opts.inspections);
  out.push(
    s
      ? s.signoffs > 0
        ? row("signoffs", `${plural(s.signoffs, "sign-off")} on their latest ${plural(s.checked, "permit")}${s.finaled ? ` · ${s.finaled} closed out` : ""}`, "good")
        : row("signoffs", `None yet on their latest ${plural(s.checked, "permit")}; often still underway`, "note")
      : opts.checking
        ? row("signoffs", "Asking the city…", "checking")
        : row("signoffs", "Not checked yet. Open their record to see.", "unknown"),
  );

  // From the state board's list: their own number, or the one license matching their business name.
  const l = licenseLine("license" in opts ? opts.license : null, now);
  out.push(row("license", l.value, l.mark));
  return out;
}

const and = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/**
 * The answer first: "Start with Bay Builders & Remodeling." and why, in one
 * sentence ("They worked on Sample St, have the most kitchen permits in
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
  /** Our read, to the homeowner: why it matters for this job. */
  why: string;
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
          ? { id: "panel", fact: `An EV charger went in${yr(e)}.`, why: `A charger draws a big share of a home's electrical panel, and ${thing} adds new circuits. If the panel can't carry both, an upgrade gets added after the quote.`, forThem: `an EV charger went in${yr(e)}, so please check panel capacity` }
          : panel
            ? { id: "panel", fact: `The electrical panel was upgraded${yr(e)}.`, why: `That may leave room for the new circuits. Worth confirming before the quote, so it isn't a line item added later.`, forThem: `the panel was upgraded${yr(e)}; please confirm it has room` }
            : { id: "panel", fact: `Electrical service work is on record${yr(e)}.`, why: `New circuits need room on the panel. Worth checking before anyone quotes.`, forThem: `there's electrical service work on record${yr(e)}, so please check panel capacity` },
      );
    }
  }

  const sun = latest("Solar");
  if (sun && job.key === "roof") out.push({ id: "solar", fact: `Solar panels went on the roof${sun.year ? ` in ${sun.year}` : ""}.`, why: "A new roof means taking them off and putting them back, often by a separate crew. It belongs in the quote, not after it.", forThem: `there's solar on the roof${yr(sun)}; please include taking it off and back on, or say who would` });
  if (sun && (job.key === "adu" || job.key === "garage")) out.push({ id: "solar", fact: `Solar panels were installed${sun.year ? ` in ${sun.year}` : ""}.`, why: "If the work touches the roof or the electrical panel, the solar may need rework. Better in the plan than in a change order.", forThem: `there's solar on the house${yr(sun)}, in case the work touches the roof or panel` });

  if (job.key === "roof") {
    const r = latest("Roof");
    if (r?.year) out.push({ id: "roof", fact: `The roof was last permitted in ${r.year}.`, why: "If it's still sound, a repair may do. Worth knowing before paying for a full replacement.", forThem: `the roof was last permitted in ${r.year}; if a repair would do, I'd like to know` });
  }

  const open = home.filter((h) => h.open);
  if (open.length && job.key !== "roof") {
    out.push({
      id: "open",
      fact: `${open.length === 1 ? "An earlier permit was" : `${open.length} earlier permits were`} never signed off by the city.`,
      why: "A new permit brings an inspector, who can ask for those to be closed out first. That's real work most quotes leave out, and easier to plan for now than to find mid-job.",
      forThem: `${open.length === 1 ? "an earlier permit" : `${open.length} earlier permits`} never got a final sign-off`,
    });
  }
  return out.slice(0, 2);
}

/**
 * How the list is ordered, step by step, for "How we ranked them". Matches
 * crewsForJob exactly; then what's left for them to judge, and how.
 */
export function rankSteps(job: Job | null): { order: string[]; yours: string } {
  const named = job && (job.key !== "other" || job.kind || job.kinds?.length) ? job : null;
  const order = [
    "Anyone who has worked on your street.",
    ...(named?.kinds && named.kinds.length > 1 ? ["Who has done more of the kinds of work your project needs."] : []),
    "Who is still doing this work: a permit in the last three years.",
    `Who has the most ${named ? named.permits : "building permits"} in your ZIP.`,
  ];
  return {
    order,
    yours:
      "Then it's your call. For the ones you like, open their record to see whether the city signed off their recent work, and ask each for their license number and proof of insurance. We count permits; we don't review or endorse anyone.",
  };
}

/** For the quote request's "Good to know before you quote:" line, in the contractor's terms. */
export const forContractor = (h: HeadsUp[]) => {
  if (!h.length) return null;
  const t = h.map((x) => x.forThem).join("; ");
  return `${t.charAt(0).toUpperCase()}${t.slice(1)}.`;
};

/**
 * Above the heads-ups: that we read the whole record, and how much of it
 * matters. "We read all 14 permits on file for 123 Sample St, back to 1978.
 * One thing matters for your kitchen remodel:"
 */
export function recordLead(o: { permits: number; since: number | null; address: string | null; project: string; count: number }): string {
  const all = o.permits === 1 ? "the one permit" : o.permits > 1 ? `all ${o.permits} permits` : "the permits";
  const where = o.address ? ` for ${o.address}` : " for your home";
  const back = o.since && o.permits > 1 ? `, back to ${o.since}` : "";
  const what = o.count === 1 ? "One thing matters" : `${o.count === 2 ? "Two" : o.count} things matter`;
  return `We read ${all} on file${where}${back}. ${what} for your ${o.project || "project"}:`;
}

/**
 * /find's opt-in line for the same finding, said so the work shows: "We dug
 * through all 14 permits on your home, back to 1978." / "One of them matters
 * for your kitchen remodel." Tested in crewFit.test.ts.
 */
/** The record finding as one figure, for /find's insight tiles: "2 of 14" / "permits on your home matter for this job". */
export function recordStat(o: { permits: number; since: number | null; count: number; project: string }): { big: string; small: string } {
  const job = o.project ? `your ${o.project}` : "this job";
  if (o.permits <= 1) return { big: "1 permit", small: `on your home matters for ${job}` };
  return { big: `${o.count} of ${o.permits}`, small: `permits on your home matter for ${job}` };
}

export function recordHook(o: { permits: number; since: number | null; project: string; count: number }): { lead: string; turn: string } {
  const all = o.permits === 1 ? "the one permit" : o.permits > 1 ? `all ${o.permits} permits` : "the permits";
  const back = o.since && o.permits > 1 ? `, back to ${o.since}` : "";
  const which = o.count === 1 ? (o.permits === 1 ? "It matters" : "One of them matters") : `${o.count === 2 ? "Two" : o.count} of them matter`;
  return { lead: `We dug through ${all} on your home${back}.`, turn: `${which} for your ${o.project || "project"}.` };
}
