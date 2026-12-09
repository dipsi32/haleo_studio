// What this home's own permit record means for the job: we read every permit
// on file and say the one or two things a contractor should know before
// quoting. The fact is the city's; why it matters is our read, and each line
// leads with its label so the source is the first thing you see.
//   - /find ("optIn"): one quiet row under the three names, so the list keeps
//     the focus. It says how much digging it took; they open it if they want.
//   - the house page: open, with the note that it goes in their request.
// Logic in crewFit.ts (headsUps, recordHook, recordLead).
import { useState } from "react";
import { ChevronDown, ScrollText } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { SourceBadge } from "@/components/quote/QuoteBits";
import type { HeadsUp } from "@/lib/crewFit";
import { recordHook, recordLead } from "@/lib/crewFit";
import { track } from "@/lib/analytics";

type Props = {
  heads: HeadsUp[];
  /** How many permits are on file for this home, and the earliest year. */
  permits: number;
  since: number | null;
  /** "123 Sample St", or null when we only know the street. */
  address: string | null;
  /** "whole-home remodel", or "" for something else. */
  project: string;
  /** Closed until they ask, and without the request note (/find). */
  optIn?: boolean;
  /** Without its own card, as one entry in a list (/find's BeforeYouCall). */
  plain?: boolean;
  className?: string;
};

export const Findings = ({ heads }: { heads: HeadsUp[] }) => (
  <ul className="space-y-4">
    {heads.map((h) => (
      <li key={h.id}>
        <p className="text-[16px] font-semibold leading-snug">
          <SourceBadge source="record" className="mr-1.5" />
          {h.fact}
        </p>
        <p className="mt-1.5 text-[15px] leading-relaxed text-foreground/80">
          <SourceBadge source="ours" className="mr-1.5" />
          {h.why}
        </p>
      </li>
    ))}
  </ul>
);

export default function RecordFinding({ heads, permits, since, address, project, optIn, plain, className = "" }: Props) {
  const [open, setOpen] = useState(false);
  if (!heads.length) return null;

  if (optIn) {
    const hook = recordHook({ permits, since, project, count: heads.length });
    return (
      <section aria-label="From your home's permit record" className={`${plain ? "" : "rounded-2xl border border-border bg-card shadow-soft"} ${className}`}>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => {
            if (!open) track("find_record_opened", { count: heads.length, permits });
            setOpen((x) => !x);
          }}
          className={`flex w-full items-start gap-3 text-left ${plain ? "" : "p-4 md:p-5"}`}
        >
          <ScrollText className="mt-1 h-4 w-4 shrink-0 text-accent" />
          <span className="min-w-0 flex-1">
            <span className="block text-[16px] font-semibold leading-snug">
              {hook.lead} <span className="text-muted-foreground">{hook.turn}</span>
            </span>
            <span className="mt-1 block text-[14px] font-semibold text-accent">{open ? "Hide it" : "Read what we found"}</span>
          </span>
          <ChevronDown className={`mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
              <div className={plain ? "pl-7 pt-4" : "border-t border-border px-4 pb-5 pt-4 md:px-5"}>
                <Findings heads={heads} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    );
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      aria-label="From your home's permit record"
      className={`rounded-2xl border border-accent/30 bg-accent-soft/50 p-4 md:p-5 ${className}`}
    >
      <p className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.1em] text-accent-soft-foreground">
        <ScrollText className="h-3.5 w-3.5" /> From your home's permit record
      </p>
      <p className="mt-1.5 text-[15px] leading-relaxed text-foreground/80">{recordLead({ permits, since, address, project, count: heads.length })}</p>
      <div className="mt-3 rounded-xl bg-background/70 p-3.5">
        <Findings heads={heads} />
      </div>
      <p className="mt-3 text-[14px] leading-snug text-foreground/75">
        We'll put {heads.length === 1 ? "this" : "these"} in your request, so each contractor can look and price {heads.length === 1 ? "it" : "them"} in.
      </p>
    </motion.section>
  );
}
