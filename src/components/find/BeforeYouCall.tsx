// /find, last on the crews step: "Since you're here". Two things we found in
// the records that most people only learn the hard way, each as one figure:
// how long a permit like theirs takes in their ZIP (our read of the city's
// dates), and how many permits on their own home matter for this job (opened
// if they want it). Each tile is a figure, a few words and one thing to ask.
// Hidden until there's at least one thing to say.
import { useState } from "react";
import { ChevronDown, ScrollText } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import PermitTimeline from "@/components/find/PermitTimeline";
import { Findings } from "@/components/find/RecordFinding";
import { SourceBadge } from "@/components/quote/QuoteBits";
import { recordStat, type HeadsUp } from "@/lib/crewFit";
import { track } from "@/lib/analytics";

type Props = {
  /** The timeline, when this job has one: zip, job key, and its permits in words ("kitchen permits"). */
  timeline: { zip: string; job: string; permits: string } | null;
  /** What this home's record means for the job, and the record's size. */
  heads: HeadsUp[];
  permits: number;
  since: number | null;
  address: string | null;
  project: string;
  className?: string;
};

export default function BeforeYouCall({ timeline, heads, permits, since, project, className = "" }: Props) {
  const [timed, setTimed] = useState(false);
  const [open, setOpen] = useState(false);
  const any = timed || heads.length > 0;
  const both = timed && heads.length > 0;
  const rec = heads.length ? recordStat({ permits, since, count: heads.length, project }) : null;
  return (
    <section aria-labelledby="before-you-call" className={`${any ? "" : "hidden"} ${className}`}>
      <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-accent-soft-foreground">Since you're here</p>
      <h2 id="before-you-call" className="mt-1.5 font-display text-[22px] font-semibold leading-[1.2] tracking-[-0.01em]">
        Worth knowing <span className="text-muted-foreground">before you call.</span>
      </h2>
      <div className={`mt-4 grid gap-2.5 ${both ? "grid-cols-2" : ""}`}>
        {timeline && <PermitTimeline {...timeline} variant="stat" onReady={setTimed} />}
        {rec && (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => {
              if (!open) track("find_record_opened", { count: heads.length, permits });
              setOpen((x) => !x);
            }}
            className={`flex flex-col rounded-2xl border p-4 text-left transition-smooth ${open ? "border-foreground/40 bg-accent-soft/40" : "border-border bg-card hover:border-foreground/30"}`}
          >
            <ScrollText className="h-4 w-4 text-accent" />
            <span className="mt-2 font-display text-[28px] font-semibold leading-none tracking-[-0.02em]">{rec.big}</span>
            <span className="mt-1.5 text-[14px] leading-snug text-muted-foreground">{rec.small}</span>
            <span className="mt-3 inline-flex items-center gap-1 text-[14px] font-semibold text-accent-soft-foreground">
              {open ? "Hide" : heads.length === 1 ? "See which" : "See which ones"} <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
            </span>
            <span className="mt-auto pt-3">
              <SourceBadge source="record" />
            </span>
          </button>
        )}
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
            <div className="mt-2.5 rounded-2xl border border-border bg-card p-4">
              <Findings heads={heads} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
