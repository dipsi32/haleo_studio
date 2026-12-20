// The briefing: the top of the /house report, for someone who has never read a
// permit record. Four layers, in the order that matters to them
// (docs/homepage.md, "Thirteenth pass"): what stands out (public record), what it
// means (our read), what to do next, then what's on record. The answer, then what to do. Each step opens its own action
// right under it (close it out, keep me posted, the share card), so there's
// one card to read, not four. The permits themselves live in the home's
// history, the one big button below. The reading lives in src/lib/homeSummary.ts.
import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronDown } from "lucide-react";
import { track } from "@/lib/analytics";
import type { HomeSummary } from "@/lib/homeSummary";

type Props = {
  summary: HomeSummary;
  street: string;
  /** What each step opens in place, by step id ("close", "watch", "keep"). A step without one follows its link. */
  panels?: Partial<Record<string, ReactNode>>;
  /** A step to open on arrival (?focus=quake), when the summary has it. */
  initialOpen?: string | null;
};

export default function HouseSummary({ summary, street, panels = {}, initialOpen = null }: Props) {
  const [plain, turn] = splitHeadline(summary.headline);
  const [open, setOpen] = useState<string | null>(() => (initialOpen && summary.steps.some((s) => s.id === initialOpen) && panels[initialOpen] ? initialOpen : null));
  // What stands out names the finding: the headline counts it, this line says what it is.
  const showSub = true;

  const tap = (to: string, id: string) => {
    track("house_summary_step", { step: id, opened: open !== id });
    if (panels[id]) return setOpen(open === id ? null : id);
    window.open(to, "_blank", "noopener");
  };

  return (
    <section aria-labelledby="summary-title" className="rounded-3xl border border-border bg-card p-5 shadow-soft md:p-7">
      <p className="truncate text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Your home's briefing · {street}</p>

      <Layer n="01" title="What stands out" badge="Public record" first>
        <h2 id="summary-title" className="font-display text-[26px] font-semibold leading-[1.15] tracking-[-0.02em]">
          {plain} {turn && <span className="text-muted-foreground">{turn}</span>}
        </h2>
        {showSub && <p className="mt-2 text-[16px] leading-snug text-foreground/80">{summary.sub}</p>}
      </Layer>

      <Layer n="02" title="What it means" badge="Our read" ours>
        <p className="text-[16px] leading-[1.5]">{summary.meaning}</p>
      </Layer>

      {summary.steps.length > 0 && (
        <Layer n="03" title="What to do next">
          <ol className="mt-1 divide-y divide-border">
            {summary.steps.map((s, i) => {
              const here = !!panels[s.id];
              const shown = open === s.id;
              return (
                <li key={s.id}>
                  <button type="button" aria-expanded={here ? shown : undefined} onClick={() => tap(s.go.to, s.id)} className="flex w-full items-center gap-3 py-3.5 text-left">
                    <span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-foreground text-[13px] font-semibold text-background">
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1 text-[16px] font-semibold leading-snug">{s.title}</span>
                    {here ? (
                      <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${shown ? "rotate-180" : ""}`} />
                    ) : (
                      <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    )}
                  </button>
                  <AnimatePresence initial={false}>
                    {shown && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className="overflow-hidden"
                      >
                        <div className="pb-4 pl-9">{panels[s.id]}</div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ol>
        </Layer>
      )}

      {summary.facts.length > 0 && (
        <Layer n={summary.steps.length ? "04" : "03"} title="What's on record" badge="Public record">
          <dl className="grid grid-cols-3 gap-3">
            {summary.facts.slice(0, 3).map((f) => (
              <div key={f.label}>
                <dt className="sr-only">{f.label}</dt>
                <dd className="font-display text-[26px] font-medium leading-none tabular-nums">{f.value}</dd>
                <dd className="mt-1 text-[13px] leading-snug text-muted-foreground">{f.label}</dd>
              </div>
            ))}
          </dl>
        </Layer>
      )}
    </section>
  );
}

/** One layer of the briefing: a numbered label, where it comes from, then what it says. */
function Layer({ n, title, badge, ours = false, first = false, children }: { n: string; title: string; badge?: string; ours?: boolean; first?: boolean; children: ReactNode }) {
  return (
    <div className={first ? "mt-4" : "mt-5 border-t border-border pt-5"}>
      <div className="mb-2.5 flex items-center justify-between gap-3">
        <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
          {n} · {title}
        </p>
        {badge && <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${ours ? "bg-accent/15 text-[#8a4a10]" : "bg-secondary text-muted-foreground"}`}>{badge}</span>}
      </div>
      {children}
    </div>
  );
}

/** "One thing worth a closer look." → ["One thing", "worth a closer look."]: the plain part, then the quieter turn. */
const splitHeadline = (h: string): [string, string] => {
  const m = /^(.*?)( worth a closer look\.| on paper\.|, with work underway\.| found\.)$/.exec(h);
  return m ? [m[1], m[2].replace(/^,\s*/, "").trim()] : [h, ""];
};
