// /find, last on the crews step: what we noticed reading the records, left
// with them because it'll help on the call ("Since you're here"). How long a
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
  // Say plainly what's below, so they know if it's worth their minute.
  const what =
    timed && heads.length
      ? "how long the permit takes here, and what your home's record means for this job."
      : timed
        ? "how long a permit like yours takes here."
        : "what your home's record means for this job.";
  return (
    <section aria-labelledby="before-you-call" className={`${any ? "" : "hidden"} ${className}`}>
      <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-accent-soft-foreground">Since you're here</p>
      <h2 id="before-you-call" className="mt-1.5 font-display text-[22px] font-semibold leading-[1.2] tracking-[-0.01em]">
        This might help when you call: <span className="text-muted-foreground">{what}</span>
      </h2>
      <div className="mt-4 divide-y divide-border rounded-3xl border border-border bg-card px-5 md:px-6">
        {timeline && <PermitTimeline {...timeline} variant="item" onReady={setTimed} className={timed ? "py-5" : ""} />}
        {heads.length > 0 && <RecordFinding heads={heads} permits={permits} since={since} address={address} project={project} optIn plain className="py-5" />}
      </div>
    </section>
  );
}
