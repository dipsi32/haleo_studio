// "In short": the top of the /house report, for someone who has never read a
// permit record. The answer, the numbers behind it, what to do (each step
// jumps to the card that does it), then every permit on file in plain words.
// The reading lives in src/lib/homeSummary.ts.
import { useState } from "react";
import { ArrowRight, Check, ChevronDown, Circle, Clock, X } from "lucide-react";
import { SourceBadge } from "@/components/quote/QuoteBits";
import { track } from "@/lib/analytics";
import { SIGNED_OFF, type HomeSummary, type Status } from "@/lib/homeSummary";

const MARK: Record<Status, { icon: JSX.Element; chip: string }> = {
  done: { icon: <Check className="h-3.5 w-3.5" strokeWidth={2.75} />, chip: "text-sage" },
  underway: { icon: <Clock className="h-3.5 w-3.5" strokeWidth={2.25} />, chip: "text-foreground" },
  unfinished: { icon: <X className="h-3.5 w-3.5" strokeWidth={2.75} />, chip: "text-danger" },
  cancelled: { icon: <Circle className="h-3 w-3" strokeWidth={2} />, chip: "text-muted-foreground" },
  unknown: { icon: <Circle className="h-3 w-3" strokeWidth={2} />, chip: "text-muted-foreground" },
};
const FACT: Record<Status | "total", string> = { total: "text-foreground", done: "text-sage", underway: "text-foreground", unfinished: "text-danger", cancelled: "", unknown: "" };

const LIST_START = 6;

export default function HouseSummary({ summary, street }: { summary: HomeSummary; street: string }) {
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const items = all ? summary.items : summary.items.slice(0, LIST_START);
  const [plain, turn] = splitHeadline(summary.headline);

  const go = (to: string, id: string) => {
    track("house_summary_step", { step: id });
    if (to.startsWith("#")) {
      document.getElementById(to.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" });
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
              <p className="mt-0.5 text-[14px] leading-snug text-muted-foreground">{s.why}</p>
              <button type="button" onClick={() => go(s.go.to, s.id)} className="hit mt-1.5 inline-flex items-center gap-1 text-[14px] font-semibold underline-offset-4 hover:underline">
                {s.go.label} <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </li>
        ))}
      </ol>

      {summary.items.length > 0 && (
        <>
          <div className="mt-7 flex items-baseline justify-between gap-3">
            <h3 className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Every permit on file</h3>
            <SourceBadge source="record" className="px-1.5 py-0 text-[11px]" />
          </div>
          <ul className="mt-2 divide-y divide-border border-y border-border">
            {items.map((it, i) => {
              const key = it.permit ?? `${it.year}-${i}`;
              const shown = open === key;
              return (
                <li key={key}>
                  <button
                    type="button"
                    aria-expanded={shown}
                    onClick={() => {
                      setOpen(shown ? null : key);
                      if (!shown) track("house_summary_permit", { status: it.status });
                    }}
                    className="flex w-full items-center gap-3 py-3 text-left"
                  >
                    <span className="w-10 shrink-0 text-[14px] tabular-nums text-muted-foreground">{it.year ?? "—"}</span>
                    <span className="min-w-0 flex-1">
                      <span className={`block text-[15px] font-semibold leading-snug ${it.status === "cancelled" ? "text-muted-foreground line-through decoration-1" : ""}`}>
                        {it.name}
                        {it.size && <span className="font-normal text-muted-foreground"> · {it.size}</span>}
                      </span>
                      {it.by && <span className="block truncate text-[13px] text-muted-foreground">{it.by}</span>}
                    </span>
                    <span className={`inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold ${MARK[it.status].chip}`}>
                      {MARK[it.status].icon} {it.statusWord}
                    </span>
                    <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${shown ? "rotate-180" : ""}`} />
                  </button>
                  {shown && (
                    <div className="-mt-1 pb-3 pl-[52px] text-[13px] leading-snug text-muted-foreground">
                      <p>
                        <span className="font-semibold text-foreground">The city's words:</span> {it.cityWords}
                      </p>
                      {it.permit && <p className="mt-0.5">Permit {it.permit}</p>}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {summary.items.length > LIST_START && !all && (
            <button type="button" onClick={() => setAll(true)} className="hit mt-2 text-[14px] font-semibold underline-offset-4 hover:underline">
              Show all {summary.items.length}
            </button>
          )}
        </>
      )}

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
