// The homepage's sections under the hero (src/pages/Index.tsx). Words live in
// src/lib/homeCopy.ts, checked by homeCopy.test.ts. Paper canvas, white cards, a serif
// for headlines, hairlines, amber used rarely (docs/design-values.md).
//
// Each section answers one question a homeowner has, in the order they have it:
//   Lanes      What does Haleo actually do, and what's left for me?  (a swimlane)
//   Handles    Can it help with the thing I'm holding today?          (a photo bento, each tile a door)
//   HowItWorks I'm hiring: show me.                                    (one made-up job, four pictures)
//   OldWay     Why not just ask the thread, or ChatGPT?               (the old way, crossed out)
//   NewKid     Who are you, and why trust you?                        (promises, in writing)
//   Doubts     The rest of the fair questions.
//   Prices     What does it cost?                                     ($4.99 and $49, nothing hidden)
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Check, Copy, Image as ImageIcon, Mail, Plus, X } from "lucide-react";
import { quoteVerdict } from "../../../supabase/functions/_shared/quoteVerdict";
import { BID_EXAMPLE, EXAMPLE, FAQ, HANDLES, HOW, LANES, NEW_KID, OLD_WAY, PRICE, PRICE_HOME, SCOPE_EXAMPLE, STEPS, WHY } from "@/lib/homeCopy";
import { HOME_PRICE } from "@/lib/billing";
import { CONCIERGE } from "../../../supabase/functions/_shared/concierge";

const h2 = "text-balance font-display text-[32px] font-medium leading-[1.06] tracking-[-0.02em] sm:text-[44px]";
const turn = "mt-3 max-w-[36rem] text-[17px] leading-[1.45] text-muted-foreground sm:text-[18px]";
const micro = "text-[12px] font-semibold uppercase tracking-[0.12em] text-muted-foreground";

/** What each stage costs, said on the stage itself so nobody has to hunt for it. */
const priceTag = (tag: "home" | "project") => (tag === "home" ? `${HOME_PRICE}, or free to peek` : `In the ${PRICE.amount}`);

/**
 * The swimlane: five stages, your lane and Haleo's. Your lane is short on purpose; that
 * is the point. From md up it's a grid you read across; on a phone, cards you swipe.
 */
export function Lanes() {
  return (
    <section aria-labelledby="lanes">
      <h2 id="lanes" className={h2}>
        {LANES.title}
      </h2>
      <p className={turn}>{LANES.turn}</p>

      {/* Phone: one card per stage, swiped sideways, the next one peeking in. */}
      <ol className="-mx-5 mt-8 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] md:hidden" aria-label="Five stages">
        {LANES.stages.map((s, i) => (
          <li key={s.name} className="flex w-[78%] shrink-0 snap-start flex-col overflow-hidden rounded-3xl border border-border bg-card">
            <div className="p-5">
              <span className="text-[13px] font-semibold tabular-nums text-muted-foreground">0{i + 1}</span>
              <p className="mt-1 font-display text-[24px] font-medium leading-tight">{s.name}</p>
              <p className="mt-4 text-[13px] font-semibold text-muted-foreground">{LANES.you}</p>
              <p className="mt-0.5 text-[16px] leading-snug">{s.you}</p>
            </div>
            <div className="flex-1 bg-accent/[0.1] p-5">
              <p className="text-[13px] font-semibold">{LANES.haleo}</p>
              <p className="mt-0.5 text-[16px] leading-snug">{s.haleo}</p>
              <p className="mt-4 inline-flex rounded-full bg-card px-2.5 py-1 text-[12px] font-semibold">{priceTag(s.tag)}</p>
            </div>
          </li>
        ))}
      </ol>

      {/* md up: read across. A row label on the left, a column per stage, Haleo's row in a warm wash. */}
      <div className="mt-10 hidden overflow-hidden rounded-3xl border border-border bg-card md:block">
        <div className="grid grid-cols-[5.5rem_repeat(5,minmax(0,1fr))] lg:grid-cols-[6.5rem_repeat(5,minmax(0,1fr))]">
          <div />
          {LANES.stages.map((s, i) => (
            <div key={s.name} className="border-l border-border px-4 pb-4 pt-5 lg:px-5">
              <span className="text-[13px] font-semibold tabular-nums text-muted-foreground">0{i + 1}</span>
              <p className="mt-1 font-display text-[20px] font-medium leading-tight lg:text-[23px]">{s.name}</p>
            </div>
          ))}
          <p className="border-t border-border px-5 py-5 text-[13px] font-semibold text-muted-foreground">{LANES.you}</p>
          {LANES.stages.map((s) => (
            <p key={s.name} className="border-l border-t border-border px-4 py-5 text-[15px] leading-snug lg:px-5">
              {s.you}
            </p>
          ))}
          <p className="border-t border-border bg-accent/[0.1] px-5 py-5 text-[13px] font-semibold">{LANES.haleo}</p>
          {LANES.stages.map((s) => (
            <div key={s.name} className="flex flex-col justify-between gap-4 border-l border-t border-border bg-accent/[0.1] px-4 py-5 lg:px-5">
              <p className="text-[15px] leading-snug">{s.haleo}</p>
              <p className="self-start rounded-full bg-card px-2.5 py-1 text-[12px] font-semibold">{priceTag(s.tag)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * What Haleo handles, as photo tiles. Each is a door into the tool for it, so the "ways in"
 * stop being a row of links and become the most inviting thing on the page.
 * The photos are illustrations, never customers.
 */
export function Handles({ onOpen }: { onOpen: (id: string) => void }) {
  const [first, ...rest] = HANDLES.tiles;
  return (
    <section aria-labelledby="handles">
      <h2 id="handles" className={h2}>
        {HANDLES.title}
      </h2>
      <p className={turn}>{HANDLES.turn}</p>
      <ul className="mt-8 grid grid-cols-2 gap-3 md:mt-10 md:grid-cols-4 md:grid-rows-2 md:gap-4">
        <li className="col-span-2 md:row-span-2">
          <Tile tile={first} big onOpen={onOpen} />
        </li>
        {rest.map((t) => (
          <li key={t.id}>
            <Tile tile={t} onOpen={onOpen} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Tile({ tile, big, onOpen }: { tile: (typeof HANDLES.tiles)[number]; big?: boolean; onOpen: (id: string) => void }) {
  return (
    <Link
      to={tile.href}
      onClick={() => onOpen(tile.id)}
      className={`group relative flex h-full flex-col justify-end overflow-hidden rounded-3xl bg-muted ${big ? "min-h-[300px] md:min-h-[460px]" : "min-h-[200px] md:min-h-[222px]"}`}
    >
      <img src={tile.img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]" />
      <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" aria-hidden />
      <span className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-card/90 text-foreground transition-transform duration-200 group-hover:rotate-45" aria-hidden>
        <ArrowUpRight className="h-4 w-4" />
      </span>
      <span className={`relative text-white ${big ? "p-6 sm:p-7" : "p-4 sm:p-5"}`}>
        <span className={`block font-display font-medium leading-[1.1] ${big ? "text-[28px] sm:text-[36px]" : "text-[19px] sm:text-[22px]"}`}>{tile.label}</span>
        <span className={`mt-1.5 block leading-snug text-white/80 ${big ? "max-w-[24rem] text-[16px]" : "hidden text-[14px] sm:block"}`}>{tile.line}</span>
      </span>
    </Link>
  );
}

/** The small card each step's picture sits in: what it is on the left, "Made-up example" on the right. */
function Mini({ title, label, children }: { title: string; label: string; children: ReactNode }) {
  return (
    <figure className="rounded-2xl border border-border bg-card p-4 shadow-[0_2px_12px_hsl(30_30%_20%/0.06)] sm:p-5" aria-label={`${label}: ${title}`}>
      <div className="flex items-baseline justify-between gap-3">
        <span className={micro}>{title}</span>
        <span className="shrink-0 text-[12px] text-muted-foreground">
          <span className="sm:hidden">Example</span>
          <span className="hidden sm:inline">{label}</span>
        </span>
      </div>
      {children}
    </figure>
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

/** Hiring: four steps, each beside its own picture of one made-up job, so the words and the example read as one thing. */
export function HowItWorks({ onStart }: { onStart: () => void }) {
  return (
    <section aria-labelledby="how">
      <p className={micro}>{HOW.eyebrow}</p>
      <h2 id="how" className={`${h2} mt-3`}>
        {HOW.title} <span className="text-muted-foreground">{HOW.turn}</span>
      </h2>
      <p className="mt-3 text-[15px] text-muted-foreground">{HOW.note}</p>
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
      <button
        type="button"
        onClick={onStart}
        className="mt-10 inline-flex min-h-[48px] items-center gap-2 rounded-full border border-foreground px-5 text-[15px] font-semibold transition-smooth hover:bg-foreground hover:text-background"
      >
        {PRICE.button} <ArrowRight className="h-4 w-4" />
      </button>
    </section>
  );
}

/** The old way, crossed out, beside the Haleo way. Then the one line to tell a friend. */
export function OldWay() {
  const [lead, rest] = WHY.friend.split(/:\s(.+)/);
  return (
    <section aria-labelledby="oldway">
      <h2 id="oldway" className={h2}>
        {OLD_WAY.title}
      </h2>
      <div className="mt-8 grid gap-3 md:mt-10 md:grid-cols-2 md:gap-4">
        <div className="rounded-3xl border border-dashed border-muted-foreground/30 p-6 sm:p-8">
          <p className={micro}>{OLD_WAY.oldLabel}</p>
          <ul className="mt-5 space-y-4">
            {OLD_WAY.old.map((l) => (
              <li key={l} className="flex items-start gap-3 text-[16px] leading-snug text-muted-foreground sm:text-[17px]">
                <X className="mt-1 h-4 w-4 shrink-0 text-muted-foreground/70" aria-hidden />
                <span className="line-through decoration-muted-foreground/50">{l}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-3xl bg-card p-6 shadow-lift sm:p-8">
          <p className={`${micro} text-foreground`}>{OLD_WAY.newLabel}</p>
          <ul className="mt-5 space-y-4">
            {OLD_WAY.now.map((l) => (
              <li key={l} className="flex items-start gap-3 text-[16px] font-semibold leading-snug sm:text-[17px]">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground" aria-hidden>
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                {l}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="mt-10 max-w-[42rem] font-display text-[22px] leading-[1.3] sm:text-[26px]">
        <span className="text-muted-foreground">{lead}: </span>
        {rest}
      </p>
    </section>
  );
}

/**
 * The new kid, saying so, on a dark warm band that runs edge to edge: the one place the
 * page changes colour, because it's the one place we talk about ourselves.
 */
export function NewKid() {
  return (
    <section aria-labelledby="newkid" className="bg-foreground text-background">
      <div className="relative mx-auto max-w-6xl px-5 py-16 sm:px-6 lg:py-24">
        {/* A sticker, not a badge: slightly crooked, as if pressed on by hand. */}
        <span
          aria-hidden
          className="absolute right-5 top-10 grid h-24 w-24 rotate-[-10deg] place-items-center rounded-full bg-accent text-center font-display text-[14px] font-medium leading-tight text-accent-foreground shadow-lift outline-dashed outline-2 outline-offset-4 outline-accent/60 sm:right-8 sm:top-16 sm:h-32 sm:w-32 sm:text-[18px]"
        >
          <span className="whitespace-pre-line px-3">{NEW_KID.stamp}</span>
        </span>
        <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-background/60">{NEW_KID.eyebrow}</p>
        <h2 id="newkid" className={`${h2} mt-3 pr-28 sm:pr-40`}>
          {NEW_KID.title} <span className="block text-background/55">{NEW_KID.turn}</span>
        </h2>
        <ul className="mt-10 grid gap-3 sm:grid-cols-2 sm:gap-4">
          {NEW_KID.promises.map((p, i) => (
            <li key={p.title} className="rounded-3xl border border-background/15 p-6 sm:p-7">
              <span className="font-display text-[15px] tabular-nums text-accent">0{i + 1}</span>
              <p className="mt-2 font-display text-[24px] font-medium leading-tight">{p.title}</p>
              <p className="mt-2 text-[16px] leading-[1.45] text-background/70">{p.line}</p>
            </li>
          ))}
        </ul>
        <a
          href={`mailto:${NEW_KID.email}`}
          className="mt-8 inline-flex min-h-[48px] items-center gap-2 rounded-full bg-background/10 px-5 text-[15px] font-semibold transition-smooth hover:bg-background/20"
        >
          <Mail className="h-4 w-4" aria-hidden /> {NEW_KID.ask}
        </a>
      </div>
    </section>
  );
}

/** The doubts, answered: big questions, one tap each. */
export function Doubts({ onOpen }: { onOpen: (q: string) => void }) {
  return (
    <section aria-labelledby="doubts" className="grid gap-6 lg:grid-cols-[1fr_2fr] lg:gap-20">
      <h2 id="doubts" className={h2}>
        Fair questions
      </h2>
      <div className="divide-y divide-border border-y border-border">
        {FAQ.map((f) => (
          <details key={f.q} className="group" onToggle={(e) => (e.currentTarget as HTMLDetailsElement).open && onOpen(f.q)}>
            <summary className="flex min-h-[64px] cursor-pointer list-none items-center justify-between gap-4 py-5 font-display text-[20px] font-medium leading-snug sm:text-[23px] [&::-webkit-details-marker]:hidden">
              {f.q}
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-border transition-transform duration-200 ease-out group-open:rotate-45" aria-hidden>
                <Plus className="h-4 w-4" />
              </span>
            </summary>
            <p className="max-w-[40rem] pb-6 text-[16px] leading-[1.5] text-muted-foreground">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

/** Two prices, nothing hidden: the home's history, and the whole project. */
export function Prices({ onHome, onProject }: { onHome: () => void; onProject: () => void }) {
  return (
    <section aria-labelledby="price">
      <h2 id="price" className={h2}>
        Two prices. <span className="text-muted-foreground">That's all of them.</span>
      </h2>
      <div className="mt-8 grid gap-3 md:mt-10 md:grid-cols-2 md:gap-4">
        <PriceCard amount={HOME_PRICE} title={PRICE_HOME.title} line={PRICE_HOME.line} includes={PRICE_HOME.includes} button={PRICE_HOME.button} onGo={onHome} />
        <PriceCard amount={PRICE.amount} title={PRICE.title} line={PRICE.line} includes={PRICE.includes} button={PRICE.button} onGo={onProject} note={CONCIERGE.guarantee} lifted />
      </div>
    </section>
  );
}

function PriceCard(p: { amount: string; title: string; line: string; includes: readonly string[]; button: string; onGo: () => void; note?: string; lifted?: boolean }) {
  return (
    <div className={`flex flex-col rounded-3xl bg-card p-6 sm:p-8 ${p.lifted ? "shadow-lift" : "border border-border"}`}>
      <p className={micro}>{p.title}</p>
      {/* The price may go past the 26px cap (docs/design-values.md). */}
      <p className="mt-3 font-display text-[56px] font-semibold leading-none tracking-[-0.03em] tabular-nums">{p.amount}</p>
      <p className="mt-3 text-[16px] leading-snug text-muted-foreground">{p.line}</p>
      <ul className="mt-6 flex-1 space-y-2.5 border-t border-border pt-6">
        {p.includes.map((line) => (
          <li key={line} className="flex items-start gap-3 text-[15px] leading-snug">
            <Check className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden />
            {line}
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={p.onGo}
        className={`mt-7 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl px-6 text-[16px] font-semibold transition-smooth ${
          p.lifted ? "bg-foreground text-background hover:bg-foreground/90" : "border border-foreground hover:bg-foreground hover:text-background"
        }`}
      >
        {p.button} <ArrowRight className="h-4 w-4" />
      </button>
      {p.note && <p className="mt-3 text-[14px] leading-snug text-muted-foreground">{p.note}</p>}
    </div>
  );
}
