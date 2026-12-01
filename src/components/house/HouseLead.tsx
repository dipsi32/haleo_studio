// What leads the house page, for the reason they came (src/lib/homeIntent.ts).
//   ProjectCrews: "Who's built kitchens near you": the answer to "Show me
//     who's built it", from the city's permits in their ZIP, their street first.
//   NextSteps: what to do with the record: "What to ask before you offer"
//     (buyer), "Before you list" (seller), "Before you start" (project). Each
//     step has its one action: copy a note, open the city's site, or a record.
import { useState } from "react";
import { ArrowRight, Check, Copy, ExternalLink, Loader2, MapPin } from "lucide-react";
import { track } from "@/lib/analytics";
import { copyText } from "@/lib/copyText";
import { useAreaContractors } from "@/lib/useAreaData";
import { crewsForJob, JOBS, type Job, type JobKey } from "@/lib/projectCrews";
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
  job: Job;
  onJob: (key: JobKey) => void;
  onContractor: (name: string, id: string) => void;
  onQuote: (job: Job) => void;
};

export function ProjectCrews({ zip, street, job, onJob, onContractor, onQuote }: CrewsProps) {
  const area = useAreaContractors(zip, true);
  const crews = crewsForJob(area.crews, job, street);
  const loading = area.status === "idle" || area.status === "loading";
  const exact = crews.filter((c) => !c.general).length;

  return (
    <section className={card} aria-labelledby="crews-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="crews-title" className="font-display text-[23px] font-medium leading-tight tracking-[-0.01em] md:text-[26px]">
          Who's built {job.plural} near you
        </h2>
        <span className={badge}>Public record</span>
      </div>
      <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted-foreground">
        Contractors with {job.permits} in {zip}, from San José's records. Anyone who has worked on your street comes first.
      </p>

      <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="The project">
        {JOBS.map((j) => (
          <button
            key={j.key}
            type="button"
            aria-pressed={j.key === job.key}
            onClick={() => {
              if (j.key === job.key) return;
              track("house_job_started", { job: j.label, where: "crews" });
              onJob(j.key);
            }}
            className={`min-h-[36px] rounded-full border px-3 text-[13.5px] transition-smooth ${
              j.key === job.key ? "border-foreground bg-foreground text-background" : "border-border bg-background hover:border-foreground/40"
            }`}
          >
            {j.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="mt-5 flex items-start gap-2 text-[14px] text-muted-foreground">
          <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-accent" />
          <span>Reading every permit in {zip} from the city. The first look at a ZIP can take a minute or two; after that it's instant.</span>
        </p>
      ) : area.status === "failed" ? (
        <p className="mt-5 text-[14px] text-muted-foreground">We couldn't read {zip}'s permits just now. Try again in a minute.</p>
      ) : !crews.length ? (
        <p className="mt-5 text-[14px] leading-relaxed text-muted-foreground">
          No one has pulled {job.permits} in {zip} in the records we hold yet.{" "}
          {job.key !== "other" && (
            <button type="button" onClick={() => onJob("other")} className="font-medium text-foreground underline underline-offset-4">
              See everyone working in {zip}
            </button>
          )}
        </p>
      ) : (
        <>
          {area.status === "growing" && (
            <p className="mt-4 flex items-center gap-2 text-[12.5px] text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" /> Reading the rest of {zip}. This list fills in when it lands.
            </p>
          )}
          <ul className="mt-4 space-y-2">
            {crews.map((c, i) => (
              <li key={c.id}>
                {c.general && (i === 0 || !crews[i - 1].general) && (
                  <p className="mb-2 mt-4 text-[13px] text-muted-foreground">
                    {exact ? "Also nearby: " : ""}contractors with general remodel permits in {zip}. Their permits don't name the room, so ask about {job.plural}.
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    track("house_area_crew_opened", { on_street: c.mine, job: job.key, general: c.general });
                    onContractor(c.name, c.id);
                  }}
                  className="group w-full rounded-2xl border border-border bg-background p-4 text-left transition-smooth hover:border-foreground/30"
                >
                  <span className="flex items-center justify-between gap-3">
                    <span className="min-w-0 truncate text-[15.5px] font-medium">{c.name}</span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-smooth group-hover:translate-x-0.5" />
                  </span>
                  <span className="mt-0.5 block text-[13.5px]">
                    {c.general ? plural(c.jobPermits, "remodel permit") : job.kind ? plural(c.jobPermits, job.permits.replace(/s$/, "")) : plural(c.count, "permit")}
                    {c.latest ? <span className="text-muted-foreground"> · latest {month(c.latest)}</span> : null}
                  </span>
                  {c.streets.length > 0 && (
                    <span className="mt-1 flex items-start gap-1.5 text-[12.5px] leading-snug text-muted-foreground">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>
                        {c.mine && <span className="mr-1 rounded-full bg-accent-soft px-1.5 py-0.5 text-[11px] font-medium text-accent-soft-foreground">Your street</span>}
                        {c.streets
                          .slice(0, 3)
                          .map((s) => s.name)
                          .join(", ")}
                        {c.streets.length > 3 ? ` +${c.streets.length - 3} more` : ""}
                      </span>
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[12.5px] text-muted-foreground">Permits on file, not ratings. Haleo doesn't vet or rank anyone. Open a name to see their full record.</p>
        </>
      )}

      <div className="mt-5 border-t border-border pt-5">
        <button
          type="button"
          onClick={() => onQuote(job)}
          className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-foreground px-6 text-[15.5px] font-medium text-background transition-smooth hover:bg-foreground/90 sm:w-auto"
        >
          Describe your {job.key === "other" ? "project" : job.label.toLowerCase()} to get quotes <ArrowRight className="h-4 w-4" />
        </button>
        <p className="mt-2 text-[13px] text-muted-foreground">Once, in your words. Your address and this home's history go with it, so you don't explain it on every call.</p>
      </div>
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
                    className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full bg-foreground px-4 text-[14px] font-medium text-background transition-smooth hover:bg-foreground/90"
                  >
                    {copied === s.id ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied === s.id ? "Copied. Paste it in a text or email" : s.action.label}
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
