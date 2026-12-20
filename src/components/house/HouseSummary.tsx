// "In short": the top of the /house report, for someone who has never read a
// permit record. The answer, then what to do. Each step opens its own action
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
  // The step already says what the permit is; the sub line would say it twice.
  const showSub = !summary.steps.some((s) => panels[s.id]);

  const tap = (to: string, id: string) => {
    track("house_summary_step", { step: id, opened: open !== id });
    if (panels[id]) return setOpen(open === id ? null : id);
    window.open(to, "_blank", "noopener");
  };

  return (
    <section aria-labelledby="summary-title" className="rounded-3xl border border-border bg-card p-5 shadow-soft md:p-7">
      <p className="truncate text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">In short · {street}</p>
      <h2 id="summary-title" className="mt-2 font-display text-[26px] font-semibold leading-[1.15] tracking-[-0.02em]">
        {plain} {turn && <span className="text-muted-foreground">{turn}</span>}
      </h2>
      {showSub && <p className="mt-2 text-[16px] leading-snug text-foreground/80">{summary.sub}</p>}

      <ol className="mt-4 divide-y divide-border border-t border-border">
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
    </section>
  );
}

/** "One thing to deal with." → ["One thing", "to deal with."]: the plain part, then the quieter turn. */
const splitHeadline = (h: string): [string, string] => {
  const m = /^(.*?)( to deal with\.| on paper\.|, with work underway\.| found\.)$/.exec(h);
  return m ? [m[1], m[2].replace(/^,\s*/, "").trim()] : [h, ""];
};
