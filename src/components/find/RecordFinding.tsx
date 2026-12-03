// What this home's own permit record means for the job, before they're asked
// for anything: we read every permit on file and say the one or two things a
// contractor should know before quoting. The fact is the city's; why it
// matters is our read, and each is labelled. Same card on /find and the house
// page. Logic in crewFit.ts (headsUps).
import { Check, ScrollText } from "lucide-react";
import { motion } from "framer-motion";
import { SourceBadge } from "@/components/quote/QuoteBits";
import type { HeadsUp } from "@/lib/crewFit";
import { recordLead } from "@/lib/crewFit";

type Props = {
  heads: HeadsUp[];
  /** How many permits are on file for this home, and the earliest year. */
  permits: number;
  since: number | null;
  /** "5343 Lenora Ave", or null when we only know the street. */
  address: string | null;
  /** "whole-home remodel", or "" for something else. */
  project: string;
  className?: string;
};

export default function RecordFinding({ heads, permits, since, address, project, className = "" }: Props) {
  if (!heads.length) return null;
  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      aria-label="From your home's permit record"
      className={`rounded-2xl border border-accent/30 bg-accent-soft/50 p-4 md:p-5 ${className}`}
    >
      <p className="flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.1em] text-accent-soft-foreground">
        <ScrollText className="h-3.5 w-3.5" /> From your home's permit record
      </p>
      <p className="mt-1.5 text-[15px] leading-relaxed text-foreground/80">{recordLead({ permits, since, address, project, count: heads.length })}</p>
      <ul className="mt-3 space-y-3">
        {heads.map((h) => (
          <li key={h.id} className="rounded-xl bg-background/70 p-3.5">
            <p className="text-[16px] font-medium leading-snug">
              {h.fact} <SourceBadge source="record" className="ml-1" />
            </p>
            <p className="mt-1 text-[14.5px] leading-relaxed text-foreground/80">
              {h.why} <SourceBadge source="ours" className="ml-1" />
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-3 flex items-start gap-1.5 text-[13.5px] leading-snug text-foreground/75">
        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage" strokeWidth={2.5} />
        We'll put {heads.length === 1 ? "this" : "these"} in your request, so each contractor can look and price {heads.length === 1 ? "it" : "them"} in.
      </p>
    </motion.section>
  );
}
