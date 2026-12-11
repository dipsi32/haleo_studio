// The homepage's sections under the promise (src/pages/Index.tsx). Words live in
// src/lib/homeCopy.ts, checked by homeCopy.test.ts. Flat cards, one typeface, colour
// only where it carries meaning (docs/design-values.md, "On purpose" notes for the homepage).
import { ArrowRight, Check, ChevronDown } from "lucide-react";
import { SourceBadge } from "@/components/quote/QuoteBits";
import VerdictCard from "@/components/quote/VerdictCard";
import { quoteVerdict } from "../../../supabase/functions/_shared/quoteVerdict";
import { BID_EXAMPLE, CHATBOT, CHECKS, EXAMPLE, FAQ, HOW, PRICE, STEPS, TRUST, WHY } from "@/lib/homeCopy";
import { CONCIERGE } from "../../../supabase/functions/_shared/concierge";

const h2 = "text-balance font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] sm:text-[30px]";
const turn = "mt-1.5 text-[17px] leading-snug text-muted-foreground";
const eyebrow = "text-[12px] font-semibold uppercase tracking-[0.12em] text-muted-foreground";

/** What they'd get, before they read a word more: a made-up shortlist. */
export function ShortlistExample() {
  return (
    <figure className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <span className={eyebrow}>Your shortlist</span>
        <span className="text-[12px] text-muted-foreground">{EXAMPLE.label}</span>
      </div>
      <p className="mt-3 text-[18px] font-semibold leading-tight">{EXAMPLE.title}</p>
      <p className="mt-1 flex flex-wrap items-center gap-2 text-[14px] text-muted-foreground">
        {EXAMPLE.why} <SourceBadge source="record" />
      </p>
      <ol className="mt-4 divide-y divide-border border-t border-border">
        {EXAMPLE.rows.map((r, i) => (
          <li key={r.name} className="flex items-start gap-3 pt-3 [&:not(:last-child)]:pb-3">
            <span className="mt-px w-5 shrink-0 text-[14px] font-semibold tabular-nums text-muted-foreground">{i + 1}</span>
            <div className="min-w-0">
              <p className="text-[15px] font-semibold leading-snug">{r.name}</p>
              <p className="text-[14px] leading-snug text-muted-foreground">{r.fact}</p>
            </div>
          </li>
        ))}
      </ol>
    </figure>
  );
}

/** Four steps, two by two: a number, what happens, one line. */
export function HowItWorks() {
  return (
    <section aria-labelledby="how">
      <h2 id="how" className={h2}>
        {HOW.title}
      </h2>
      <p className={turn}>{HOW.turn}</p>
      <ol className="mt-6 grid gap-3 sm:grid-cols-2 sm:gap-4">
        {STEPS.map((s, i) => (
          <li key={s.title} className="rounded-2xl border border-border bg-card p-5 sm:p-6">
            <p className="text-[14px] font-semibold tabular-nums text-accent">{i + 1}</p>
            <p className="mt-2 text-[18px] font-semibold leading-snug">{s.title}</p>
            <p className="mt-1.5 text-[15px] leading-[1.45] text-muted-foreground">{s.line}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** The bid check: a made-up quote through the real verdict, beside what it means. */
export function BidExample({ onCheck }: { onCheck: () => void }) {
  const b = BID_EXAMPLE;
  const verdict = quoteVerdict(b.price, b.terms);
  return (
    <section aria-labelledby="bid-read" className="grid gap-6 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-16">
      <div>
        <h2 id="bid-read" className={h2}>
          {b.title}
        </h2>
        <p className={`${turn} max-w-[32rem]`}>{b.turn}</p>
        <button
          type="button"
          onClick={onCheck}
          className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 text-[15px] font-semibold underline decoration-border underline-offset-4 transition-smooth hover:decoration-foreground"
        >
          {b.free} <ArrowRight className="h-4 w-4" />
        </button>
      </div>
      <VerdictCard verdict={verdict} eyebrow={b.eyebrow} label={b.label} />
    </section>
  );
}

/** What Haleo checks in every bid, boxed: a tag, a title, one line. */
export function Checks() {
  return (
    <section aria-labelledby="checks">
      <h2 id="checks" className={h2}>
        {CHECKS.title}
      </h2>
      <p className={turn}>{CHECKS.turn}</p>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CHECKS.boxes.map((c) => (
          <li key={c.tag} className="rounded-2xl border border-border bg-card p-5">
            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-accent">{c.tag}</p>
            <p className="mt-2 text-[17px] font-semibold leading-snug">{c.title}</p>
            <p className="mt-1.5 text-[15px] leading-[1.45] text-muted-foreground">{c.line}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Why not a chatbot: what Haleo knows that a pasted page doesn't, and the line to tell a friend. */
export function NotAChatbot() {
  return (
    <section aria-labelledby="chatbot">
      <h2 id="chatbot" className={h2}>
        {CHATBOT.title}
      </h2>
      <p className={turn}>{CHATBOT.turn}</p>
      <ul className="mt-6 grid gap-x-8 gap-y-5 border-t border-border pt-6 sm:grid-cols-2 lg:grid-cols-4">
        {CHATBOT.points.map((p) => (
          <li key={p.title}>
            <p className="text-[16px] font-semibold leading-snug">{p.title}</p>
            <p className="mt-1 text-[15px] leading-[1.45] text-muted-foreground">{p.line}</p>
          </li>
        ))}
      </ul>
      <p className="mt-6 rounded-2xl bg-muted px-5 py-4 text-[16px] leading-snug">{CHATBOT.friend}</p>
    </section>
  );
}

/** Haleo beside the lead sites and the city portal. Haleo's column first, shaded. */
export function WhyHaleo() {
  const shade = "bg-accent/[0.08]";
  return (
    <section aria-labelledby="why">
      <h2 id="why" className={h2}>
        {WHY.title}
      </h2>
      <p className={turn}>{WHY.turn}</p>
      <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-card">
        <table className="w-full table-fixed border-collapse text-left text-[13px] leading-snug sm:text-[15px]">
          <colgroup>
            <col className="w-[31%] sm:w-[34%]" />
            <col />
            <col />
            <col />
          </colgroup>
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className="p-3 sm:p-5">
                <span className="sr-only">What you need</span>
              </th>
              {WHY.cols.map((c, i) => (
                <th
                  key={c}
                  scope="col"
                  className={`p-3 align-bottom font-semibold sm:p-5 ${i === 0 ? `${shade} text-[15px] sm:text-[17px]` : "text-muted-foreground"}`}
                >
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {WHY.rows.map((r) => (
              <tr key={r.label} className="border-b border-border last:border-0">
                <th scope="row" className="p-3 align-top font-normal sm:p-5">
                  {r.label}
                </th>
                {r.cells.map((c, i) => (
                  <td key={i} className={`p-3 align-top sm:p-5 ${i === 0 ? `${shade} font-semibold` : "text-muted-foreground"}`}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[15px] font-semibold">{WHY.note}</p>
    </section>
  );
}

/** The price: one big number, one button, and exactly what it includes. */
export function Price({ onStart }: { onStart: () => void }) {
  return (
    <section aria-labelledby="price" className="rounded-3xl border-2 border-foreground bg-card p-6 sm:p-10">
      {/* The $49 may go past the 26px cap (docs/design-values.md). */}
      <h2 id="price" className="font-display text-[56px] font-bold leading-none tracking-[-0.03em] sm:text-[64px]">
        {PRICE.amount}
      </h2>
      <p className="mt-4 text-[17px] leading-snug text-muted-foreground">{PRICE.line}</p>
      <button
        type="button"
        onClick={onStart}
        className="mt-6 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-foreground px-6 text-[16px] font-semibold text-background transition-smooth hover:bg-foreground/90 sm:w-auto"
      >
        {PRICE.button} <ArrowRight className="h-4 w-4" />
      </button>
      <ul className="mt-8 space-y-3.5">
        {PRICE.includes.map((line) => (
          <li key={line} className="flex items-start gap-3 text-[16px] leading-snug">
            <Check className="mt-0.5 h-[18px] w-[18px] shrink-0 text-accent" strokeWidth={3} aria-hidden />
            {line}
          </li>
        ))}
      </ul>
      {CONCIERGE.guarantee && <p className="mt-6 border-t border-border pt-4 text-[14px] leading-snug text-muted-foreground">{CONCIERGE.guarantee}</p>}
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
      <div className="mt-4 divide-y divide-border border-y border-border">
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
