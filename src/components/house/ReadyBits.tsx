// Small shared pieces for the "is the house ready" cards (QuakeCard, CoverCard):
// a fact with where it came from, and a program's line with the date we read it.
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FactSource, ReadyFact } from "@/lib/homeReady";
import { READ_ON } from "@/lib/homeReady";

const STYLE: Record<FactSource["kind"], string> = {
  record: "border-sage/30 bg-sage/10 text-sage",
  map: "border-border bg-secondary text-foreground/70",
  program: "border-border bg-secondary text-foreground/70",
  ours: "border-amber-400/40 bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300",
  unchecked: "border-dashed border-border bg-transparent text-muted-foreground",
};

export const Badge = ({ source, className }: { source: FactSource; className?: string }) => (
  <span className={cn("inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[12px] font-semibold", STYLE[source.kind], className)}>
    {source.label}
  </span>
);

export const Facts = ({ facts }: { facts: ReadyFact[] }) => (
  <dl className="divide-y divide-border rounded-2xl border border-border bg-background/60 px-4">
    {facts.map((f) => (
      <div key={f.label} className="flex items-start justify-between gap-3 py-3">
        <dt className="text-[14px] text-muted-foreground">{f.label}</dt>
        <dd className="flex flex-col items-end gap-1 text-right">
          <span className="text-[15px] font-semibold leading-snug">{f.value}</span>
          <Badge source={f.source} />
        </dd>
      </div>
    ))}
  </dl>
);

/** A program's own page, and when we read it: "Brace + Bolt · read December 2026". */
export const ReadAt = ({ name, href, onOpen }: { name: string; href: string; onOpen?: () => void }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" onClick={onOpen} className="mt-1.5 inline-flex items-center gap-1 text-[12px] font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
    {name} · read {READ_ON} <ArrowUpRight className="h-3 w-3" />
  </a>
);
