// The homepage's sections under the hero (src/pages/Index.tsx). Words live in
// src/lib/homeCopy.ts, checked by homeCopy.test.ts. Paper canvas, white cards, a serif
// for headlines, hairlines, amber used rarely (docs/design-values.md).
//
// The page discloses itself a step at a time (docs/homepage.md, "Eleventh pass"):
//   HistoryStep  The proof: what your home's story looks like, a preview, a sample.
//   OldWay       Why it's different: guessing, crossed out, beside knowing.
//   Later        Everything past the house, one short list. Hiring ($49) opens in place
//                into one made-up kitchen in four steps and the price; the rest are free doors.
//   NewKid       Who we are, and what we promise.
//   Doubts       Fair questions.
import type { ReactNode } from "react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, ChevronDown, Copy, Image as ImageIcon, Mail, Plus, X } from "lucide-react";
import { quoteVerdict } from "../../../supabase/functions/_shared/quoteVerdict";
import { BID_EXAMPLE, EXAMPLE, FAQ, HISTORY, HOW, LATER, NEW_KID, OLD_WAY, PRICE, SCOPE_EXAMPLE, STEPS, WHY } from "@/lib/homeCopy";
import { HOME_PRICE } from "@/lib/billing";
import { CONCIERGE } from "../../../supabase/functions/_shared/concierge";

const h2 = "text-balance font-display text-[32px] font-medium leading-[1.06] tracking-[-0.02em] sm:text-[44px]";
const micro = "text-[12px] font-semibold uppercase tracking-[0.12em] text-muted-foreground";

/**
 * The proof, right under the hero: three plain lines, and a made-up preview drawn like the
 * real page (over a photo, so it feels like paper on a table). No new choices here: the
 * one action is still the address box, so the button only takes them back to it.
 */
export function HistoryStep({ onTry, onSample }: { onTry: () => void; onSample: () => void }) {
  const { preview } = HISTORY;
  return (
    <section aria-labelledby="history" className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-16">
      <div>
        <p className={micro}>{HISTORY.eyebrow}</p>
        <h2 id="history" className={`${h2} mt-3`}>
          {HISTORY.title} <span className="text-muted-foreground">{HISTORY.turn}</span>
        </h2>
        <ul className="mt-8 space-y-3.5">
          {HISTORY.points.map((pt) => (
            <li key={pt} className="flex items-start gap-3 text-[17px] leading-snug">
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground" aria-hidden>
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
              </span>
              {pt}
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button
            type="button"
            onClick={onTry}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-foreground px-5 text-[15px] font-semibold transition-smooth hover:bg-foreground hover:text-background"
          >
            {HISTORY.tryIt} <ArrowRight className="h-4 w-4" />
          </button>
          <Link to="/house/history/sample" onClick={onSample} className="min-h-[44px] content-center text-[15px] font-semibold underline decoration-border underline-offset-[5px] transition-smooth hover:decoration-foreground">
            {HISTORY.sample}
          </Link>
        </div>
      </div>

      {/* The preview: three permits on screen, the rest in the PDF, exactly like the real page. */}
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
    </section>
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

/**
 * Hiring, opened from the list: the founder's headline over one made-up kitchen in four
 * steps (a 2×2 storyboard from md up, cards you swipe on a phone), then the $49 with what
 * it includes folded under one line.
 */
function ProjectStory({ onStart }: { onStart: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="pb-2 pt-2">
      <p className="font-display text-[24px] font-medium leading-tight sm:text-[30px]">
        {HOW.title} <span className="text-muted-foreground">{HOW.turn}</span>
      </p>
      <p className="mt-2 text-[15px] text-muted-foreground">{HOW.note}</p>
      <ol className="-mx-5 mt-8 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] md:mx-0 md:mt-10 md:grid md:snap-none md:grid-cols-2 md:gap-x-10 md:gap-y-14 md:overflow-visible md:px-0 md:pb-0 lg:gap-x-16">
        {STEPS.map((s, i) => (
          <li key={s.title} className="w-[84%] shrink-0 snap-start md:w-auto">
            <div className="flex gap-3.5">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-accent bg-background text-[14px] font-semibold tabular-nums">{i + 1}</span>
              <div>
                <p className="pt-0.5 font-display text-[21px] font-medium leading-snug sm:text-[22px]">{s.title}</p>
                <p className="mt-1 max-w-[28rem] text-[15px] leading-[1.45] text-muted-foreground">{s.line}</p>
              </div>
            </div>
            <div className="mt-4 w-full max-w-[28rem] md:mt-5 md:pl-12">
              <StepPicture step={i} />
            </div>
          </li>
        ))}
      </ol>

      {/* The $49, in one line and one button; what it includes, a tap away. */}
      <div className="mt-10 rounded-3xl bg-card p-6 shadow-lift sm:p-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-display text-[40px] font-semibold leading-none tracking-[-0.03em] tabular-nums">{PRICE.amount}</p>
            <p className="mt-2 text-[16px] leading-snug">{PRICE.line}</p>
            <p className="mt-0.5 text-[14px] text-muted-foreground">{PRICE.when}</p>
          </div>
          <button
            type="button"
            onClick={onStart}
            className="inline-flex min-h-[52px] shrink-0 items-center justify-center gap-2 rounded-full bg-foreground px-6 text-[16px] font-semibold text-background transition-smooth hover:bg-foreground/90"
          >
            {PRICE.button} <ArrowRight className="h-4 w-4" />
          </button>
        </div>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="mt-5 flex min-h-[44px] w-full items-center justify-between border-t border-border pt-4 text-[15px] font-semibold"
        >
          {PRICE.more}
          <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${open ? "rotate-180" : ""}`} aria-hidden />
        </button>
        {open && (
          <ul className="mt-3 grid gap-2.5 md:grid-cols-2 md:gap-x-10">
            {PRICE.includes.map((line) => (
              <li key={line} className="flex items-start gap-3 text-[15px] leading-snug">
                <Check className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden />
                {line}
              </li>
            ))}
          </ul>
        )}
        {CONCIERGE.guarantee && <p className="mt-4 text-[14px] leading-snug text-muted-foreground">{CONCIERGE.guarantee}</p>}
      </div>

    </div>
  );
}

/**
 * Everything past the house, one short list. Each row says what it is and what it costs;
 * hiring opens in place, the free ones go straight to their tool. Nothing here asks for
 * attention until they're looking for it.
 */
export function Later({ onStart, onOpen }: { onStart: () => void; onOpen: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <section aria-labelledby="later">
      <h2 id="later" className={h2}>
        {LATER.title}
      </h2>
      <p className="mt-3 text-[17px] leading-[1.45] text-muted-foreground sm:text-[18px]">{LATER.turn}</p>
      <ul className="mt-8 divide-y divide-border border-y border-border">
        {LATER.items.map((it) => {
          const row = (
            <>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-[20px] font-medium leading-snug sm:text-[23px]">{it.label}</span>
                <span className="mt-0.5 block text-[15px] leading-snug text-muted-foreground">{it.line}</span>
              </span>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-semibold ${it.href ? "bg-sage/10 text-sage" : "bg-accent/15"}`}>{it.tag}</span>
            </>
          );
          return (
            <li key={it.id}>
              {it.href ? (
                <Link to={it.href} onClick={() => onOpen(it.id)} className="group flex min-h-[72px] items-center gap-4 py-5">
                  {row}
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
              ) : (
                <>
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => {
                      if (!open) onOpen(it.id);
                      setOpen((o) => !o);
                    }}
                    className="flex min-h-[72px] w-full items-center gap-4 py-5 text-left"
                  >
                    {row}
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-border transition-transform duration-200" style={{ transform: open ? "rotate(45deg)" : undefined }} aria-hidden>
                      <Plus className="h-4 w-4" />
                    </span>
                  </button>
                  {open && <ProjectStory onStart={onStart} />}
                </>
              )}
            </li>
          );
        })}
      </ul>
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
