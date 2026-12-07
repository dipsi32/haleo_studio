// What $49 looks like, as a story you can watch without sound (docs/concierge.md).
//
// Two neighbors, same street, same kitchen. Mike asks around: forty replies,
// three quotes that each guessed at a different job (no shared scope), then a
// permit correction nobody told him about, and week 14 with no start. John
// gets his three in seconds, then hands Haleo the rest: we read his photos
// into one scope, set up visits, review each bid, give him his home's history
// and the one thing to deal with first, and tell him the day the city moves
// his permit. Every stage is a small copy of the real screen it stands for
// (CrewCard, TakeItFromHere, SharperQuotes' read, the quote review, the
// history card, the permit alert), so what they watch is what they'll get.
//
// Silent on purpose: most people watch on a phone with the sound off. One
// caption per beat carries the feeling; the stage shows the proof, in Haleo's
// own screens. No real people or businesses. One clock (t, seconds) drives everything, like TwoWays. Plays
// when it comes into view; Replay at the end. Reduced motion gets the story as
// a plain list.
import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { AlertCircle, Bell, CalendarCheck, Camera, Check, Download, FileText, Hourglass, RotateCcw, Sparkles } from "lucide-react";
import { Dot, SourceBadge } from "@/components/quote/QuoteBits";
import { OFFER } from "../../../supabase/functions/_shared/concierge";
import { track } from "@/lib/analytics";

type Beat = { key: string; from: number; to: number; who: "mike" | "john" | "both"; lead: string; turn: string };

/** The story, in order. Each caption is one line in charcoal and its quieter turn in grey. */
const BEATS: Beat[] = [
  { key: "ask", from: 0, to: 4, who: "mike", lead: "This is Mike. He's redoing his kitchen.", turn: "So he asked around." },
  { key: "quotes", from: 4, to: 8, who: "mike", lead: "Three quotes, three numbers.", turn: "Each one guessed at a different job." },
  { key: "permit", from: 8, to: 13, who: "mike", lead: "The city asked Mike for one correction.", turn: "Nobody told him." },
  { key: "stuck", from: 13, to: 16, who: "mike", lead: "Week 14.", turn: "Still no start." },
  { key: "fit", from: 16, to: 19.5, who: "john", lead: "This is John. Same street, same kitchen.", turn: "His three that fit, in seconds." },
  { key: "hand", from: 19.5, to: 22.5, who: "john", lead: "Then he handed Haleo the rest.", turn: "For $49." },
  { key: "brief", from: 22.5, to: 27.5, who: "john", lead: "We read his photos into one scope.", turn: "All three quoted the same job." },
  { key: "visits", from: 27.5, to: 31, who: "john", lead: "We set up the site visits.", turn: "When he was free." },
  { key: "bid", from: 31, to: 36, who: "john", lead: "Each bid, read the day it came in.", turn: "What's in, what's missing, what to ask." },
  { key: "history", from: 36, to: 40.5, who: "john", lead: "His home's whole history, in one place.", turn: "And the one thing to deal with first." },
  { key: "watch", from: 40.5, to: 45.5, who: "john", lead: "The city moved his permit.", turn: "John knew that day." },
  { key: "end", from: 45.5, to: 50, who: "both", lead: "Mike is still waiting.", turn: "John is building." },
];
const END = 50;
const FADE = 0.35;

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const at = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
/** Fade and lift in, from local time a. */
const pop = (lt: number, a: number) => `transition-all duration-300 ease-out ${lt >= a ? "translate-y-0 opacity-100" : "translate-y-1.5 opacity-0"}`;

const card = "rounded-2xl border border-border bg-card";
const small = "text-[12px] leading-snug text-muted-foreground";

/** One scene's picture, given its local time in seconds. */
function Stage({ beat, lt }: { beat: string; lt: number }) {
  switch (beat) {
    case "ask": {
      const replies = Math.round(40 * at(lt, 0.4, 2.6));
      return (
        <div className="space-y-2.5">
          <div className={`${card} p-3.5`}>
            <p className={small}>Mike · Willow St</p>
            <p className="mt-1 text-[16px] font-semibold leading-snug">“Anyone know a good kitchen contractor?”</p>
            <p className="mt-1 text-[13px] tabular-nums text-muted-foreground">{replies} replies</p>
          </div>
          {["DM me", "My cousin does this", "Avoid the guy we used", "Following"].map((r, i) => (
            <p key={r} className={`ml-4 w-fit rounded-xl border border-border bg-card px-3 py-1 text-[13px] text-foreground/75 ${pop(lt, 0.6 + i * 0.45)}`}>
              {r}
            </p>
          ))}
        </div>
      );
    }
    case "quotes":
      return (
        <div className="space-y-2.5">
          {[
            { n: "$18,400", s: "Priced: new cabinets only" },
            { n: "$41,000", s: "Priced: gut it, move the sink" },
            { n: "$26,900", s: "Priced: unclear, no permit" },
          ].map((q, i) => (
            <div key={q.n} className={`${card} flex items-baseline justify-between gap-3 p-3.5 ${pop(lt, 0.3 + i * 0.6)}`}>
              <span className="font-display text-[24px] font-semibold tabular-nums tracking-[-0.02em]">{q.n}</span>
              <span className="text-right text-[13px] text-muted-foreground">{q.s}</span>
            </div>
          ))}
          <p className={`flex items-center gap-1.5 text-[14px] font-semibold text-danger ${pop(lt, 2.4)}`}>
            <AlertCircle className="h-4 w-4" /> Nobody had the same picture of his kitchen.
          </p>
        </div>
      );
    case "permit": {
      const day = 1 + Math.round(22 * at(lt, 0.6, 3.6));
      return (
        <div className={`${card} p-4`}>
          <p className={small}>City of San José · Kitchen remodel permit</p>
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-danger-bg px-2.5 py-1 text-[13px] font-semibold text-danger">
            <AlertCircle className="h-3.5 w-3.5" /> Corrections requested
          </p>
          <p className="mt-4 text-[13px] text-muted-foreground">Waiting on Mike for</p>
          <p className={`font-display text-[48px] font-semibold leading-none tabular-nums tracking-[-0.03em] ${day >= 20 ? "text-danger" : ""}`}>
            {day} day{day === 1 ? "" : "s"}
          </p>
          <p className={`mt-3 text-[14px] font-semibold ${pop(lt, 3.4)}`}>No email. No call. Just a status on a city website.</p>
        </div>
      );
    }
    case "stuck":
      return (
        <div className={`${card} p-4`}>
          <p className={small}>Since Mike first asked around</p>
          <div className="mt-3 grid grid-cols-7 gap-1.5">
            {Array.from({ length: 14 }, (_, i) => (
              <span key={i} className={`h-7 rounded-md transition-colors duration-200 ${lt >= 0.15 + i * 0.12 ? (i >= 9 ? "bg-danger/70" : "bg-foreground/25") : "bg-secondary"}`} />
            ))}
          </div>
          <p className={`mt-4 flex items-center gap-2 text-[15px] font-semibold ${pop(lt, 2)}`}>
            <Hourglass className="h-4 w-4 text-danger" /> 14 weeks. No contractor on site.
          </p>
        </div>
      );
    case "fit":
      return (
        <div className="space-y-2">
          <div className={`rounded-2xl border-2 border-foreground/70 bg-background p-3.5 shadow-soft ${pop(lt, 0.2)}`}>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-accent-soft-foreground">Start here</p>
            <p className="mt-0.5 font-display text-[19px] font-semibold leading-tight">Your first pick</p>
            <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-sage-soft px-2.5 py-0.5 text-[12px] font-semibold">
              <Check className="h-3 w-3 text-sage" strokeWidth={2.5} /> Did a kitchen on your street
            </p>
            <ul className="mt-2 divide-y divide-border/60 rounded-xl border border-border/70 text-[12px]">
              {[
                { q: "Have they done this kind of job?", a: "12 kitchens in your ZIP" },
                { q: "Does their work pass inspection?", a: "11 of 12 signed off" },
              ].map((r, i) => (
                <li key={r.q} className={`flex items-start gap-2 px-2.5 py-1.5 ${pop(lt, 0.8 + i * 0.35)}`}>
                  <Check className="mt-0.5 h-3 w-3 shrink-0 text-sage" strokeWidth={2.5} />
                  <span className="min-w-0 flex-1 text-muted-foreground">{r.q}</span>
                  <span className="shrink-0 font-semibold">{r.a}</span>
                </li>
              ))}
            </ul>
          </div>
          {["Your second pick", "Your third pick"].map((n, i) => (
            <div key={n} className={`${card} flex items-center justify-between px-3.5 py-2.5 ${pop(lt, 2.1 + i * 0.3)}`}>
              <span className="text-[15px] font-semibold">{n}</span>
              <span className="text-[12px] text-muted-foreground">{i ? "Kitchens in your ZIP" : "Kitchen 4 blocks over"}</span>
            </div>
          ))}
        </div>
      );
    case "hand":
      return (
        <div className={`${card} p-4`}>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">$49 · San José homes</p>
          <ol className="mt-2 border-t border-border">
            {OFFER.map((o, i) => (
              <li key={o.title} className={`flex items-center gap-2.5 border-b border-border py-2 ${pop(lt, 0.3 + i * 0.35)}`}>
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent/10 text-[11px] font-semibold text-accent">{i + 1}</span>
                <span className="text-[14px] font-semibold">{o.title}</span>
              </li>
            ))}
          </ol>
          <p className={`mt-3 w-full rounded-full bg-foreground py-2 text-center text-[14px] font-semibold text-background ${pop(lt, 2.3)}`}>Take it off my hands · $49</p>
        </div>
      );
    case "brief": {
      const sent = lt >= 3.3;
      return (
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map((i) => (
              <span key={i} className={`grid h-12 place-items-center rounded-xl bg-gradient-to-br from-secondary to-foreground/10 ${pop(lt, 0.1 + i * 0.2)}`}>
                <Camera className="h-4 w-4 text-foreground/40" />
              </span>
            ))}
          </div>
          <div className={`${card} p-3.5 ${pop(lt, 0.8)}`}>
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-accent-soft-foreground">
              <Sparkles className="h-3 w-3" /> Haleo's read · from your photos
            </p>
            <p className="mt-1.5 font-display text-[17px] leading-snug">A 1960s galley kitchen, about 150 sq ft.</p>
            <ul className="mt-2 space-y-1.5 text-[13px] leading-snug">
              {[
                { t: "Original cabinets.", n: "Replacing, not refacing." },
                { t: "Gas range on the back wall.", n: "Can stay where it is." },
              ].map((r, i) => (
                <li key={r.t} className={`flex items-start gap-2 ${pop(lt, 1.3 + i * 0.4)}`}>
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-secondary">
                    <Check className="h-3 w-3" strokeWidth={2.5} />
                  </span>
                  <span>
                    <span className="font-semibold">{r.t}</span> <span className="text-foreground/70">{r.n}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className={`mt-2 flex flex-wrap items-center gap-1.5 text-[13px] ${pop(lt, 2.3)}`}>
              Keep the window where it is?
              <span className="rounded-full bg-foreground px-2.5 py-0.5 text-[12px] font-semibold text-background">Yes</span>
            </p>
          </div>
          <p className={`flex items-center gap-1.5 text-[13px] font-semibold ${sent ? "opacity-100" : "opacity-0"} transition-opacity duration-300`}>
            <FileText className="h-4 w-4" /> One scope, sent to all three
            {[0, 1, 2].map((i) => (
              <Check key={i} className={`h-3.5 w-3.5 text-sage transition-opacity duration-200 ${lt >= 3.5 + i * 0.25 ? "opacity-100" : "opacity-0"}`} strokeWidth={3} />
            ))}
          </p>
        </div>
      );
    }
    case "visits":
      return (
        <div className="space-y-2">
          {[
            { n: "Your first pick", w: "Tue 5:30 pm" },
            { n: "Your second pick", w: "Thu 8:00 am" },
            { n: "Your third pick", w: "Sat 10:00 am" },
          ].map((v, i) => (
            <div key={v.n} className={`${card} flex items-center justify-between gap-3 p-3.5 ${pop(lt, 0.3 + i * 0.55)}`}>
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold">{v.n}</span>
                <span className="block text-[13px] text-muted-foreground">{v.w}</span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold text-sage">
                <CalendarCheck className="h-4 w-4" /> Booked
              </span>
            </div>
          ))}
        </div>
      );
    case "bid":
      return (
        <div className={`${card} p-4`}>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Quote review · Your first pick</p>
          <p className="mt-1.5 font-display text-[21px] font-semibold leading-[1.15]">
            Mostly clear. <span className="text-muted-foreground">Ask about 2 things first.</span>
          </p>
          <p className={`mt-1.5 text-[13px] leading-snug text-muted-foreground ${pop(lt, 0.6)}`}>
            <SourceBadge source="ours" className="mr-1.5 text-[11px]" />
            The price, $34,800, is in the usual range for similar jobs.
          </p>
          <div className="mt-2.5 divide-y divide-border overflow-hidden rounded-xl border border-border">
            {[
              { t: "What to sort out (2)", s: "Permit fees not listed · Panel work excluded", tone: "watch" as const },
              { t: "What checks out (4)", s: "Cabinets and install · Demo and haul-away", tone: "good" as const },
              { t: "License", s: "Active", tone: "good" as const, b: "record" as const },
            ].map((r, i) => (
              <div key={r.t} className={`flex items-start gap-2.5 px-3 py-2 ${pop(lt, 1.1 + i * 0.5)}`}>
                <Dot tone={r.tone} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-semibold">{r.t}</span>
                  <span className="block truncate text-[12px] text-muted-foreground">{r.s}</span>
                </span>
                {r.b && <SourceBadge source={r.b} className="text-[11px]" />}
              </div>
            ))}
          </div>
        </div>
      );
    case "history":
      return (
        <div className="overflow-hidden rounded-2xl bg-foreground p-4 text-background">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-accent">Your home's history · Willow St</p>
          <p className="mt-1 text-[18px] font-semibold leading-[1.2]">
            14 permits since 1960.
            <span className={`block text-[#F2876B] ${pop(lt, 0.5)}`}>One never got a final sign-off.</span>
          </p>
          <ul className="mt-2 border-t border-background/15 text-[13px]">
            {[
              { y: "2009", w: "Water heater", ok: false },
              { y: "1987", w: "Reroof", ok: true },
              { y: "1960", w: "New house", ok: true },
            ].map((r, i) => (
              <li key={r.y} className={`flex items-center justify-between gap-2 border-b border-background/15 py-1.5 ${pop(lt, 0.8 + i * 0.3)}`}>
                <span>
                  <span className="font-semibold tabular-nums">{r.y}</span>
                  <span className="text-background/50"> · </span>
                  {r.w}
                </span>
                {r.ok ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-[#7CC79B]">
                    <Check className="h-3.5 w-3.5" strokeWidth={2.5} /> Signed off
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-semibold text-accent">
                    <AlertCircle className="h-3.5 w-3.5" strokeWidth={2.5} /> No final sign-off
                  </span>
                )}
              </li>
            ))}
          </ul>
          <p className={`mt-2.5 text-[13px] leading-snug ${pop(lt, 2)}`}>
            <span className="mr-1.5 rounded-full border border-amber-400/40 bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-700">Our read</span>
            Close out the 2009 permit first. The inspector for the kitchen may ask about it.
          </p>
          <p className={`mt-2.5 flex items-center justify-center gap-1.5 rounded-xl bg-accent py-2 text-[13px] font-semibold text-foreground ${pop(lt, 2.9)}`}>
            <Download className="h-3.5 w-3.5" /> Every permit and inspection note · PDF
          </p>
        </div>
      );
    case "watch":
      return (
        <div className="space-y-2.5">
          {[
            { a: 0.3, when: "Day 2", t: "Your permit: Corrections requested", s: "The city wants changes to the plans. Ask your contractor to respond this week." },
            { a: 2.4, when: "Day 11", t: "Your permit: Issued", s: "Work can start. Your contractor books the first inspection." },
          ].map((n) => (
            <div key={n.when} className={`${card} p-3.5 shadow-soft ${pop(lt, n.a)}`}>
              <p className="flex items-center justify-between text-[12px] text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                  <Bell className="h-3.5 w-3.5" /> Haleo
                  <SourceBadge source="record" className="text-[11px]" />
                </span>
                {n.when}
              </p>
              <p className="mt-1 text-[15px] font-semibold">{n.t}</p>
              <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">{n.s}</p>
            </div>
          ))}
          <p className={`text-[13px] text-muted-foreground ${pop(lt, 3.6)}`}>Mike found his on the city website, on day 23.</p>
        </div>
      );
    default:
      return (
        <div className="grid grid-cols-2 gap-2">
          <div className={`${card} p-3.5 ${pop(lt, 0.2)}`}>
            <p className={small}>Mike · week 14</p>
            <p className="mt-2 flex items-center gap-1.5 text-[15px] font-semibold text-muted-foreground">
              <Hourglass className="h-4 w-4" /> Still waiting
            </p>
          </div>
          <div className={`rounded-2xl border border-foreground bg-card p-3.5 shadow-lift ${pop(lt, 0.8)}`}>
            <p className={small}>John · week 14</p>
            <p className="mt-2 flex items-center gap-1.5 text-[15px] font-semibold">
              <Check className="h-4 w-4 text-sage" strokeWidth={2.5} /> Cabinets going in
            </p>
          </div>
          <p className={`col-span-2 mt-3 text-center font-display text-[22px] font-semibold leading-tight tracking-[-0.01em] ${pop(lt, 1.8)}`}>
            $49. <span className="text-muted-foreground">We take it from here.</span>
          </p>
        </div>
      );
  }
}

export default function PremiumStory({ from = "find", className = "" }: { from?: "find" | "home"; className?: string }) {
  const still = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.5 });
  const [t, setT] = useState(0);
  const [run, setRun] = useState(0); // bumps on Replay

  useEffect(() => {
    if (still || !seen) return;
    track(run ? "premium_story_replayed" : "premium_story_started", { from });
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const s = (now - t0) / 1000;
      setT(Math.min(s, END));
      if (s < END) raf = requestAnimationFrame(tick);
      else track("premium_story_finished", { from, replays: run });
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen, still, run, from]);

  const label = `What $49 looks like. ${BEATS.map((b) => `${b.lead} ${b.turn}`).join(" ")} Mike and John are an illustration.`;

  if (still)
    return (
      <figure ref={ref} aria-label={label} className={`rounded-3xl bg-secondary p-4 ${className}`}>
        <ol className="space-y-2">
          {BEATS.map((b) => (
            <li key={b.key} className="text-[15px] leading-snug">
              <span className="font-semibold">{b.lead}</span> <span className="text-muted-foreground">{b.turn}</span>
            </li>
          ))}
        </ol>
      </figure>
    );

  const i = Math.max(0, BEATS.findIndex((b) => t >= b.from && t < b.to));
  const beat = t >= END ? BEATS[BEATS.length - 1] : BEATS[i];
  const lt = t - beat.from;
  // Fade each beat in and out on the same clock.
  const vis = t >= END ? 1 : Math.min(at(t, beat.from, beat.from + FADE), 1 - at(t, beat.to - FADE, beat.to));
  const mikeDone = at(t, 0, BEATS[4].from);
  const johnDone = at(t, BEATS[4].from, END);

  return (
    <figure ref={ref} aria-label={label} className={`w-full rounded-3xl bg-secondary p-3 sm:p-4 ${className}`}>
      <div aria-hidden>
        {/* Two chapters, like a story you tap through: whose it is, and how far along. */}
        <div className="grid grid-cols-2 gap-2">
          {[
            { k: "Mike, asking around", p: mikeDone, on: beat.who === "mike" },
            { k: "John, with Haleo", p: johnDone, on: beat.who !== "mike" },
          ].map((c) => (
            <div key={c.k}>
              <div className="h-1 overflow-hidden rounded-full bg-foreground/10">
                <div className="h-full rounded-full bg-foreground/70" style={{ width: `${c.p * 100}%` }} />
              </div>
              <p className={`mt-1.5 text-[12px] font-semibold uppercase tracking-[0.08em] ${c.on ? "text-foreground" : "text-muted-foreground"}`}>{c.k}</p>
            </div>
          ))}
        </div>

        {/* The caption carries the feeling. */}
        <p className="mt-3 min-h-[3.4em] font-display text-[20px] font-semibold leading-[1.2] tracking-[-0.01em] sm:text-[22px]" style={{ opacity: vis }}>
          {beat.lead} <span className="text-muted-foreground">{beat.turn}</span>
        </p>

        {/* The stage shows the proof. Fixed height, so nothing jumps. */}
        <div className="relative mt-3 h-[320px] overflow-hidden">
          <div key={`${beat.key}-${run}`} style={{ opacity: vis }}>
            <Stage beat={beat.key} lt={lt} />
          </div>
        </div>
      </div>

      <figcaption className="mt-2 flex items-center justify-between gap-3 px-1 text-[12px] text-muted-foreground">
        <span>Mike and John are an illustration.</span>
        {t >= END && (
          <button
            type="button"
            onClick={() => {
              setT(0);
              setRun((r) => r + 1);
            }}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-2 font-semibold text-foreground hover:underline"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Watch again
          </button>
        )}
      </figcaption>
    </figure>
  );
}
