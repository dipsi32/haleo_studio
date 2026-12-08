// How long permits like theirs took to be approved in their ZIP, from the
// city's own dates. Our read, with the sample size; it simply doesn't appear
// until the numbers are in, or when there are fewer than 20. On /find's crews
// step it's a card ("card"): a fact most people only learn once they're
// waiting, said like a friend would, with what to ask. Elsewhere, one line.
// Data: the permit-timeline edge function. Words: src/lib/permitTimeline.ts.
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/analytics";
import { timelineLine, type TimelineLine } from "@/lib/permitTimeline";
import { Clock } from "lucide-react";
import { SourceBadge } from "@/components/quote/QuoteBits";

type Props = {
  zip: string;
  job: string;
  permits: string;
  /** "item": one entry in /find's "Before you call anyone" (BeforeYouCall). */
  variant?: "line" | "card" | "item";
  className?: string;
  /** Told once the numbers are in (or aren't), so a section around it can show or stay hidden. */
  onReady?: (shown: boolean) => void;
};

export default function PermitTimeline({ zip, job, permits, variant = "line", className, onReady }: Props) {
  const [line, setLine] = useState<TimelineLine | null>(null);
  useEffect(() => {
    let alive = true;
    supabase.functions
      .invoke("permit-timeline", { body: { zip, job } })
      .then(({ data }) => {
        if (!alive) return;
        const l = data?.ok && Array.isArray(data.days) ? timelineLine({ days: data.days, zip, permits, since: data.since }) : null;
        setLine(l);
        onReady?.(!!l);
        if (l) track("find_timeline_shown", { job, zip, n: l.n });
      })
      .catch(() => alive && onReady?.(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zip, job, permits]);
  if (!line) return null;
  if (variant === "item")
    return (
      <div className={`flex gap-3 ${className ?? ""}`}>
        <Clock className="mt-1 h-4 w-4 shrink-0 text-accent" />
        <div className="min-w-0">
          <p className="text-[16px] font-semibold leading-snug">{line.text}</p>
          <p className="mt-1.5 text-[15px] leading-relaxed text-foreground/80">{line.so}</p>
          <p className="mt-2 text-[13px] leading-snug text-muted-foreground">
            <SourceBadge source="ours" className="mr-1.5" />
            {line.detail}
          </p>
        </div>
      </div>
    );
  if (variant === "card")
    return (
      <section aria-label="How long permits take here" className={`rounded-2xl border border-border bg-card p-5 shadow-soft md:p-6 ${className ?? ""}`}>
        <p className="flex flex-wrap items-center gap-2">
          <SourceBadge source="ours" />
          <span className="text-[12px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Before you call any of them</span>
        </p>
        <p className="mt-3 font-display text-[20px] font-semibold leading-[1.25] tracking-[-0.01em]">{line.text}</p>
        <p className="mt-2 text-[16px] leading-relaxed text-foreground/85">{line.so}</p>
        <p className="mt-3 text-[13px] leading-snug text-muted-foreground">{line.detail}</p>
      </section>
    );
  return (
    <p className={className ?? "mt-5 border-t border-border pt-4 text-[15px] leading-[1.45]"}>
      <SourceBadge source="ours" className="mr-1.5" />
      {line.text}
      <span className="mt-1 block text-[14px] text-muted-foreground">{line.detail}</span>
    </p>
  );
}
