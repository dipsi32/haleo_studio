// The homepage's sections under the promise (src/pages/Index.tsx). Words live in
// src/lib/homeCopy.ts, checked by homeCopy.test.ts. Flat hairline cards, one typeface, colour only on facts
// (docs/design-values.md).
import { AlertTriangle, ArrowRight, Check, ChevronDown } from "lucide-react";
import { SourceBadge } from "@/components/quote/QuoteBits";
import { EXAMPLE, FAQ, PAIN, PRICE, STEPS, TRUST } from "@/lib/homeCopy";
import { CONCIERGE } from "../../../supabase/functions/_shared/concierge";

const h2 = "text-balance font-display text-[22px] font-semibold leading-tight tracking-[-0.015em]";
const eyebrow = "text-[12px] font-semibold uppercase tracking-[0.12em] text-muted-foreground";

/** What they'd get, before they read a word more: a shortlist and the one thing a bid left out. */
export function ShortlistExample() {
  return (
    <figure className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <span className={eyebrow}>Your shortlist</span>
        <span className="text-[12px] text-muted-foreground">{EXAMPLE.label}</span>
      </div>
      <p className="mt-3 text-[18px] font-semibold leading-tight">{EXAMPLE.title}</p>
      <p className="mt-1 text-[14px] text-muted-foreground">{EXAMPLE.why}</p>
      <ol className="mt-4 divide-y divide-border border-y border-border">
        {EXAMPLE.rows.map((r, i) => (
          <li key={r.name} className="flex items-start gap-3 py-3">
            <span className="mt-px w-5 shrink-0 text-[14px] font-semibold tabular-nums text-muted-foreground">{i + 1}</span>
            <div className="min-w-0">
              <p className="text-[15px] font-semibold leading-snug">{r.name}</p>
              <p className="text-[14px] leading-snug text-muted-foreground">{r.fact}</p>
              {"sign" in r && r.sign && (
                <p className="mt-1.5 flex flex-wrap items-center gap-2 text-[13px]">
                  <Check className="h-3.5 w-3.5 text-sage" strokeWidth={2.5} aria-hidden />
                  {r.sign}
                  <SourceBadge source="record" />
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-4 flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
        <div className="min-w-0 text-[14px] leading-snug">
          <p className="flex flex-wrap items-center gap-2 font-semibold">
            {EXAMPLE.askTitle} <SourceBadge source="ours" />
          </p>
          <p className="mt-1 text-muted-foreground">{EXAMPLE.ask}</p>
        </div>
      </div>
    </figure>
  );
}

export function Pain() {
  return (
    <section aria-labelledby="pain" className="border-t border-border pt-8 lg:pt-10">
      <h2 id="pain" className={h2}>
        {PAIN.title} <span className="text-muted-foreground">{PAIN.turn}</span>
      </h2>
    </section>
  );
}

export function HowItGoes() {
  return (
    <section aria-labelledby="how" className="mt-8">
      <h2 id="how" className="sr-only">
        How it goes
      </h2>
      <ol className="grid gap-5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-4">
        {STEPS.map((s, i) => (
          <li key={s.tag} className="border-t border-border pt-4 sm:rounded-2xl sm:border sm:bg-card sm:p-5">
            <p className={eyebrow}>
              {i + 1} · {s.tag}
            </p>
            <p className="mt-2 text-[16px] font-semibold leading-snug">{s.title}</p>
            <p className="mt-1.5 text-[15px] leading-[1.45] text-muted-foreground">{s.line}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Price({ onStart }: { onStart: () => void }) {
  return (
    <section aria-labelledby="price" className="grid gap-6 rounded-2xl border border-border bg-card p-6 sm:p-8 lg:grid-cols-2 lg:gap-12">
      <div>
        <p className={eyebrow}>{PRICE.eyebrow}</p>
        <h2 id="price" className="mt-2 font-display font-semibold tracking-[-0.02em]">
          <span className="text-[40px] leading-none">{PRICE.amount}</span>{" "}
          <span className="text-[16px] font-normal text-muted-foreground">{PRICE.per}</span>
        </h2>
        <p className="mt-3 text-[16px] leading-[1.45] text-muted-foreground">{PRICE.line}</p>
        <button
          type="button"
          onClick={onStart}
          className="mt-5 hidden min-h-[52px] items-center gap-2 rounded-2xl bg-foreground px-6 text-[16px] font-semibold text-background transition-smooth hover:bg-foreground/90 lg:inline-flex"
        >
          {PRICE.button} <ArrowRight className="h-4 w-4" />
        </button>
      </div>
      <div>
        <ul className="space-y-3">
          {PRICE.includes.map((line) => (
            <li key={line} className="flex items-start gap-3 text-[15px] leading-snug">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-sage" strokeWidth={2.5} aria-hidden />
              {line}
            </li>
          ))}
        </ul>
        {CONCIERGE.guarantee && <p className="mt-4 border-t border-border pt-4 text-[14px] leading-snug text-muted-foreground">{CONCIERGE.guarantee}</p>}
        <button
          type="button"
          onClick={onStart}
          className="mt-5 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-foreground px-6 text-[16px] font-semibold text-background transition-smooth hover:bg-foreground/90 lg:hidden"
        >
          {PRICE.button} <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}

/** The doubts, answered. Closed by default: one line each until they tap. */
export function Doubts({ onOpen }: { onOpen: (q: string) => void }) {
  return (
    <section aria-labelledby="doubts">
      <h2 id="doubts" className={h2}>
        Fair questions
      </h2>
      <div className="mt-3 divide-y divide-border border-y border-border">
        {FAQ.map((f) => (
          <details key={f.q} className="group" onToggle={(e) => (e.currentTarget as HTMLDetailsElement).open && onOpen(f.q)}>
            <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-4 py-3 text-[16px] font-semibold [&::-webkit-details-marker]:hidden">
              {f.q}
              <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-out group-open:rotate-180" aria-hidden />
            </summary>
            <p className="max-w-[40rem] pb-4 text-[15px] leading-[1.45] text-muted-foreground">{f.a}</p>
          </details>
        ))}
      </div>
      <p className="mt-4 text-[14px] leading-snug text-muted-foreground">{TRUST}</p>
    </section>
  );
}
