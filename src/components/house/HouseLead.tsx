// What leads the house page, for the reason they came (src/lib/homeIntent.ts).
//   ProjectCrews: "Who's built near you": the answer to "Show me who's built
//     it", from the city's permits in their ZIP, their street first, each with
//     "Check their record".
//   NextSteps: what to do with the record: "What to ask before you offer"
//     (buyer), "Before you list" (seller), "Before you start" (project). Each
//     step has its one action: copy a note, open the city's site, or a record.
import { useState } from "react";
import { ArrowRight, Check, Copy, ExternalLink, Loader2, MapPin } from "lucide-react";
import { track } from "@/lib/analytics";
import { copyText } from "@/lib/copyText";
import { useAreaContractors } from "@/lib/useAreaData";
import { crewsForJob, JOBS, jobOf, type Job, type JobKey } from "@/lib/projectCrews";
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
  /** The project (?job=kitchen). None: everyone building nearby, builders first. */
  job: Job | null;
  onJob: (key: JobKey) => void;
  onContractor: (name: string, id: string) => void;
  /** "Request quotes from these 3". */
  onRequest: (picked: { id: string; name: string }[]) => void;
  /** A request they already sent from here: who, and a way to share it. */
  sentSummary?: { names: string[]; onShare: () => void } | null;
};

const TOP = 3;

/**
 * "Show me who's built it": the contractors with permits on homes near them,
 * their street first. One tap on the project re-ranks to the top three for
 * that job. The top three are picked for them; "Request quotes from these 3"
 * opens a request that's already written (QuoteRequest).
 */
export function ProjectCrews({ zip, street, job, onJob, onContractor, onRequest, sentSummary }: CrewsProps) {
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

  return (
    <section className={card} aria-labelledby="crews-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="crews-title" className="font-display text-[23px] font-medium leading-tight tracking-[-0.01em] md:text-[26px]">
          {what ? `Who's done ${what} near you` : "Who's built near you"}
        </h2>
        <span className={badge}>Public record</span>
      </div>
      <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted-foreground">
        {what
          ? `The contractors with the most ${job!.permits} in ${zip}, from San José's records. Your street first.`
          : `From San José's permit records for ${zip}. Pick your project to see the top three for it.`}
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

      {sentSummary && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-sage-soft px-4 py-3 text-[14px]">
          <span>
            <Check className="mr-1 inline h-4 w-4 text-sage" /> You asked {sentSummary.names.join(", ")}.
          </span>
          <button type="button" onClick={sentSummary.onShare} className="font-medium underline underline-offset-4">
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
            <p className="mt-4 flex items-center gap-2 text-[12.5px] text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" /> Reading the rest of {zip}. This list fills in when it lands.
            </p>
          )}
          {what && ranked.length < TOP && (
            <p className="mt-4 text-[13.5px] text-muted-foreground">
              Only {ranked.length} contractor{ranked.length === 1 ? " has" : "s have"} {job!.permits} in {zip} in the records we hold. We won't pad the list.
            </p>
          )}
          <ul className="mt-4 space-y-2.5">
            {shown.map((c, i) => {
              const on = chosen.has(c.id);
              return (
                <li key={c.id}>
                  {c.general && (i === 0 || !shown[i - 1].general) && (
                    <p className="mb-2 mt-4 text-[13px] text-muted-foreground">
                      {exact ? "Also nearby: " : ""}contractors with general remodel permits in {zip}. Their permits don't name the room, so ask about {what ?? "your project"}.
                    </p>
                  )}
                  <div className={`rounded-2xl border bg-background p-4 transition-smooth ${on ? "border-foreground/60" : "border-border"}`}>
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={on}
                        aria-label={`${on ? "Remove" : "Add"} ${c.name}`}
                        onClick={() => toggle(c.id)}
                        className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md border transition-smooth ${on ? "border-foreground bg-foreground text-background" : "border-border"}`}
                      >
                        {on && <Check className="h-4 w-4" strokeWidth={2.5} />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="truncate text-[16px] font-medium">{c.name}</p>
                          {c.mine && <span className="shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-[11.5px] font-medium text-accent-soft-foreground">Your street</span>}
                        </div>
                        <p className="mt-0.5 text-[13.5px]">
                          {c.general ? plural(c.jobPermits, "remodel permit") : what ? plural(c.jobPermits, job!.permits.replace(/s$/, "")) : `${plural(c.count, "permit")} near you`}
                          {!what && c.kinds.length > 0 && <span className="text-muted-foreground"> · {c.kinds.slice(0, 2).join(", ")}</span>}
                          {c.latest ? <span className="text-muted-foreground"> · latest {month(c.latest)}</span> : null}
                        </p>
                        {c.streets.length > 0 && (
                          <p className="mt-1 flex items-start gap-1.5 text-[12.5px] leading-snug text-muted-foreground">
                            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            <span>
                              {c.streets
                                .slice(0, 3)
                                .map((x) => x.name)
                                .join(", ")}
                              {c.streets.length > 3 ? ` +${c.streets.length - 3} more` : ""}
                            </span>
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            track("house_area_crew_opened", { on_street: c.mine, job: job?.key ?? "any", general: c.general });
                            onContractor(c.name, c.id);
                          }}
                          className="mt-2 inline-flex min-h-[36px] items-center gap-1 text-[13.5px] font-medium underline-offset-4 hover:underline"
                        >
                          Check their record <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          {ranked.length > TOP && (
            <button type="button" onClick={() => setMore((x) => !x)} className="mt-3 min-h-[40px] text-[14px] font-medium underline-offset-4 hover:underline">
              {more ? "Show the top three" : `See ${ranked.length - TOP} more`}
            </button>
          )}

          <div className="sticky bottom-3 z-10 mt-4">
            <button
              type="button"
              disabled={!count}
              onClick={() => onRequest(ranked.filter((c) => chosen.has(c.id)).map((c) => ({ id: c.id, name: c.name })))}
              className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-foreground px-6 text-[16px] font-medium text-background shadow-lift transition-smooth hover:bg-foreground/90 disabled:opacity-40"
            >
              {count ? `Request quotes from ${count === 1 ? "this one" : `these ${count}`}` : "Pick who to ask"} <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2 text-center text-[12.5px] text-muted-foreground">Permits on file, not ratings. Haleo doesn't vet or rank anyone.</p>
        </>
      )}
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
