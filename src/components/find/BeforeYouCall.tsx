// /find, last on the crews step: what we noticed reading the records, left
// with them like a friend would before they pick up the phone. How long a
// permit like theirs takes here (our read, from the city's dates) and what
// their own home's record means for this job (opened if they want it).
// Hidden until there's at least one thing to say.
import { useState } from "react";
import PermitTimeline from "@/components/find/PermitTimeline";
import RecordFinding from "@/components/find/RecordFinding";
import type { HeadsUp } from "@/lib/crewFit";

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

export default function BeforeYouCall({ timeline, heads, permits, since, address, project, className = "" }: Props) {
  const [timed, setTimed] = useState(false);
  const any = timed || heads.length > 0;
  return (
    <section aria-labelledby="before-you-call" className={`${any ? "" : "hidden"} ${className}`}>
      <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-accent-soft-foreground">Between us</p>
      <h2 id="before-you-call" className="mt-1.5 font-display text-[22px] font-semibold leading-[1.2] tracking-[-0.01em]">
        Before you call anyone, <span className="text-muted-foreground">here's what we'd tell a friend.</span>
      </h2>
      <div className="mt-4 divide-y divide-border rounded-3xl border border-border bg-card px-5 md:px-6">
        {timeline && <PermitTimeline {...timeline} variant="item" onReady={setTimed} className={timed ? "py-5" : ""} />}
        {heads.length > 0 && <RecordFinding heads={heads} permits={permits} since={since} address={address} project={project} optIn plain className="py-5" />}
      </div>
    </section>
  );
}
