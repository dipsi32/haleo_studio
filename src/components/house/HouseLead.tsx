// What leads the house page, for the reason they came (src/lib/homeIntent.ts).
//   ProjectCrews: "Who's built near you": the answer to "Show me who's built
//     it", from the city's permits in their ZIP, their street first, each with
//     "Check their record".
//   NextSteps: what to do with the record: "What to ask before you offer"
//     (buyer), "Before you list" (seller), "Before you start" (project). Each
//     step has its one action: copy a note, open the city's site, or a record.
import { useState } from "react";
import { ArrowRight, Check, ChevronDown, Copy, ExternalLink, HelpCircle, Home as HomeIcon, Loader2 } from "lucide-react";
import { track } from "@/lib/analytics";
import { copyText } from "@/lib/copyText";
import { useAreaContractors } from "@/lib/useAreaData";
import { crewsForJob, JOBS, jobOf, type Job, type JobKey, type ProjectCrew } from "@/lib/projectCrews";
import { checkTally, crewChecks, crewGlance, leadLine, onThisHome, rankSteps, type CheckMark, type HomeWork } from "@/lib/crewFit";
import { useInspections } from "@/lib/useContractorRecord";
import { useStateLicense } from "@/lib/useStateLicense";
import type { Step } from "@/lib/houseReport";


const card = "rounded-3xl border border-border bg-card p-5 shadow-soft md:p-7";
const badge = "inline-flex items-center rounded-full bg-sage-soft px-2 py-0.5 text-[12px] font-semibold text-sage";

type CrewsProps = {
  zip: string;
  /** Their street ("Lenora Ave"), so crews who've worked on it come first. */
  street: string | null;
  /** The project (?job=kitchen). None: everyone building nearby, builders first. */
  job: Job | null;
  /** This home's permits, so a crew that worked here shows, and the record's heads-ups for the job. */
  home?: HomeWork[];
  onJob: (key: JobKey) => void;
  onContractor: (name: string, id: string) => void;
  /** "Request quotes from these 3". */
  onRequest: (picked: { id: string; name: string }[]) => void;
  /** A request they already sent from here: who, and a way to share it. */
  sentSummary?: { names: string[]; onShare: () => void } | null;
  /** What this home's record means for the job (RecordFinding), under the project picker. */
  finding?: React.ReactNode;
};

const TOP = 3;

/**
 * "Show me who's built it", answered the way a smart neighbor would: who to
 * start with and why, in one line; then the others, each with the facts that
 * make them fit (this job's permits, how recently, your street, related
 * trades, the city's sign-offs); then what this home's record means for the
 * job. The top three are picked; "Request quotes from these 3" opens a
 * request that's already written (QuoteRequest). Logic in crewFit.ts.
 */
export function ProjectCrews({ zip, street, job, home = [], onJob, onContractor, onRequest, sentSummary, finding }: CrewsProps) {
  const area = useAreaContractors(zip, true);
  const [more, setMore] = useState(false);
  const any = jobOf("other")!;
  const ranked = crewsForJob(area.crews, job ?? any, street, 10);
  const shown = more ? ranked : ranked.slice(0, TOP);
  // The top three, picked for them; a tap adds or removes anyone.
  const [picked, setPicked] = useState<Set<string> | null>(null);
  const chosen = picked ?? new Set(ranked.slice(0, TOP).map((c) => c.id));
  const toggle = (id: string) => {
    const next = new Set(chosen);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setPicked(next);
  };
  const loading = area.status === "idle" || area.status === "loading";
  const exact = shown.filter((c) => !c.general).length;
  const what = job && job.key !== "other" ? job.plural : null;
  const count = ranked.filter((c) => chosen.has(c.id)).length;
  const open = (c: ProjectCrew) => {
    track("house_area_crew_opened", { on_street: c.mine, job: job?.key ?? "any", general: c.general });
    onContractor(c.name, c.id);
  };

  return (
    <section className={card} aria-labelledby="crews-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="crews-title" className="font-display text-[22px] font-semibold leading-tight tracking-[-0.01em] md:text-[26px]">
          {what ? `Who's done ${what} near you` : "Who's built near you"}
        </h2>
        <span className={badge}>Public record</span>
      </div>
      <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">
        {what ? `We read every permit in ${zip} and matched them to your ${job!.ask ?? "project"}.` : `From San José's permit records for ${zip}. Pick your project and we'll match it.`}
      </p>

      <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Your project">
        {JOBS.filter((j) => j.key !== "other").map((j) => (
          <button
            key={j.key}
            type="button"
            aria-pressed={job?.key === j.key}
            onClick={() => {
              if (job?.key === j.key) return;
              track("house_job_started", { job: j.label, where: "crews" });
              setPicked(null);
              setMore(false);
              onJob(j.key);
            }}
            className={`min-h-[40px] rounded-full border px-3.5 text-[14px] transition-colors duration-100 ${
              job?.key === j.key ? "border-foreground bg-foreground text-background" : "border-border bg-background hover:border-foreground/40"
            }`}
          >
            {j.label}
          </button>
        ))}
      </div>

      {finding}

      {sentSummary && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-sage-soft px-4 py-3 text-[14px]">
          <span>
            <Check className="mr-1 inline h-4 w-4 text-sage" /> You asked {sentSummary.names.join(", ")}.
          </span>
          <button type="button" onClick={sentSummary.onShare} className="font-semibold underline underline-offset-4">
            Share with your partner
          </button>
        </div>
      )}

      {loading ? (
        <p className="mt-5 flex items-start gap-2 text-[14px] text-muted-foreground">
          <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-accent" />
          <span>Reading every permit in {zip} from the city. The first look at a ZIP can take a minute or two; after that it's instant.</span>
        </p>
      ) : area.status === "failed" ? (
        <p className="mt-5 text-[14px] text-muted-foreground">We couldn't read {zip}'s permits just now. Try again in a minute.</p>
      ) : !ranked.length ? (
        <p className="mt-5 text-[14px] leading-relaxed text-muted-foreground">
          No one has pulled {job?.permits ?? "permits"} in {zip} in the records we hold yet. We won't pad the list.
        </p>
      ) : (
        <>
          {area.status === "growing" && (
            <p className="mt-4 flex items-center gap-2 text-[12px] text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" /> Reading the rest of {zip}. This list fills in when it lands.
            </p>
          )}
          {what && ranked.length < TOP && (
            <p className="mt-4 text-[14px] text-muted-foreground">
              Only {ranked.length} contractor{ranked.length === 1 ? " has" : "s have"} {job!.permits} in {zip} in the records we hold. We won't pad the list.
            </p>
          )}
          <ul className="mt-4 space-y-2.5">
            {shown.map((c, i) => (
              <li key={c.id}>
                {c.general && (i === 0 || !shown[i - 1].general) && (
                  <p className="mb-2 mt-4 text-[14px] text-muted-foreground">
                    {exact ? "Also nearby: " : ""}contractors with general remodel permits in {zip}. Their permits don't name the room, so ask about {what ?? "your project"}.
                  </p>
                )}
                <CrewCard
                  crew={c}
                  lead={i === 0 ? leadLine(c, ranked, job, zip, { home, street }) : null}
                  job={job}
                  zip={zip}
                  home={home}
                  check={i < TOP}
                  on={chosen.has(c.id)}
                  onToggle={() => toggle(c.id)}
                  onOpen={() => open(c)}
                />
              </li>
            ))}
          </ul>
          {ranked.length > TOP && (
            <button type="button" onClick={() => setMore((x) => !x)} className="mt-3 min-h-[40px] text-[14px] font-semibold underline-offset-4 hover:underline">
              {more ? "Show the top three" : `See ${ranked.length - TOP} more`}
            </button>
          )}
          <HowRanked job={job} />

          <div className="sticky bottom-3 z-10 mt-4">
            <button
              type="button"
              disabled={!count}
              onClick={() => onRequest(ranked.filter((c) => chosen.has(c.id)).map((c) => ({ id: c.id, name: c.name })))}
              className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-foreground px-6 text-[16px] font-semibold text-background shadow-lift transition-smooth hover:bg-foreground/90 disabled:opacity-40"
            >
              {count ? `Request quotes from ${count === 1 ? "this one" : `these ${count}`}` : "Pick who to ask"} <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2 text-center text-[12px] text-muted-foreground">Ranked by the city's permit records, not reviews. Haleo doesn't vet or endorse anyone.</p>
        </>
      )}
    </section>
  );
}

/** How the list is ordered, and what's left for them to judge. Closed until asked. */
export function HowRanked({ job }: { job: Job | null }) {
  const [open, setOpen] = useState(false);
  const { order, yours } = rankSteps(job);
  return (
    <div className="mt-1">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          if (!open) track("how_ranked_opened", { job: job?.key ?? "any" });
          setOpen((x) => !x);
        }}
        className="inline-flex min-h-[40px] items-center gap-1 text-[14px] font-semibold text-foreground/80 underline-offset-4 hover:underline"
      >
        How we ranked them <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="mb-2 rounded-2xl border border-border bg-background p-4 text-[14px] leading-relaxed">
          <p className="text-foreground/80">From the city's permit records, in this order:</p>
          <ol className="mt-2 space-y-1.5">
            {order.map((o, i) => (
              <li key={o} className="flex gap-2.5">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-foreground/50 text-[12px] font-semibold">{i + 1}</span>
                <span>{o}</span>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-foreground/80">{yours}</p>
        </div>
      )}
    </div>
  );
}

const MARK: Record<CheckMark, React.ReactNode> = {
  good: <Check className="h-3.5 w-3.5 text-sage" strokeWidth={2.75} aria-label="Yes" />,
  plain: <span className="mx-auto block h-1.5 w-1.5 rounded-full bg-foreground/40" aria-hidden />,
  note: <span className="mx-auto block h-2 w-2 rounded-full bg-amber-500" aria-label="Worth asking" />,
  unknown: <HelpCircle className="h-3.5 w-3.5 text-muted-foreground" aria-label="Not checked" />,
  checking: <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" aria-label="Checking" />,
};

/**
 * One crew: the pick, the name, then the same five checks on every card (this
 * kind of job, near you, still doing it, city inspections, license), so they
 * learn what to weigh while they compare. The first one leads, under "Start here".
 */
export function CrewCard({
  crew: c,
  lead,
  job,
  zip,
  home,
  check,
  on,
  onToggle,
  onOpen,
  fold = false,
}: {
  crew: ProjectCrew;
  lead: string | null;
  job: Job | null;
  zip: string;
  home: HomeWork[];
  /** Ask the city about their sign-offs (the top three only). */
  check: boolean;
  on: boolean;
  onToggle: () => void;
  onOpen: () => void;
  /** /find: a name and one line of facts, the five checks a tap away, so the three fit on one screen. */
  fold?: boolean;
}) {
  const [shown, setShown] = useState(false);
  const inspections = useInspections(c.id, check);
  const license = useStateLicense(c.id);
  const checks = crewChecks(c, job, zip, { inspections, checking: check && !inspections, license });
  const here = onThisHome(c, home);
  const box = (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      aria-label={`${on ? "Remove" : "Add"} ${c.name}`}
      onClick={onToggle}
      className={`hit mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md border transition-smooth ${on ? "border-foreground bg-foreground text-background" : "border-border bg-background"}`}
    >
      {on && <Check className="h-4 w-4" strokeWidth={2.5} />}
    </button>
  );
  const open = !fold || shown;
  const tally = checkTally(checks);
  const peek = fold && (
    <button
      type="button"
      aria-expanded={shown}
      onClick={() => {
        if (!shown) track("find_crew_checks_opened", { general: c.general, on_street: c.mine });
        setShown((x) => !x);
      }}
      className="mt-2 inline-flex min-h-[36px] items-center gap-2 rounded-full border border-border/80 py-1 pl-2.5 pr-3 text-[13px] font-semibold text-foreground/80 transition-smooth hover:border-foreground/40"
    >
      <span className="flex items-center gap-1" aria-hidden>
        {checks.map((x) => (
          <span key={x.id} className="grid h-3.5 w-3.5 place-items-center">{MARK[x.mark]}</span>
        ))}
      </span>
      {shown ? "Hide the checks" : tally.ask ? `${tally.good} line up · ${tally.ask} to ask` : "How they check out"}
      <ChevronDown className={`h-3.5 w-3.5 transition-transform ${shown ? "rotate-180" : ""}`} />
    </button>
  );
  const list = (
    <>
      {here && (
        <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-sage-soft px-2.5 py-1 text-[12px] font-semibold leading-tight">
          <HomeIcon className="h-3 w-3 shrink-0 text-sage" /> Worked on your home{here.year ? ` in ${here.year}` : ""} ({here.what.toLowerCase()})
        </p>
      )}
      {open && <ul className="mt-2.5 divide-y divide-border/60 rounded-xl border border-border/70" aria-label={`How ${c.name} measures up`}>
        {checks.map((x) => (
          <li key={x.id} className="grid grid-cols-[1rem_1fr] items-start gap-x-2.5 px-3 py-2 sm:grid-cols-[1rem_14.5rem_1fr]">
            <span className="mt-[3px] grid h-3.5 w-4 place-items-center">{MARK[x.mark]}</span>
            <span className="text-[12px] text-muted-foreground sm:text-[14px]">{x.label}</span>
            <span className="col-start-2 text-[14px] leading-snug text-foreground sm:col-start-3">{x.value}</span>
          </li>
        ))}
      </ul>}
    </>
  );
  const glance = fold && <p className="mt-1 text-[14px] leading-snug text-foreground/75">{crewGlance(checks)}</p>;
  const record = open && (
    <button type="button" onClick={onOpen} className="mt-2 inline-flex min-h-[36px] items-center gap-1 text-[14px] font-semibold underline-offset-4 hover:underline">
      Check their record <ArrowRight className="h-3.5 w-3.5" />
    </button>
  );

  if (lead !== null)
    return (
      <div className={`rounded-2xl border-2 bg-background p-4 shadow-soft transition-smooth md:p-5 ${on ? "border-foreground/70" : "border-border"}`}>
        <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-accent-soft-foreground">Start here</p>
        <div className="mt-1.5 flex items-start gap-3">
          {box}
          <div className="min-w-0 flex-1">
            {fold ? (
              <button type="button" onClick={onOpen} className="text-left font-display text-[22px] font-semibold leading-tight underline-offset-4 hover:underline">
                {c.name}
              </button>
            ) : (
              <p className="font-display text-[22px] font-semibold leading-tight md:text-[22px]">{c.name}</p>
            )}
            {lead && <p className="mt-1.5 text-[14px] leading-relaxed text-foreground/80">{lead}</p>}
            {peek}
            {list}
            {record}
          </div>
        </div>
      </div>
    );

  return (
    <div className={`rounded-2xl border bg-background p-4 transition-smooth ${on ? "border-foreground/60" : "border-border"}`}>
      <div className="flex items-start gap-3">
        {box}
        <div className="min-w-0 flex-1">
          {fold ? (
            <button type="button" onClick={onOpen} className="block max-w-full truncate text-left text-[16px] font-semibold underline-offset-4 hover:underline">
              {c.name}
            </button>
          ) : (
            <p className="truncate text-[16px] font-semibold">{c.name}</p>
          )}
          {glance}
          {peek}
          {list}
          {record}
        </div>
      </div>
    </div>
  );
}

type StepsProps = {
  title: string;
  sub?: string;
  steps: Step[];
  onProject: () => void;
  onCheck: (name: string) => void;
};

export function NextSteps({ title, sub, steps, onProject, onCheck }: StepsProps) {
  const [copied, setCopied] = useState<string | null>(null);
  if (!steps.length) return null;
  return (
    <section className={card} aria-labelledby="steps-title">
      <h2 id="steps-title" className="font-display text-[22px] font-semibold leading-tight tracking-[-0.01em] md:text-[26px]">
        {title}
      </h2>
      {sub && <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">{sub}</p>}
      <ol className="mt-4 space-y-3">
        {steps.map((s, i) => (
          <li key={s.id} className="flex gap-3.5 rounded-2xl border border-border bg-background p-4">
            <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-foreground/60 text-[12px] font-semibold">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold leading-snug">{s.title}</p>
              <p className="mt-1 text-[14px] leading-relaxed text-muted-foreground">{s.why}</p>
              <div className="mt-3">
                {s.action.kind === "copy" ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (s.action.kind !== "copy" || !copyText(s.action.text)) return;
                      track("house_step_used", { step: s.id, kind: "copy" });
                      setCopied(s.id);
                      setTimeout(() => setCopied((c) => (c === s.id ? null : c)), 2400);
                    }}
                    className="inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-full bg-foreground px-4 py-2 text-left text-[14px] font-semibold leading-snug text-background transition-smooth hover:bg-foreground/90"
                  >
                    {copied === s.id ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied === s.id ? "Copied, ready to paste" : s.action.label}
                  </button>
                ) : s.action.kind === "link" ? (
                  <a
                    href={s.action.href}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => track("house_step_used", { step: s.id, kind: "link" })}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border px-4 text-[14px] font-semibold transition-smooth hover:bg-secondary"
                  >
                    {s.action.label} <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      track("house_step_used", { step: s.id, kind: s.action.kind });
                      if (s.action.kind === "check") onCheck(s.action.name);
                      else onProject();
                    }}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border px-4 text-[14px] font-semibold transition-smooth hover:bg-secondary"
                  >
                    {s.action.label} <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
