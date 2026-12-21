// The homepage's sections under the hero (src/pages/Index.tsx). Words live in
// src/lib/homeCopy.ts, checked by homeCopy.test.ts. Paper canvas, white cards, a serif
// for headlines, hairlines, amber used rarely (docs/design-values.md).
//
// The page, in order (docs/homepage.md, "Fifteenth pass"), under the hero:
//   Next      When there's a project: one price for all of it, or just the piece you need.
//   Fair      Fair questions, answered straight, folded away.
import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, ChevronDown, ShieldCheck } from "lucide-react";
import { FAIR, NEXT, PRICE } from "@/lib/homeCopy";
import { HOME_PRICE, PERMIT_PRICE } from "@/lib/billing";

const h2 = "text-balance font-display text-[32px] font-medium leading-[1.06] tracking-[-0.02em] sm:text-[44px]";

/** Fair questions: trust and limits, one open at a time. */
export function Fair({ onOpen }: { onOpen: (q: string) => void }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <section aria-labelledby="fair" className="mx-auto max-w-[56rem]">
      <h2 id="fair" className={h2}>
        {FAIR.title}
      </h2>
      <ul className="mt-8 divide-y divide-border border-y border-border">
        {FAIR.items.map((it, i) => (
          <li key={it.q}>
            <button
              type="button"
              aria-expanded={open === i}
              onClick={() => {
                if (open !== i) onOpen(it.q);
                setOpen(open === i ? null : i);
              }}
              className="flex min-h-[72px] w-full items-center justify-between gap-4 py-5 text-left"
            >
              <span className="font-display text-[22px] font-medium leading-tight sm:text-[26px]">{it.q}</span>
              <ChevronDown className={`h-5 w-5 shrink-0 text-muted-foreground transition-transform ${open === i ? "rotate-180" : ""}`} aria-hidden />
            </button>
            {open === i && <p className="max-w-[44rem] pb-6 text-[16px] leading-[1.6] text-muted-foreground sm:text-[17px]">{it.a(HOME_PRICE)}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** And when there's work to do: one price for the whole dig, or just the piece they need. */
export function Next({ onHire, onPiece }: { onHire: () => void; onPiece: (id: string) => void }) {
  const { card, pieces } = NEXT;
  const tag = { permit: PERMIT_PRICE, history: HOME_PRICE } as Record<string, string>;
  return (
    <section aria-labelledby="next" className="mx-auto max-w-[56rem]">
      <p className="text-[13px] font-semibold uppercase tracking-[0.18em] text-[#b4532a]">{NEXT.eyebrow}</p>
      <h2 id="next" className={`${h2} mt-3`}>
        {NEXT.title}
      </h2>
      <p className="mt-4 text-[18px] leading-snug text-muted-foreground sm:text-[20px]">
        <em className="font-display text-foreground">{NEXT.lead}</em> {NEXT.turn}
      </p>

      <div className="relative mt-10 overflow-hidden rounded-[28px] border border-border bg-card p-6 shadow-soft sm:p-10">
        <span className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-accent via-accent/60 to-transparent" aria-hidden />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[13px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{card.eyebrow}</span>
          <span className="hidden rounded-full bg-accent/20 px-4 py-1.5 text-[15px] sm:inline font-semibold text-[#8a4a10]">
            {PRICE.amount} · {card.once}
          </span>
        </div>
        <p className="mt-6 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="font-display text-[64px] font-medium leading-none tracking-[-0.03em] sm:text-[88px]">{PRICE.amount}</span>
          <span className="text-[17px] text-muted-foreground sm:text-[19px]">
            <span className="font-semibold text-foreground">{card.unit}</span> — {card.unitTurn}
          </span>
        </p>
        <p className="mt-4 max-w-[30rem] text-[17px] leading-[1.5] text-muted-foreground sm:text-[19px]">{card.line}</p>

        <ul className="mt-8 grid gap-x-12 border-t border-border sm:grid-cols-2">
          {card.items.map((it) => (
            <li key={it.title} className="flex gap-4 border-b border-border py-6">
              <span className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-sage/15 text-sage">
                <Check className="h-4 w-4" aria-hidden />
              </span>
              <span>
                <span className="block font-display text-[22px] font-medium leading-[1.15] sm:text-[26px]">{it.title}</span>
                <span className="mt-1.5 block text-[16px] leading-[1.55] text-muted-foreground sm:text-[17px]">{it.line}</span>
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={onHire}
            className="inline-flex min-h-[56px] shrink-0 items-center justify-center gap-2 rounded-full bg-foreground px-8 text-[17px] font-semibold text-background transition-smooth hover:bg-foreground/90"
          >
            {card.button} <ArrowRight className="h-4 w-4" />
          </button>
          <p className="flex max-w-[22rem] gap-2.5 text-[16px] leading-[1.5] text-muted-foreground">
            <ShieldCheck className="mt-1 h-4 w-4 shrink-0" aria-hidden /> {card.refund(PRICE.amount)}
          </p>
        </div>
      </div>

      <h3 className="mt-16 font-display text-[28px] font-medium leading-tight sm:text-[32px]">{pieces.title}</h3>
      <p className="mt-1.5 text-[17px] text-muted-foreground">{pieces.turn}</p>
      <ul className="mt-4 divide-y divide-border">
        {pieces.items.map((it) => (
          <li key={it.id}>
            <Link to={it.href} onClick={() => onPiece(it.id)} className="group flex min-h-[88px] items-center gap-4 py-6">
              <span className="min-w-0 flex-1">
                <span className="block font-display text-[24px] font-medium leading-tight sm:text-[30px]">{it.title}</span>
                <span className="mt-1.5 block text-[16px] leading-snug text-muted-foreground sm:text-[17px]">{it.line}</span>
              </span>
              <span className="shrink-0 rounded-full bg-accent/20 px-4 py-2 text-[17px] font-semibold tabular-nums text-[#8a4a10]">{tag[it.id]}</span>
              <ArrowRight className="h-5 w-5 shrink-0 text-muted-foreground transition-smooth group-hover:translate-x-0.5 group-hover:text-foreground" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-14 text-center text-[16px] text-muted-foreground">{NEXT.promise}</p>
    </section>
  );
}
