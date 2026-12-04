// One line on /find: how long permits like theirs took to be approved in their
// ZIP, from the city's own dates. Our read, with the sample size; it simply
// doesn't appear until the numbers are in, or when there are fewer than 20.
// Data: the permit-timeline edge function. Words: src/lib/permitTimeline.ts.
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/analytics";
import { timelineLine, type TimelineLine } from "@/lib/permitTimeline";
import { SourceBadge } from "@/components/quote/QuoteBits";

type Props = { zip: string; job: string; permits: string; className?: string };

export default function PermitTimeline({ zip, job, permits, className }: Props) {
  const [line, setLine] = useState<TimelineLine | null>(null);
  useEffect(() => {
    let alive = true;
    supabase.functions
      .invoke("permit-timeline", { body: { zip, job } })
      .then(({ data }) => {
        if (!alive || !data?.ok || !Array.isArray(data.days)) return;
        const l = timelineLine({ days: data.days, zip, permits, since: data.since });
        setLine(l);
        if (l) track("find_timeline_shown", { job, zip, n: l.n });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [zip, job, permits]);
  if (!line) return null;
  return (
    <p className={className ?? "mt-5 border-t border-border pt-4 text-[15px] leading-[1.45]"}>
      {line.text} <SourceBadge source="ours" className="ml-0.5" />
      <span className="mt-1 block text-[14px] text-muted-foreground">{line.detail}</span>
    </p>
  );
}
