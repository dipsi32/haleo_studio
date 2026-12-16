// The homepage's sections under the promise (src/pages/Index.tsx). Words live in
// src/lib/homeCopy.ts, checked by homeCopy.test.ts. White canvas, hairlines, one
// typeface, two weights; colour only where it carries meaning (docs/design-values.md).
// Every made-up example sits on the same grey panel, so it reads as "what you get",
// not as more page. How it works pairs each step with its own picture of one made-up job.
import type { ReactNode } from "react";
import { ArrowRight, Check, ChevronDown, Copy, Image as ImageIcon } from "lucide-react";
import { quoteVerdict } from "../../../supabase/functions/_shared/quoteVerdict";
import { BID_EXAMPLE, EXAMPLE, FAQ, HOW, PRICE, SCOPE_EXAMPLE, STEPS, WHY } from "@/lib/homeCopy";
import { CONCIERGE } from "../../../supabase/functions/_shared/concierge";

const h2 = "text-balance font-display text-[30px] font-medium leading-[1.1] tracking-[-0.015em] sm:text-[36px]";
const turn = "mt-2 max-w-[34rem] text-[16px] leading-[1.45] text-muted-foreground sm:text-[17px]";
const micro = "text-[12px] font-semibold uppercase tracking-[0.12em] text-muted-foreground";

/** A made-up example: a white card that sits a little above the paper. */
function Specimen({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

/** The small card each step's picture sits in: what it is on the left, "Made-up example" on the right. */
function Mini({ title, label, children }: { title: string; label: string; children: ReactNode }) {
  return (
    <Specimen>
      <figure className="rounded-2xl border border-border bg-card p-4 shadow-[0_2px_12px_hsl(30_30%_20%/0.06)] sm:p-5" aria-label={`${label}: ${title}`}>
        <div className="flex items-baseline justify-between gap-3">
          <span className={micro}>{title}</span>
          {/* On a phone the section's note already says it's made up; keep the title on one line. */}
          <span className="shrink-0 text-[12px] text-muted-foreground">
            <span className="sm:hidden">Example</span>
            <span className="hidden sm:inline">{label}</span>
          </span>
        </div>
        {children}
      </figure>
    </Specimen>
  );
}

const TONE_DOT: Record<string, string> = { good: "bg-sage", watch: "bg-accent", risk: "bg-destructive", unknown: "bg-muted-foreground/40" };

/** Each step's picture, in order: the scope, the shortlist, the bid taken apart, the message to send. One made-up job throughout. */
function StepPicture({ step }: { step: number }) {
  const v = quoteVerdict(BID_EXAMPLE.price, BID_EXAMPLE.terms);
  if (step === 0)
    return (
      <Mini title={SCOPE_EXAMPLE.title} label={SCOPE_EXAMPLE.label}>
        <div className="mt-3 flex items-center gap-2" aria-hidden>
          {[0, 1, 2].map((i) => (
            <span key={i} className="grid h-12 w-12 place-items-center rounded-xl bg-muted">
              <ImageIcon className="h-4 w-4 text-muted-foreground" />
            </span>
          ))}
          <span className="ml-1 text-[13px] text-muted-foreground">{SCOPE_EXAMPLE.from}</span>
        </div>
        <ul className="mt-3 space-y-1.5 border-t border-border pt-3">
          {SCOPE_EXAMPLE.lines.map((l) => (
            <li key={l} className="flex items-start gap-2 text-[14px] leading-snug">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2.5} aria-hidden /> {l}
            </li>
          ))}
        </ul>
      </Mini>
    );
  if (step === 1)
    return (
      <Mini title={EXAMPLE.title} label={EXAMPLE.label}>
        <ol className="mt-2 divide-y divide-border">
          {EXAMPLE.rows.map((r) => (
            <li key={r.name} className="py-2.5 last:pb-0">
              <p className="text-[15px] font-semibold leading-snug">{r.name}</p>
              <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">{r.fact}</p>
            </li>
          ))}
        </ol>
      </Mini>
    );
  if (step === 2)
    return (
      <Mini title={BID_EXAMPLE.title} label={BID_EXAMPLE.label}>
        <p className="mt-2 text-[17px] font-semibold leading-snug">{v.headline}</p>
        <ul className="mt-2 divide-y divide-border">
          {v.axes.map((a) => (
            <li key={a.key} className="flex items-center gap-2.5 py-1.5 text-[14px] leading-snug">
              <span className={`h-2 w-2 shrink-0 rounded-full ${TONE_DOT[a.tone]}`} aria-hidden />
              <span className="text-muted-foreground">{a.label}</span>
              <span className="ml-auto text-right font-semibold">{a.value}</span>
            </li>
          ))}
        </ul>
        {v.biggest && <p className="mt-3 rounded-xl bg-foreground px-3.5 py-3 text-[14px] font-semibold leading-snug text-background">{v.biggest.title}</p>}
      </Mini>
    );
  return (
    <Mini title={`To ${BID_EXAMPLE.eyebrow.split(" · ")[0]}`} label={BID_EXAMPLE.label}>
      <p className="mt-3 rounded-2xl rounded-bl-md bg-muted px-4 py-3 text-[15px] leading-snug">{v.biggest?.ask}</p>
      <p className="mt-2.5 flex items-center gap-1.5 text-[13px] font-semibold">
        <Copy className="h-3.5 w-3.5" aria-hidden /> Copy, then send it yourself
      </p>
    </Mini>
  );
}

/** Four steps, each beside its own picture, so the words and the example read as one thing. */
export function HowItWorks() {
  return (
    <section aria-labelledby="how">
      <h2 id="how" className={h2}>
        {HOW.title}
      </h2>
      <p className={turn}>{HOW.turn}</p>
      <p className="mt-1 text-[14px] text-muted-foreground">{HOW.note}</p>
      {/* On a phone, one thread runs through the four steps so they read as one journey.
          From md up they sit as a 2×2 storyboard: words over picture, no dead space. */}
      <ol className="mt-10 grid md:grid-cols-2 md:gap-x-10 md:gap-y-14 lg:gap-x-16">
        {STEPS.map((s, i) => (
          <li
            key={s.title}
            className="relative pb-12 last:pb-0 md:pb-0 [&:not(:last-child)]:before:absolute [&:not(:last-child)]:before:bottom-0 [&:not(:last-child)]:before:left-[15px] [&:not(:last-child)]:before:top-9 [&:not(:last-child)]:before:w-px [&:not(:last-child)]:before:bg-accent/50 [&:not(:last-child)]:before:content-[''] md:before:hidden"
          >
            <div className="flex gap-4">
              <span className="relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-accent bg-background text-[14px] font-semibold tabular-nums">{i + 1}</span>
              <div>
                <p className="pt-0.5 font-display text-[22px] font-medium leading-snug">{s.title}</p>
                <p className="mt-1.5 max-w-[28rem] text-[15px] leading-[1.45] text-muted-foreground">{s.line}</p>
              </div>
            </div>
            <div className="mt-5 w-full max-w-[28rem] pl-12">
              <StepPicture step={i} />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * Why Haleo, shown rather than claimed: the same made-up bid, read by ChatGPT or Claude
 * and by Haleo. The left is quiet; the right holds what only the public records say,
 * each with where it came from.
 */
export function WhyHaleo() {
  const [lead, rest] = WHY.friend.split(/:\s(.+)/);
  const { llm, haleo } = WHY;
  return (
    <section aria-labelledby="why">
      <h2 id="why" className={h2}>
        {WHY.title}
      </h2>
      <p className={turn}>{WHY.turn}</p>
      <div className="mt-8 grid gap-3 md:grid-cols-[2fr_3fr] md:items-start md:gap-4">
        <div className="rounded-3xl border border-border p-6 sm:p-7">
          <span className={micro}>{llm.who}</span>
          <p className="mt-4 text-[19px] font-semibold leading-snug">{llm.line}</p>
          <p className="mt-2 text-[15px] leading-[1.45] text-muted-foreground">{llm.more}</p>
        </div>
        <div className="rounded-3xl bg-accent/[0.08] p-6 sm:p-7">
          <span className={`${micro} text-foreground`}>{haleo.who}</span>
          <p className="mt-4 text-[19px] font-semibold leading-snug">{haleo.line}</p>
          <ul className="mt-4 divide-y divide-border border-y border-border">
            {haleo.finds.map((f) => (
              <li key={f.fact} className="py-3.5">
                <p className="text-[15px] leading-snug">{f.fact}</p>
                <p className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
                  <span className="rounded-full bg-card px-2 py-0.5 font-semibold text-foreground">Public record</span>
                  {f.source}
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[15px] font-semibold leading-snug">{haleo.after}</p>
        </div>
      </div>
      <p className="mt-10 max-w-[40rem] text-[18px] leading-[1.4] sm:text-[20px]">
        <span className="text-muted-foreground">{lead}: </span>
        {rest}
      </p>
      <p className="mt-3 text-[14px] leading-snug text-muted-foreground">{WHY.note}</p>
    </section>
  );
}

/** The doubts, answered. The heading on the left; one line each until they tap. */
export function Doubts({ onOpen }: { onOpen: (q: string) => void }) {
  return (
    <section aria-labelledby="doubts" className="grid gap-6 lg:grid-cols-[1fr_2fr] lg:gap-20">
      <h2 id="doubts" className={h2}>
        Fair questions
      </h2>
      <div className="divide-y divide-border border-y border-border">
        {FAQ.map((f) => (
          <details key={f.q} className="group" onToggle={(e) => (e.currentTarget as HTMLDetailsElement).open && onOpen(f.q)}>
            <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 py-4 text-[16px] font-semibold leading-snug [&::-webkit-details-marker]:hidden">
              {f.q}
              <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-out group-open:rotate-180" aria-hidden />
            </summary>
            <p className="max-w-[40rem] pb-5 text-[15px] leading-[1.45] text-muted-foreground">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

/** The price: the one card you act on, so it's the one that floats. Number and button left, what's in it right. */
export function Price({ onStart }: { onStart: () => void }) {
  return (
    <section aria-labelledby="price" className="grid gap-8 rounded-3xl border border-border bg-card p-6 shadow-lift sm:p-10 md:grid-cols-2 md:gap-12">
      <div>
        {/* The $49 may go past the 26px cap (docs/design-values.md). */}
        <h2 id="price" className="font-display text-[56px] font-semibold leading-none tracking-[-0.03em] tabular-nums sm:text-[64px]">
          {PRICE.amount}
        </h2>
        <p className="mt-3 max-w-[22rem] text-[16px] leading-snug text-muted-foreground sm:text-[17px]">{PRICE.line}</p>
        <button
          type="button"
          onClick={onStart}
          className="mt-7 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-foreground px-6 text-[16px] font-semibold text-background transition-smooth hover:bg-foreground/90 sm:w-auto"
        >
          {PRICE.button} <ArrowRight className="h-4 w-4" />
        </button>
        {CONCIERGE.guarantee && <p className="mt-4 max-w-[22rem] text-[14px] leading-snug text-muted-foreground">{CONCIERGE.guarantee}</p>}
      </div>
      <ul className="space-y-3 border-t border-border pt-6 md:border-l md:border-t-0 md:pl-12 md:pt-0">
        {PRICE.includes.map((line) => (
          <li key={line} className="flex items-start gap-3 text-[15px] leading-snug">
            <Check className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden />
            {line}
          </li>
        ))}
      </ul>
    </section>
  );
}
