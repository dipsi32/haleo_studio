// The homepage's sections under the promise (src/pages/Index.tsx). Words live in
// src/lib/homeCopy.ts, checked by homeCopy.test.ts. White canvas, hairlines, one
// typeface, two weights; colour only where it carries meaning (docs/design-values.md).
// The two made-up examples sit on the same grey panel, so they read as "what you get",
// not as more page.
import type { ReactNode } from "react";
import { ArrowRight, Check, ChevronDown } from "lucide-react";
import VerdictCard from "@/components/quote/VerdictCard";
import { quoteVerdict } from "../../../supabase/functions/_shared/quoteVerdict";
import { BID_EXAMPLE, EXAMPLE, FAQ, HOW, PRICE, STEPS, TRUST, WHY } from "@/lib/homeCopy";
import { CONCIERGE } from "../../../supabase/functions/_shared/concierge";

const h2 = "text-balance font-display text-[26px] font-semibold leading-[1.15] tracking-[-0.02em] sm:text-[30px]";
const turn = "mt-2 max-w-[34rem] text-[16px] leading-[1.45] text-muted-foreground sm:text-[17px]";
const micro = "text-[12px] font-semibold uppercase tracking-[0.12em] text-muted-foreground";

/** A made-up example, set on a quiet grey panel like a screenshot of the product. */
function Specimen({ children }: { children: ReactNode }) {
  return <div className="rounded-3xl bg-muted p-2.5 sm:p-4">{children}</div>;
}

/** The verdict on a made-up quote: the first thing they see, and exactly what the quote check shows. */
export function HeroVerdict() {
  return (
    <Specimen>
      <VerdictCard verdict={quoteVerdict(BID_EXAMPLE.price, BID_EXAMPLE.terms)} eyebrow={BID_EXAMPLE.eyebrow} label={BID_EXAMPLE.label} />
    </Specimen>
  );
}

/** Four steps down the left; the made-up shortlist they'd see at step 2 on the right. */
export function HowItWorks() {
  return (
    <section aria-labelledby="how" className="grid gap-10 lg:grid-cols-[1fr_minmax(0,26rem)] lg:gap-20">
      <div>
        <h2 id="how" className={h2}>
          {HOW.title}
        </h2>
        <p className={turn}>{HOW.turn}</p>
        <ol className="mt-8 border-t border-border">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-5 border-b border-border py-5">
              <span className="w-5 shrink-0 pt-px text-[15px] font-semibold tabular-nums text-muted-foreground">{i + 1}</span>
              <div>
                <p className="text-[17px] font-semibold leading-snug">{s.title}</p>
                <p className="mt-1 max-w-[30rem] text-[15px] leading-[1.45] text-muted-foreground">{s.line}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div className="lg:pt-24">
        <Specimen>
          <figure className="rounded-2xl border border-border bg-card p-5 sm:p-6" aria-label={`${EXAMPLE.label}: ${EXAMPLE.title}`}>
            <div className="flex items-baseline justify-between gap-3">
              <span className={micro}>{EXAMPLE.title}</span>
              <span className="shrink-0 text-[12px] text-muted-foreground">{EXAMPLE.label}</span>
            </div>
            <p className="mt-3 text-[14px] leading-snug text-muted-foreground">{EXAMPLE.why}</p>
            <ol className="mt-3 divide-y divide-border">
              {EXAMPLE.rows.map((r) => (
                <li key={r.name} className="py-3 last:pb-0">
                  <p className="text-[16px] font-semibold leading-snug">{r.name}</p>
                  <p className="mt-0.5 text-[14px] leading-snug text-muted-foreground">{r.fact}</p>
                </li>
              ))}
            </ol>
          </figure>
        </Specimen>
      </div>
    </section>
  );
}

/** Haleo beside a chatbot and the lead sites. Haleo's column first, shaded; a plain "No" is a dash. */
export function WhyHaleo() {
  const shade = "bg-accent/[0.08]";
  const [lead, rest] = WHY.friend.split(/:\s(.+)/);
  return (
    <section aria-labelledby="why">
      <h2 id="why" className={h2}>
        {WHY.title}
      </h2>
      <p className={turn}>{WHY.turn}</p>
      <table className="mt-8 w-full table-fixed border-collapse text-left text-[13px] leading-snug sm:text-[15px]">
        <colgroup>
          <col className="w-[34%] sm:w-[40%]" />
          <col />
          <col />
          <col />
        </colgroup>
        <thead>
          <tr>
            <th scope="col" className="pb-3">
              <span className="sr-only">What you need</span>
            </th>
            {WHY.cols.map((c, i) => (
              <th
                key={c}
                scope="col"
                className={`px-3 pb-3 pt-4 align-bottom font-semibold sm:px-5 ${i === 0 ? `${shade} rounded-t-2xl text-foreground` : "text-muted-foreground"}`}
              >
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {WHY.rows.map((r, ri) => {
            const last = ri === WHY.rows.length - 1;
            return (
              <tr key={r.label} className="border-t border-border">
                <th scope="row" className="py-4 pr-3 align-top font-normal">
                  {r.label}
                </th>
                {r.cells.map((c, i) => (
                  <td
                    key={i}
                    className={`px-3 py-4 align-top sm:px-5 ${i === 0 ? `${shade} font-semibold ${last ? "rounded-b-2xl" : ""}` : "text-muted-foreground"}`}
                  >
                    {c === "No" ? (
                      <span aria-label="No" className="text-muted-foreground/60">
                        —
                      </span>
                    ) : (
                      c
                    )}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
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
      <div>
        <h2 id="doubts" className={h2}>
          Fair questions
        </h2>
        <p className="mt-2 max-w-[20rem] text-[14px] leading-snug text-muted-foreground">{TRUST}</p>
      </div>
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
