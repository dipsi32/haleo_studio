// The four-part verdict: price, scope, payments, contract, then the one finding
// that matters most. Used on the quote check result (/roast) and, with a made-up
// quote, on the homepage, so the example is exactly what people get
// (docs/quote-verdict.md). Decided in supabase/functions/_shared/quoteVerdict.ts.
import type { ReactNode } from "react";
import type { QuoteVerdict, Tone } from "../../../supabase/functions/_shared/quoteVerdict";

const TONE: Record<Tone, string> = {
  good: "bg-sage-soft text-foreground",
  watch: "bg-accent/[0.12] text-foreground",
  risk: "bg-destructive/[0.09] text-foreground",
  unknown: "bg-muted text-muted-foreground",
};

export default function VerdictCard({
  verdict,
  eyebrow,
  label,
  children,
}: {
  verdict: QuoteVerdict;
  eyebrow: string;
  /** Top right: "Made-up example", or nothing. */
  label?: string;
  children?: ReactNode;
}) {
  const v = verdict;
  return (
    <figure className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{eyebrow}</span>
        {label && <span className="shrink-0 text-[12px] text-muted-foreground">{label}</span>}
      </div>
      <p className="mt-3 text-balance font-display text-[22px] font-semibold leading-tight tracking-[-0.015em] sm:text-[24px]">{v.headline}</p>

      <dl className="mt-4 grid grid-cols-2 gap-2">
        {v.axes.map((a) => (
          <div key={a.key} className={`rounded-xl px-3.5 py-3 ${TONE[a.tone]}`}>
            <dt className="text-[12px] text-muted-foreground">{a.label}</dt>
            <dd className="mt-0.5 text-[15px] font-semibold leading-snug">{a.value}</dd>
          </div>
        ))}
      </dl>

      {v.biggest && (
        <div className="mt-3 rounded-xl bg-foreground px-4 py-3.5 text-background">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">Biggest finding</p>
          <p className="mt-1.5 text-[15px] font-semibold leading-snug">{v.biggest.title}</p>
          <p className="mt-1 text-[14px] leading-snug text-background/75">{v.biggest.detail}</p>
        </div>
      )}

      {v.upfrontPct !== null && v.upfrontPct > 0 && (
        <div className="mt-3" aria-label={`${Math.round(v.upfrontPct)}% paid before work starts`}>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-destructive/70" style={{ width: `${Math.min(100, v.upfrontPct)}%` }} />
          </div>
          <p className="mt-1.5 text-[12px] text-muted-foreground">Paid before work starts, out of the whole price</p>
        </div>
      )}
      {children}
    </figure>
  );
}
