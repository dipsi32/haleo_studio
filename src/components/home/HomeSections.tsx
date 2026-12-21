// The homepage's sections under the hero (src/pages/Index.tsx). Words live in
// src/lib/homeCopy.ts, checked by homeCopy.test.ts. Paper canvas, white cards, a serif
// for headlines, hairlines, amber used rarely (docs/design-values.md).
//
// The page, in order (docs/homepage.md, "Thirteenth pass"): one job per section.
//   Reveals   Your house has been keeping notes: what a home's history usually holds.
//   Briefing  A sample briefing, the way /house reads: stands out, means, next, on record.
//   Hire      The contractor side: one permit's contractor line, then find, check, read the bid.
//   Decide    Whatever else you're up to: buying, fixing, just curious.
//   Next      The price, once they've seen the value.
//   Fair      Fair questions, answered straight.
//   Close     Come for your home's history, and the address box again.
import { useState, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, ChevronDown, CircleAlert, FileText, HardHat, Home, Languages, ShieldCheck } from "lucide-react";
import { BRIEFING, CLOSE, DECIDE, FAIR, HIRE, HISTORY, NEXT, PLACE, PRICE, REVEALS } from "@/lib/homeCopy";
import { HOME_PRICE, PERMIT_PRICE } from "@/lib/billing";

const h2 = "text-balance font-display text-[32px] font-medium leading-[1.06] tracking-[-0.02em] sm:text-[44px]";
const micro = "text-[12px] font-semibold uppercase tracking-[0.12em] text-muted-foreground";

/** Your house has been keeping notes: four things its history usually holds. */
export function Reveals() {
  return (
    <section aria-labelledby="reveals">
      <h2 id="reveals" className={`${h2} max-w-3xl`}>
        {REVEALS.title} <span className="text-muted-foreground">{REVEALS.turn}</span>
      </h2>
      <ul className="mt-10 grid gap-x-12 border-t border-border sm:grid-cols-2">
        {REVEALS.items.map((it, i) => (
          <li key={it.id} className="flex gap-5 border-b border-border py-7">
            <span className="font-display text-[22px] leading-none text-muted-foreground tabular-nums">0{i + 1}</span>
            <span>
              <span className="block font-display text-[24px] font-medium leading-tight sm:text-[26px]">{it.title}</span>
              <span className="mt-2 block text-[16px] leading-[1.55] text-muted-foreground sm:text-[17px]">{it.line}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const Badge = ({ ours = false }: { ours?: boolean }) => (
  <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${ours ? "bg-accent/15 text-[#8a4a10]" : "bg-secondary text-muted-foreground"}`}>
    {ours ? BRIEFING.badges.ours : BRIEFING.badges.record}
  </span>
);

/** A sample briefing, laid out like the real one: what stands out, what it means, what to do, what's on record. */
export function Briefing({ onSample }: { onSample: () => void }) {
  const b = BRIEFING;
  return (
    <section aria-labelledby="briefing" className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start lg:gap-16">
      <div className="lg:sticky lg:top-24">
        <p className="text-[13px] font-semibold uppercase tracking-[0.18em] text-[#b4532a]">{b.eyebrow}</p>
        <h2 id="briefing" className={`${h2} mt-3`}>
          {b.title} <span className="block text-muted-foreground">{b.turn}</span>
        </h2>
        <p className="mt-5 max-w-[30rem] text-[17px] leading-[1.5] sm:text-[19px]">{b.line}</p>
        <Link to="/house/history/sample" onClick={onSample} className="mt-6 inline-flex min-h-[44px] items-center gap-2 text-[15px] font-semibold underline decoration-border underline-offset-[5px] transition-smooth hover:decoration-foreground">
          <FileText className="h-4 w-4" aria-hidden /> {HISTORY.sample}
        </Link>
      </div>

      <figure aria-label={`${b.label}: ${b.address}`} className="rounded-[28px] border border-border bg-card p-6 shadow-lift sm:p-9">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className={micro}>Your home's briefing</span>
          <span className="rounded-full border border-dashed border-border px-2.5 py-0.5 text-[12px] font-semibold text-muted-foreground">{b.label}</span>
        </div>
        <p className="mt-3 font-display text-[30px] font-medium leading-tight sm:text-[36px]">{b.address}</p>
        <p className="mt-1 text-[14px] text-muted-foreground">{b.meta}</p>

        <div className="mt-7 border-t border-border pt-6">
          <div className="flex items-center justify-between gap-3">
            <p className={micro}>01 · {b.stand.title}</p>
            <Badge />
          </div>
          <p className="mt-3 font-display text-[24px] font-medium leading-tight sm:text-[28px]">{b.stand.headline}</p>
          <ul className="mt-4 space-y-2.5">
            {b.stand.items.map((it) => (
              <li key={it.tag} className={`flex gap-3 rounded-2xl p-3.5 text-[15px] leading-snug ${it.tone === "open" ? "bg-[#b4532a]/[0.07]" : "bg-sage/10"}`}>
                {it.tone === "open" ? <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#b4532a]" aria-hidden /> : <Check className="mt-0.5 h-4 w-4 shrink-0 text-sage" aria-hidden />}
                <span>
                  <span className="font-semibold">{it.tag}.</span> {it.line}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 border-t border-border pt-6">
          <div className="flex items-center justify-between gap-3">
            <p className={micro}>02 · {b.means.title}</p>
            <Badge ours />
          </div>
          <p className="mt-3 text-[16px] leading-[1.55] sm:text-[17px]">{b.means.line}</p>
        </div>

        <div className="mt-6 border-t border-border pt-6">
          <p className={micro}>03 · {b.next.title}</p>
          <ol className="mt-3 space-y-2.5">
            {b.next.items.map((n, i) => (
              <li key={n} className="flex gap-3 text-[16px] leading-snug">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-foreground text-[12px] font-semibold text-background">{i + 1}</span>
                <span className="pt-0.5">{n}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-6 border-t border-border pt-6">
          <div className="flex items-center justify-between gap-3">
            <p className={micro}>04 · {b.record.title}</p>
            <Badge />
          </div>
          <dl className="mt-3 grid grid-cols-3 gap-3">
            {b.record.facts.map((f) => (
              <div key={f.label}>
                <dt className="sr-only">{f.label}</dt>
                <dd className="font-display text-[28px] font-medium leading-none tabular-nums sm:text-[32px]">{f.value}</dd>
                <dd className="mt-1 text-[13px] text-muted-foreground">{f.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </figure>
    </section>
  );
}

const Tone = ({ tone }: { tone: string }) =>
  tone === "ok" ? (
    <Check className="mt-0.5 h-4 w-4 shrink-0 text-sage" aria-hidden />
  ) : tone === "flag" ? (
    <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#b4532a]" aria-hidden />
  ) : (
    <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground" aria-hidden />
  );

/**
 * The contractor side: one permit with its contractor line lit, then the three things Haleo
 * does with that line (find, check, read the bid). Made-up names, labelled.
 */
export function Hire({ onOpen }: { onOpen: (id: string, e: MouseEvent) => void }) {
  const h = HIRE;
  return (
    <section aria-labelledby="hire">
      <div className="grid gap-10 lg:grid-cols-[1fr_minmax(0,26rem)] lg:items-end lg:gap-16">
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-[0.18em] text-[#b4532a]">{h.eyebrow}</p>
          <h2 id="hire" className={`${h2} mt-3 max-w-2xl`}>
            {h.title} <span className="block text-muted-foreground">{h.turn}</span>
          </h2>
          <p className="mt-5 max-w-[32rem] text-[17px] leading-[1.5] sm:text-[19px]">{h.line}</p>
        </div>

        <figure aria-label={`${h.label}: ${h.permit.caption}`} className="rounded-[24px] border border-border bg-card p-5 shadow-lift sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className={micro}>{h.permit.caption}</span>
            <span className="rounded-full border border-dashed border-border px-2.5 py-0.5 text-[12px] font-semibold text-muted-foreground">{h.label}</span>
          </div>
          <p className="mt-3 font-mono text-[14px] text-muted-foreground">{h.permit.number}</p>
          <dl className="mt-2 divide-y divide-border">
            {h.permit.rows.map((r) => (
              <div key={r.k} className={`grid grid-cols-[6.5rem_1fr] gap-3 py-2.5 text-[15px] ${"lit" in r && r.lit ? "-mx-3 rounded-xl border-0 bg-accent/15 px-3" : ""}`}>
                <dt className="text-muted-foreground">{r.k}</dt>
                <dd className={"lit" in r && r.lit ? "font-semibold" : ""}>{r.v}</dd>
              </div>
            ))}
          </dl>
          <figcaption className="mt-3 flex gap-2 text-[14px] leading-snug text-muted-foreground">
            <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 rotate-90 text-accent lg:rotate-90" aria-hidden />
            {h.permit.note}
          </figcaption>
        </figure>
      </div>

      <ol className="mt-10 grid gap-3 sm:gap-4 md:grid-cols-3">
        {h.steps.map((st, i) => (
          <li key={st.id} className="flex flex-col rounded-3xl border border-border bg-card p-6 shadow-soft">
            <span className="font-display text-[22px] leading-none text-muted-foreground tabular-nums">0{i + 1}</span>
            <p className="mt-3 font-display text-[24px] font-medium leading-tight">{st.title}</p>
            <p className="mt-2 hidden text-[16px] leading-[1.5] text-muted-foreground sm:block">{st.line}</p>

            <div aria-hidden className="mt-5 flex-1 rounded-2xl bg-secondary/60 p-4">
              <p className="text-[13px] font-semibold">{st.card.head}</p>
              {st.id === "find" ? (
                <ul className="mt-3 space-y-2">
                  {st.card.rows.map((r, j) =>
                    "n" in r ? (
                      <li key={r.name} className="flex items-center gap-3 text-[14px]">
                        <span className={`h-2 w-2 shrink-0 rounded-full ${j === 0 ? "bg-accent" : "bg-border"}`} />
                        <span className={`flex-1 ${j === 0 ? "font-semibold" : ""}`}>{r.name}</span>
                        <span className="tabular-nums text-muted-foreground">{r.n} permits</span>
                      </li>
                    ) : null,
                  )}
                </ul>
              ) : (
                <ul className="mt-3 space-y-2">
                  {st.card.rows.map((r) =>
                    "line" in r ? (
                      <li key={r.line} className="flex gap-2.5 text-[14px] leading-snug">
                        <Tone tone={r.tone} />
                        <span>{r.line}</span>
                      </li>
                    ) : null,
                  )}
                </ul>
              )}
              {"ask" in st.card && <p className="mt-3 border-t border-border pt-3 text-[14px] font-semibold leading-snug">{st.card.ask}</p>}
            </div>

            <Link to={st.href} onClick={(e) => onOpen(st.id, e)} className="group mt-5 inline-flex min-h-[44px] items-center gap-2 text-[15px] font-semibold">
              {st.cta}
              <ArrowRight className="h-4 w-4 transition-smooth group-hover:translate-x-0.5" />
            </Link>
          </li>
        ))}
      </ol>

      <Link to={h.pro.href} onClick={(e) => onOpen("pro", e)} className="group mt-6 flex min-h-[64px] items-center gap-4 border-y border-border py-4">
        <HardHat className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
        <span className="min-w-0 flex-1 text-[16px] leading-snug">
          <span className="font-semibold">{h.pro.q}</span> <span className="text-muted-foreground">{h.pro.line}</span>
        </span>
        <ArrowRight className="h-4 w-4 shrink-0 transition-smooth group-hover:translate-x-0.5" />
      </Link>
    </section>
  );
}

const PLACE_ICON = { home: Home, contractors: HardHat, plain: Languages } as const;

/** What you can find out: your house, the people you hire, in words you'd use. */
export function Place() {
  return (
    <section aria-labelledby="place">
      <h2 id="place" className={`${h2} max-w-3xl`}>
        {PLACE.title} <span className="text-muted-foreground">{PLACE.turn}</span>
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

/** Whatever you're up to: the moment they're in, each a door to the page made for it. */
export function Decide({ onOpen }: { onOpen: (id: string, e: MouseEvent) => void }) {
  return (
    <section aria-labelledby="decide">
      <h2 id="decide" className={h2}>
        {DECIDE.title} <span className="text-muted-foreground">{DECIDE.turn}</span>
      </h2>
      <ul className="mt-8 grid border-t border-border sm:gap-x-10 md:grid-cols-3">
        {DECIDE.items.map((it) => (
          <li key={it.id} className="border-b border-border">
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
