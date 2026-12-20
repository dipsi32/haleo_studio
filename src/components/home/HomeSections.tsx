// The homepage's sections under the hero (src/pages/Index.tsx). Words live in
// src/lib/homeCopy.ts, checked by homeCopy.test.ts. Paper canvas, white cards, a serif
// for headlines, hairlines, amber used rarely (docs/design-values.md).
//
// The page, in order (docs/homepage.md, "Twelfth pass"):
//   Story    Your house has a history: the questions they're holding, and why it's hard.
//            Beside it, a made-up history drawn like the real page.
//   Place    One place to understand what the records say: home, contractors, plain English.
//   Decide   Before the next big decision: buying, fixing, hiring, each a door.
//   Next     And when there's work to do: the $49 for hiring, then the single pieces.
//   Close    A little more clarity, and the one action again.
import type { MouseEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, FileText, HardHat, Home, MessageSquareText, ShieldCheck } from "lucide-react";
import { CLOSE, DECIDE, HISTORY, NEXT, PLACE, PRICE, STORY } from "@/lib/homeCopy";
import { HOME_PRICE, PERMIT_PRICE } from "@/lib/billing";

const h2 = "text-balance font-display text-[32px] font-medium leading-[1.06] tracking-[-0.02em] sm:text-[44px]";
const micro = "text-[12px] font-semibold uppercase tracking-[0.12em] text-muted-foreground";

/** A made-up home's history, drawn like the real page: three on screen, the rest in the PDF. */
function Preview() {
  const { preview } = HISTORY;
  return (
    <div className="relative overflow-hidden rounded-[32px] bg-muted p-5 sm:p-10">
      <img src="/home/papers.jpg" alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      <span className="absolute inset-0 bg-foreground/30" aria-hidden />
      <figure className="relative rounded-2xl bg-card p-5 shadow-lift sm:p-6" aria-label={`${preview.label}: ${preview.title}`}>
        <div className="flex items-baseline justify-between gap-3">
          <span className={micro}>{preview.title}</span>
          <span className="text-[12px] text-muted-foreground">{preview.label}</span>
        </div>
        <ol className="mt-3 divide-y divide-border">
          {preview.rows.map((r) => (
            <li key={r.what} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 py-3 text-[15px]">
              <span className="font-semibold">
                <span className="mr-2 tabular-nums">{r.year}</span>
                {r.what}
              </span>
              <span className={`shrink-0 text-[14px] font-semibold ${r.done ? "text-sage" : "text-[#b4532a]"}`}>{r.state}</span>
            </li>
          ))}
        </ol>
        <p className="mt-2 rounded-xl border border-dashed border-border px-3.5 py-3 text-[14px] font-semibold">{preview.more}</p>
      </figure>
    </div>
  );
}

/** Your house has a history. The questions they're holding, then why it's hard, then us. */
export function Story({ onSample }: { onSample: () => void }) {
  return (
    <section aria-labelledby="story" className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-16">
      <div>
        <h2 id="story" className={h2}>
          {STORY.title} <span className="text-muted-foreground">{STORY.turn}</span>
        </h2>
        <ul className="mt-8 space-y-2">
          {STORY.asks.map((q) => (
            <li key={q} className="font-display text-[22px] leading-snug sm:text-[24px]">
              {q}
            </li>
          ))}
        </ul>
        <p className="mt-6 max-w-[34rem] text-[17px] leading-[1.5]">{STORY.body}</p>
        <p className="mt-4 text-[17px] font-semibold">{STORY.close}</p>
        <Link to="/house/history/sample" onClick={onSample} className="mt-6 inline-flex min-h-[44px] items-center gap-2 text-[15px] font-semibold underline decoration-border underline-offset-[5px] transition-smooth hover:decoration-foreground">
          <FileText className="h-4 w-4" aria-hidden /> {HISTORY.sample}
        </Link>
      </div>
      <Preview />
    </section>
  );
}

const PLACE_ICON = { home: Home, contractors: HardHat, plain: MessageSquareText } as const;

/** One place to understand what the records say: three cards, one idea each. */
export function Place() {
  return (
    <section aria-labelledby="place">
      <h2 id="place" className={`${h2} max-w-3xl`}>
        {PLACE.title}
      </h2>
      <ul className="mt-10 grid gap-3 sm:gap-4 md:grid-cols-3">
        {PLACE.items.map((it) => {
          const Icon = PLACE_ICON[it.id as keyof typeof PLACE_ICON];
          return (
            <li key={it.id} className="rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-7">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-accent/15 text-foreground">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <p className="mt-5 font-display text-[24px] font-medium leading-tight">{it.title}</p>
              <p className="mt-2 text-[16px] leading-[1.5] text-muted-foreground">{it.line}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Before the next big decision: the moment they're in, each a door to the page made for it. */
export function Decide({ onOpen }: { onOpen: (id: string, e: MouseEvent) => void }) {
  return (
    <section aria-labelledby="decide">
      <h2 id="decide" className={h2}>
        {DECIDE.title} <span className="text-muted-foreground">{DECIDE.turn}</span>
      </h2>
      <ul className="mt-8 divide-y divide-border border-y border-border">
        {DECIDE.items.map((it) => (
          <li key={it.id}>
            <Link to={it.href} onClick={(e) => onOpen(it.id, e)} className="group flex min-h-[88px] items-center gap-4 py-5">
              <span className="min-w-0 flex-1">
                <span className="block font-display text-[24px] font-medium leading-tight sm:text-[28px]">{it.q}</span>
                <span className="mt-1.5 block text-[16px] leading-snug text-muted-foreground">{it.line}</span>
              </span>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-border transition-smooth group-hover:border-foreground group-hover:bg-foreground group-hover:text-background">
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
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

/** The close: why it matters, then the one action again. A dark band, edge to edge. */
export function Close({ button, onStart }: { button: string; onStart: () => void }) {
  return (
    <section aria-labelledby="close" className="bg-foreground text-background">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 lg:py-24">
        <h2 id="close" className={`${h2} max-w-3xl`}>
          {CLOSE.title}
        </h2>
        <div className="mt-6 max-w-2xl space-y-3 text-[18px] leading-[1.5] text-background/75">
          {CLOSE.lines.map((l) => (
            <p key={l}>{l}</p>
          ))}
        </div>
        <p className="mt-12 font-display text-[44px] font-medium leading-[1] tracking-[-0.025em] sm:text-[64px]">{CLOSE.big}</p>
        <button
          type="button"
          onClick={onStart}
          className="mt-8 inline-flex min-h-[52px] items-center gap-2 rounded-full bg-background px-6 text-[16px] font-semibold text-foreground transition-smooth hover:bg-background/90"
        >
          {button} <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}
