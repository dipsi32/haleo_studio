// "In short": the top of the /house report, for someone who has never read a
// permit record. The answer, the numbers behind it, and what to do (each step
// jumps to the card that does it). The permits themselves live in the home's
// history, one tap below: this card doesn't repeat them.
// The reading lives in src/lib/homeSummary.ts.
import { ArrowRight } from "lucide-react";
import { SourceBadge } from "@/components/quote/QuoteBits";
import { track } from "@/lib/analytics";
import { SIGNED_OFF, type HomeSummary, type Status } from "@/lib/homeSummary";

const FACT: Record<Status | "total", string> = { total: "text-foreground", done: "text-sage", underway: "text-foreground", unfinished: "text-danger", cancelled: "", unknown: "" };

/** Steps whose card sits just below, with its own explanation. */
const HERE = new Set(["#close-out", "#keep-posted"]);

export default function HouseSummary({ summary, street }: { summary: HomeSummary; street: string }) {
  const [plain, turn] = splitHeadline(summary.headline);

  const go = (to: string, id: string) => {
    track("house_summary_step", { step: id });
    if (to.startsWith("#")) {
      const el = document.getElementById(to.slice(1));
      // A folded section (the share card) opens on the way there.
      if (el instanceof HTMLDetailsElement) el.open = true;
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    window.open(to, "_blank", "noopener");
  };

  return (
    <section aria-labelledby="summary-title" className="rounded-3xl border border-border bg-card p-5 shadow-soft md:p-7">
      <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">In short · {street}</p>
      <h2 id="summary-title" className="mt-2 font-display text-[26px] font-semibold leading-[1.15] tracking-[-0.02em]">
        {plain} {turn && <span className="text-muted-foreground">{turn}</span>}
      </h2>
      <p className="mt-2 text-[16px] leading-snug text-foreground/80">{summary.sub}</p>

      <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-4">
        {summary.facts.map((f) => (
          <div key={f.label} className="bg-card px-3.5 py-3">
            <dd className={`text-[24px] font-semibold leading-none tabular-nums ${FACT[f.status]}`}>{f.value}</dd>
            <dt className="mt-1.5 text-[12px] leading-tight text-muted-foreground">{f.label}</dt>
          </div>
        ))}
      </dl>

      <h3 className="mt-7 text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">What to do</h3>
      <ol className="mt-2 space-y-3">
        {summary.steps.map((s, i) => (
          <li key={s.id} className="flex gap-3">
            <span aria-hidden className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-foreground text-[13px] font-semibold text-background">
              {i + 1}
            </span>
            <div className="min-w-0">
              <p className="text-[16px] font-semibold leading-snug">{s.title}</p>
              {/* A card right below says the why; repeating it here is noise. */}
              {!HERE.has(s.go.to) && <p className="mt-0.5 text-[14px] leading-snug text-muted-foreground">{s.why}</p>}
              <button type="button" onClick={() => go(s.go.to, s.id)} className="hit mt-1.5 inline-flex items-center gap-1 text-[14px] font-semibold underline-offset-4 hover:underline">
                {s.go.label} <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </li>
        ))}
      </ol>

      <p className="mt-5 flex items-start gap-2 text-[13px] leading-snug text-muted-foreground">
        <span>{SIGNED_OFF}</span>
        <SourceBadge source="ours" className="px-1.5 py-0 text-[11px]" />
      </p>
    </section>
  );
}

/** "One thing to deal with." → ["One thing", "to deal with."]: the plain part, then the quieter turn. */
const splitHeadline = (h: string): [string, string] => {
  const m = /^(.*?)( to deal with\.| on paper\.|, with work underway\.| found\.)$/.exec(h);
  return m ? [m[1], m[2].replace(/^,\s*/, "").trim()] : [h, ""];
};
