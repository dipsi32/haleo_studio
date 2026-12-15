// The homepage's sections under the promise (src/pages/Index.tsx). Words live in
// src/lib/homeCopy.ts, checked by homeCopy.test.ts. White canvas, hairlines, one
// typeface, two weights; colour only where it carries meaning (docs/design-values.md).
// Every made-up example sits on the same grey panel, so it reads as "what you get",
// not as more page. How it works pairs each step with its own picture of one made-up job.
import type { ReactNode } from "react";
import { ArrowRight, Check, ChevronDown, Copy, Image as ImageIcon } from "lucide-react";
import VerdictCard from "@/components/quote/VerdictCard";
import { quoteVerdict } from "../../../supabase/functions/_shared/quoteVerdict";
import { BID_EXAMPLE, EXAMPLE, FAQ, HOW, PRICE, SCOPE_EXAMPLE, STEPS, TRUST, WHY } from "@/lib/homeCopy";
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

/** The small card each step's picture sits in: what it is on the left, "Made-up example" on the right. */
function Mini({ title, label, children }: { title: string; label: string; children: ReactNode }) {
  return (
    <Specimen>
      <figure className="rounded-2xl border border-border bg-card p-4 sm:p-5" aria-label={`${label}: ${title}`}>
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
      <ol className="mt-8 border-t border-border">
        {STEPS.map((s, i) => (
          <li key={s.title} className="grid gap-5 border-b border-border py-7 md:grid-cols-2 md:items-center md:gap-12 lg:py-10">
            <div className="flex gap-5">
              <span className="w-5 shrink-0 pt-px text-[15px] font-semibold tabular-nums text-muted-foreground">{i + 1}</span>
              <div>
                <p className="text-[19px] font-semibold leading-snug">{s.title}</p>
                <p className="mt-1.5 max-w-[26rem] text-[15px] leading-[1.45] text-muted-foreground">{s.line}</p>
              </div>
            </div>
            <div className="w-full max-w-[25rem] pl-10 md:pl-0">
              <StepPicture step={i} />
            </div>
          </li>
        ))}
      </ol>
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
