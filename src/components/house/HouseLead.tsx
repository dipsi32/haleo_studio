// What leads the house page, for the reason they came (src/lib/homeIntent.ts).
//   ProjectCrews: "Who's built near you": the answer to "Show me who's built
//     it", from the city's permits in their ZIP, their street first, each with
//     "Check their record".
//   PlanProject: "What are you planning?": pick the job, into the brief.
//   NextSteps: what to do with the record: "What to ask before you offer"
//     (buyer), "Before you list" (seller), "Before you start" (project). Each
//     step has its one action: copy a note, open the city's site, or a record.
import { useState } from "react";
import { ArrowRight, Check, Copy, ExternalLink, Loader2, MapPin } from "lucide-react";
import { track } from "@/lib/analytics";
import { copyText } from "@/lib/copyText";
import { useAreaContractors } from "@/lib/useAreaData";
import { crewsForJob, JOB_STARTS, jobOf, type Job, type JobStart } from "@/lib/projectCrews";
import type { Step } from "@/lib/houseReport";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const month = (iso: string | null) => (iso && /^\d{4}-\d{2}/.test(iso) ? `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}` : null);
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

const card = "rounded-3xl border border-border bg-card p-5 shadow-soft md:p-7";
const badge = "inline-flex items-center rounded-full bg-sage-soft px-2 py-0.5 text-[11px] font-medium text-sage";

type CrewsProps = {
  zip: string;
  /** Their street ("Lenora Ave"), so crews who've worked on it come first. */
  street: string | null;
  /** A job from an older link (?job=kitchen) narrows the list; none shows everyone building nearby. */
  job: Job | null;
  onContractor: (name: string, id: string) => void;
};

const SHOWN = 5;

/** "Show me who's built it": the contractors with permits on homes near them, their street first, each one tap from their record. */
export function ProjectCrews({ zip, street, job, onContractor }: CrewsProps) {
  const area = useAreaContractors(zip, true);
  const [all, setAll] = useState(false);
  const any = jobOf("other")!;
  const ranked = crewsForJob(area.crews, job ?? any, street, 12);
  const crews = all ? ranked : ranked.slice(0, SHOWN);
  const loading = area.status === "idle" || area.status === "loading";
  const exact = crews.filter((c) => !c.general).length;
  const what = job && job.key !== "other" ? job.plural : null;

  return (
    <section className={card} aria-labelledby="crews-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="crews-title" className="font-display text-[23px] font-medium leading-tight tracking-[-0.01em] md:text-[26px]">
          {what ? `Who's built ${what} near you` : "Who's built near you"}
        </h2>
        <span className={badge}>Public record</span>
      </div>
      <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted-foreground">
        Contractors with permits on homes in {zip}, from San José's records. Anyone who has worked on your street comes first.
      </p>

      {loading ? (
        <p className="mt-5 flex items-start gap-2 text-[14px] text-muted-foreground">
          <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-accent" />
          <span>Reading every permit in {zip} from the city. The first look at a ZIP can take a minute or two; after that it's instant.</span>
        </p>
      ) : area.status === "failed" ? (
        <p className="mt-5 text-[14px] text-muted-foreground">We couldn't read {zip}'s permits just now. Try again in a minute.</p>
      ) : !crews.length ? (
        <p className="mt-5 text-[14px] leading-relaxed text-muted-foreground">No one has pulled {job?.permits ?? "permits"} in {zip} in the records we hold yet.</p>
      ) : (
        <>
          {area.status === "growing" && (
            <p className="mt-4 flex items-center gap-2 text-[12.5px] text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" /> Reading the rest of {zip}. This list fills in when it lands.
            </p>
          )}
          <ul className="mt-4 space-y-2.5">
            {crews.map((c, i) => (
              <li key={c.id}>
                {c.general && (i === 0 || !crews[i - 1].general) && (
                  <p className="mb-2 mt-4 text-[13px] text-muted-foreground">
                    {exact ? "Also nearby: " : ""}contractors with general remodel permits in {zip}. Their permits don't name the room, so ask about {what ?? "your project"}.
                  </p>
                )}
                <div className="rounded-2xl border border-border bg-background p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[16px] font-medium">{c.name}</p>
                      <p className="mt-0.5 text-[13.5px]">
                        {c.general
                          ? plural(c.jobPermits, "remodel permit")
                          : what
                            ? plural(c.jobPermits, job!.permits.replace(/s$/, ""))
                            : `${plural(c.count, "permit")} near you`}
                        {!what && c.kinds.length > 0 && <span className="text-muted-foreground"> · {c.kinds.slice(0, 2).join(", ")}</span>}
                      </p>
                    </div>
                    {c.mine && <span className="shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-[11.5px] font-medium text-accent-soft-foreground">Your street</span>}
                  </div>
                  {c.streets.length > 0 && (
                    <p className="mt-1.5 flex items-start gap-1.5 text-[12.5px] leading-snug text-muted-foreground">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>
                        {c.streets
                          .slice(0, 3)
                          .map((x) => x.name)
                          .join(", ")}
                        {c.streets.length > 3 ? ` +${c.streets.length - 3} more` : ""}
                        {c.latest ? ` · latest ${month(c.latest)}` : ""}
                      </span>
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      track("house_area_crew_opened", { on_street: c.mine, job: job?.key ?? "any", general: c.general });
                      onContractor(c.name, c.id);
                    }}
                    className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-foreground px-4 text-[14.5px] font-medium text-background transition-smooth hover:bg-foreground/90 sm:w-auto"
                  >
                    Check their record <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {ranked.length > SHOWN && (
            <button type="button" onClick={() => setAll((x) => !x)} className="mt-3 min-h-[40px] text-[14px] font-medium underline-offset-4 hover:underline">
              {all ? "Show fewer" : `Show ${ranked.length - SHOWN} more`}
            </button>
          )}
          <p className="mt-3 text-[12.5px] text-muted-foreground">Permits on file, not ratings. Haleo doesn't vet or rank anyone.</p>
        </>
      )}
    </section>
  );
}

/** "What are you planning?": the step from the record to a brief. Pick the job; the brief takes photos, Haleo reads them, then best fits and sending. */
export function PlanProject({ onPick }: { onPick: (start: JobStart) => void }) {
  return (
    <section className="rounded-3xl border border-accent/30 bg-accent-soft/60 p-5 shadow-soft md:p-7" aria-labelledby="plan-title">
      <h2 id="plan-title" className="font-display text-[23px] font-medium leading-tight tracking-[-0.01em] md:text-[26px]">
        What are you planning?
      </h2>
      <p className="mt-1.5 text-[14.5px] leading-relaxed text-foreground/75">
        Pick one and add a few photos. Haleo writes it up as a short brief, shows you the best fits, and sends it for you.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {JOB_STARTS.map((j) => (
          <button
            key={j.label}
            type="button"
            onClick={() => {
              track("house_job_started", { job: j.label, where: "plan" });
              onPick(j);
            }}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-border bg-card px-5 text-[15px] font-medium transition-smooth hover:border-foreground/50"
          >
            {j.label}
            {j.label === "Something else" && <ArrowRight className="h-3.5 w-3.5" />}
          </button>
        ))}
      </div>
      <ol className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-foreground/70">
        {["Photos", "Your brief", "Best fits", "Sent"].map((x, i) => (
          <li key={x}>
            <span className="font-medium text-foreground">{i + 1}</span> {x}
          </li>
        ))}
      </ol>
    </section>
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
      <h2 id="steps-title" className="font-display text-[23px] font-medium leading-tight tracking-[-0.01em] md:text-[26px]">
        {title}
      </h2>
      {sub && <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted-foreground">{sub}</p>}
      <ol className="mt-4 space-y-3">
        {steps.map((s, i) => (
          <li key={s.id} className="flex gap-3.5 rounded-2xl border border-border bg-background p-4">
            <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-foreground/60 text-[12px] font-medium">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <p className="text-[15.5px] font-medium leading-snug">{s.title}</p>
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
                    className="inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-full bg-foreground px-4 py-2 text-left text-[14px] font-medium leading-snug text-background transition-smooth hover:bg-foreground/90"
                  >
                    {copied === s.id ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied === s.id ? "Copied, ready to paste" : s.action.label}
                  </button>
                ) : s.action.kind === "link" ? (
                  <a
                    href={s.action.href}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => track("house_step_used", { step: s.id, kind: "link" })}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border px-4 text-[14px] font-medium transition-smooth hover:bg-secondary"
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
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border px-4 text-[14px] font-medium transition-smooth hover:bg-secondary"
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
