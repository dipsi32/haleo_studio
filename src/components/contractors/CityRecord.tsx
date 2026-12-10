// A contractor's city record, in a few plain lines, with the question worth
// asking and a way to post it back to the thread it came from.
// Logic and limits: src/lib/contractorRecord.ts, docs/contractor-city-record.md.
import { useMemo } from "react";
import { AlertTriangle, Share2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { track } from "@/lib/analytics";
import { SourceBadge } from "@/components/quote/QuoteBits";
import { RECORD_LIMIT, contractorRecord, itemLine, recordLines, recordQuestion, shareText, type RecordPermit } from "@/lib/contractorRecord";

type Props = {
  name: string;
  permits: RecordPermit[];
  /** Their profile, the link a share carries. No id, no share. */
  contractorId?: string | null;
  likeYours?: { count: number; word: string } | null;
  surface: "shortlist" | "profile";
};

export default function CityRecord({ name, permits, contractorId, likeYours, surface }: Props) {
  const r = useMemo(() => contractorRecord(permits), [permits]);
  const lines = recordLines(r, likeYours);
  if (!lines.length) return null;
  const question = recordQuestion(r);
  const items = [...r.expired, ...r.longOpen].slice(0, 3);

  const share = async () => {
    const url = `${window.location.origin}/contractors/${contractorId}?ref=record`;
    const text = shareText(name, r, url);
    try {
      if (navigator.share) {
        await navigator.share({ title: `${name}: San José permit record`, text });
        track("contractor_record_shared", { surface, via: "share_sheet", expired: r.expired.length, underway: r.underway });
        return;
      }
      await navigator.clipboard.writeText(text);
      track("contractor_record_shared", { surface, via: "copy", expired: r.expired.length, underway: r.underway });
      toast({ title: "Copied", description: "Paste it into the thread you got the name from." });
    } catch {
      // They closed the share sheet; nothing to say.
    }
  };

  return (
    <section aria-label={`${name}'s city record`} className="rounded-2xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[14px] font-semibold">Their city record</p>
        <SourceBadge source="record" />
      </div>
      <ul className="mt-2 space-y-1.5 text-[14px] leading-snug">
        {lines.map((l) => (
          <li key={l} className="flex gap-2">
            <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-foreground/40" aria-hidden />
            {l}
          </li>
        ))}
      </ul>
      {items.length > 0 && (
        <ul className="mt-1.5 space-y-1 pl-3.5 text-[14px] leading-snug text-muted-foreground">
          {items.map((i, n) => (
            <li key={`${itemLine(i)}-${n}`}>{itemLine(i)}</li>
          ))}
        </ul>
      )}
      {question && (
        <div className="mt-3 flex items-start gap-2 text-[14px] leading-snug">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
          <p>
            {question} <SourceBadge source="ours" className="ml-1" />
          </p>
        </div>
      )}
      <p className="mt-3 text-[12px] leading-snug text-muted-foreground">{RECORD_LIMIT}</p>
      {contractorId && (
        <button
          type="button"
          onClick={() => void share()}
          className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border bg-background px-4 text-[14px] font-semibold transition-smooth hover:border-foreground/40"
        >
          <Share2 className="h-4 w-4" /> Share this record
        </button>
      )}
    </section>
  );
}
