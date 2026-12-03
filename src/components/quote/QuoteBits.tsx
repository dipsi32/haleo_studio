// Small shared pieces for the quote review (/proposal): the same eyebrow,
// display headline, source badges, rows and sticky action as the rest of Haleo.
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { QUOTE_SOURCE_LABEL, type QuoteSource } from "@/lib/quoteReview";

export const Eyebrow = ({ children }: { children: ReactNode }) => (
  <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{children}</p>
);

export const Headline = ({ lead, turn }: { lead: string; turn: string }) => (
  <h1 className="mt-3 font-display text-[26px] font-semibold leading-[1.15] tracking-tight md:text-[26px]">
    {lead} <span className="italic">{turn}</span>
  </h1>
);

const SOURCE_STYLE: Record<QuoteSource, string> = {
  record: "border-sage/30 bg-sage/10 text-sage",
  theirs: "border-border bg-secondary text-foreground/70",
  ours: "border-amber-400/40 bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300",
  law: "border-border bg-secondary text-foreground/70",
};

export const SourceBadge = ({ source, className }: { source: QuoteSource; className?: string }) => (
  <span
    className={cn(
      "inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-2 py-0.5 align-middle text-[12px] font-semibold",
      SOURCE_STYLE[source],
      className,
    )}
  >
    {QUOTE_SOURCE_LABEL[source]}
  </span>
);

export type Tone = "good" | "watch" | "stop" | "neutral";
const DOT: Record<Tone, string> = {
  good: "bg-sage",
  watch: "bg-amber-500",
  stop: "bg-[hsl(var(--danger))]",
  neutral: "bg-muted-foreground/40",
};
export const Dot = ({ tone }: { tone: Tone }) => <span className={cn("mt-[7px] h-2 w-2 shrink-0 rounded-full", DOT[tone])} aria-hidden />;

/** A list of rows; each opens one detail. */
export const RowList = ({ title, children }: { title?: string; children: ReactNode }) => (
  <section>
    {title && <p className="mb-2 px-1 text-[14px] font-semibold text-muted-foreground">{title}</p>}
    <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-soft">{children}</div>
  </section>
);

export const Row = ({
  title,
  sub,
  tone,
  badge,
  onClick,
}: {
  title: string;
  sub?: string;
  tone?: Tone;
  badge?: QuoteSource;
  onClick: () => void;
}) => (
  <button type="button" onClick={onClick} className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/40">
    {tone && <Dot tone={tone} />}
    <span className="min-w-0 flex-1">
      <span className="block text-[15px] font-semibold text-foreground">{title}</span>
      {sub && <span className="mt-0.5 block text-[14px] leading-snug text-muted-foreground">{sub}</span>}
    </span>
    {badge && <SourceBadge source={badge} className="mt-0.5" />}
    <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
  </button>
);

/** The one action that matters, always in reach. */
export const StickyAction = ({ hint, children }: { hint?: string; children: ReactNode }) => (
  <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 backdrop-blur">
    <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
      {hint && <p className="hidden flex-1 text-sm text-muted-foreground sm:block">{hint}</p>}
      <div className="flex-1 sm:flex-none">{children}</div>
    </div>
  </div>
);

export const Card = ({ className, children }: { className?: string; children: ReactNode }) => (
  <div className={cn("rounded-2xl border border-border bg-card p-5 shadow-soft", className)}>{children}</div>
);

export const Field = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="flex items-start justify-between gap-4 border-b border-border/60 py-2.5 text-sm last:border-0">
    <span className="shrink-0 text-muted-foreground">{label}</span>
    <span className="min-w-0 break-words text-right font-semibold text-foreground">{value}</span>
  </div>
);
