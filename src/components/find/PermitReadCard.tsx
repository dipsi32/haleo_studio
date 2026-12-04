// On /find's sharper-quotes step: will this work need a city permit? Our read,
// from what they've told us (src/lib/permitRead.ts), updating as they pick what
// to fix. When it's likely and we have the numbers, how long permits like it
// took nearby (PermitTimeline).
import { useEffect, useMemo } from "react";
import { FileCheck2, FileQuestion, FileX2 } from "lucide-react";
import { track } from "@/lib/analytics";
import { permitRead } from "@/lib/permitRead";
import type { PartKey } from "@/lib/projectScope";
import { SourceBadge } from "@/components/quote/QuoteBits";
import PermitTimeline from "@/components/find/PermitTimeline";

type Props = { parts: PartKey[]; fixes: string[]; note: string; timeline?: { zip: string; job: string; permits: string } | null };

const ICON = { likely: FileCheck2, maybe: FileQuestion, unlikely: FileX2 };

export default function PermitReadCard({ parts, fixes, note, timeline }: Props) {
  const r = useMemo(() => permitRead({ parts, fixes, note }), [parts, fixes, note]);
  const level = r?.level;
  useEffect(() => {
    if (level) track("find_permit_read_shown", { level, part: parts[0] });
  }, [level, parts]);
  if (!r) return null;
  const Icon = ICON[r.level];
  return (
    <section aria-label="Will this need a permit?" aria-live="polite" className="rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex gap-3">
        <span aria-hidden className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${r.level === "likely" ? "bg-accent-soft text-accent-soft-foreground" : "bg-secondary text-muted-foreground"}`}>
          <Icon className="h-5 w-5" strokeWidth={1.8} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[16px] font-semibold leading-tight">
            {r.headline} <SourceBadge source="ours" className="ml-0.5 align-middle" />
          </p>
          <p className="mt-1 text-[14px] leading-snug text-foreground/80">{r.why}</p>
          <p className="mt-2 text-[14px] leading-snug text-muted-foreground">{r.ask}</p>
        </div>
      </div>
      {r.level === "likely" && timeline && <PermitTimeline {...timeline} className="mt-4 border-t border-border pt-3 text-[14px]" />}
    </section>
  );
}
