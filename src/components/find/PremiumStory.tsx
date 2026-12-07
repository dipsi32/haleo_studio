// What $49 looks like, as a story you can watch without sound (docs/concierge.md).
//
// Two neighbors, same street, same kitchen. Mike asks around: forty replies,
// three quotes for three different kitchens, then a permit correction nobody
// told him about, and week 14 with no start. John gets his best fit 3 in
// seconds, then hands Haleo the rest: his photos become one brief, we set up
// visits, read each bid with him, pull his home's history and the one thing to
// fix, and tell him the day the city moves his permit.
//
// Silent on purpose: most people watch on a phone with the sound off. One
// caption per beat carries the feeling; the stage shows the proof, in Haleo's
// own screens. No real people or businesses. One clock (t, seconds) drives everything, like TwoWays. Plays
// when it comes into view; Replay at the end. Reduced motion gets the story as
// a plain list.
import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { AlertCircle, Bell, CalendarCheck, Camera, Check, FileText, Hourglass, RotateCcw } from "lucide-react";
import { track } from "@/lib/analytics";

type Beat = { key: string; from: number; to: number; who: "mike" | "john" | "both"; lead: string; turn: string };

/** The story, in order. Each caption is one line in charcoal and its quieter turn in grey. */
const BEATS: Beat[] = [
  { key: "ask", from: 0, to: 4, who: "mike", lead: "This is Mike. He's redoing his kitchen.", turn: "So he asked around." },
  { key: "quotes", from: 4, to: 8, who: "mike", lead: "Three quotes.", turn: "For three different kitchens." },
  { key: "permit", from: 8, to: 13, who: "mike", lead: "The city asked Mike for one correction.", turn: "Nobody told him." },
  { key: "stuck", from: 13, to: 16, who: "mike", lead: "Week 14.", turn: "Still no start." },
  { key: "fit", from: 16, to: 19.5, who: "john", lead: "This is John. Same street, same kitchen.", turn: "His best fit 3, in seconds." },
  { key: "hand", from: 19.5, to: 22.5, who: "john", lead: "Then he handed Haleo the rest.", turn: "For $49." },
  { key: "brief", from: 22.5, to: 27.5, who: "john", lead: "His photos became one clear brief.", turn: "All three quoted the same job." },
  { key: "visits", from: 27.5, to: 31, who: "john", lead: "We set up the site visits.", turn: "When he was free." },
  { key: "bid", from: 31, to: 36, who: "john", lead: "Every bid, read with him.", turn: "What's in. What's missing. What to ask." },
  { key: "history", from: 36, to: 40.5, who: "john", lead: "His home's whole history, pulled.", turn: "And the one thing to fix first." },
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
            { n: "$18,400", s: "Cabinets only" },
            { n: "$41,000", s: "Full gut, new layout" },
            { n: "$26,900", s: "No permit listed" },
          ].map((q, i) => (
            <div key={q.n} className={`${card} flex items-baseline justify-between gap-3 p-3.5 ${pop(lt, 0.3 + i * 0.6)}`}>
              <span className="font-display text-[24px] font-semibold tabular-nums tracking-[-0.02em]">{q.n}</span>
              <span className="text-right text-[13px] text-muted-foreground">{q.s}</span>
            </div>
          ))}
          <p className={`flex items-center gap-1.5 text-[14px] font-semibold text-danger ${pop(lt, 2.4)}`}>
            <AlertCircle className="h-4 w-4" /> Not one of them priced the same job.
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
        <div className={`${card} p-4`}>
          {[
            { l: "Your address", v: "Willow St, San José", a: 0.2, b: 0.9 },
            { l: "Your project", v: "Redo the kitchen", a: 1, b: 1.6 },
          ].map((f) => (
            <div key={f.l} className="mb-2">
              <p className={small}>{f.l}</p>
              <p className="mt-0.5 flex h-8 items-center rounded-lg border border-border bg-background px-2.5 text-[14px] font-semibold">{f.v.slice(0, Math.round(f.v.length * at(lt, f.a, f.b)))}</p>
            </div>
          ))}
          <div className={`mt-3 border-t border-border pt-3 ${pop(lt, 1.9)}`}>
            <p className="text-[15px] font-semibold">Your best fit 3</p>
            {["Kitchen on your street", "Kitchen 4 blocks over", "Kitchen in your ZIP"].map((f, i) => (
              <p key={f} className={`mt-1.5 flex items-center gap-2 text-[13px] text-muted-foreground ${pop(lt, 2.1 + i * 0.2)}`}>
                <span className="grid h-5 w-5 place-items-center rounded-full bg-sage-soft">
                  <Check className="h-3 w-3 text-sage" strokeWidth={2.5} />
                </span>
                {f}
              </p>
            ))}
          </div>
        </div>
      );
    case "hand":
      return (
        <div className={`${card} p-4 text-center`}>
          <p className={small}>We take it from here</p>
          <p className="mt-1 font-display text-[52px] font-semibold leading-none tracking-[-0.03em]">$49</p>
          <div className="mt-4 flex flex-wrap justify-center gap-1.5">
            {["One clear brief", "Site visits", "Bids, read", "Home history", "Permit alerts"].map((c, i) => (
              <span key={c} className={`rounded-full border border-border px-3 py-1 text-[13px] font-semibold ${pop(lt, 0.5 + i * 0.3)}`}>
                {c}
              </span>
            ))}
          </div>
        </div>
      );
    case "brief": {
      const merged = lt >= 2.6;
      return (
        <div className="space-y-2.5">
          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map((i) => (
              <span key={i} className={`grid h-14 place-items-center rounded-xl bg-gradient-to-br from-secondary to-foreground/10 ${pop(lt, 0.1 + i * 0.25)}`}>
                <Camera className="h-4 w-4 text-foreground/40" />
              </span>
            ))}
          </div>
          {!merged ? (
            <div className="flex flex-wrap gap-1.5">
              {["1960s cabinets", "Window on the sink wall", "Gas range stays put", "Medium, 100–200 sq ft"].map((c, i) => (
                <span key={c} className={`rounded-full border border-border bg-card px-2.5 py-1 text-[12px] font-semibold ${pop(lt, 0.9 + i * 0.35)}`}>
                  {c}
                </span>
              ))}
            </div>
          ) : (
            <div className={`${card} p-3.5 ${pop(lt, 2.6)}`}>
              <p className="flex items-center gap-1.5 text-[14px] font-semibold">
                <FileText className="h-4 w-4" /> John's kitchen · the scope
              </p>
              <ul className="mt-2 space-y-1 text-[13px] text-foreground/80">
                <li>Keep: layout, window, gas line</li>
                <li>Replace: cabinets, counters, floor</li>
                <li>Size: medium, 100–200 sq ft · Start: spring</li>
              </ul>
              <p className={`mt-2.5 border-t border-border pt-2 text-[13px] font-semibold ${pop(lt, 3.4)}`}>The same brief, to all three.</p>
            </div>
          )}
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
          <p className={small}>Bid in · your first pick</p>
          <p className="font-display text-[32px] font-semibold leading-tight tabular-nums tracking-[-0.02em]">$34,800</p>
          <ul className="mt-2 space-y-1.5 text-[13px]">
            {[
              { ok: true, t: "Cabinets, counters and install" },
              { ok: true, t: "Demo and haul-away" },
              { ok: false, t: "Permit fees: not listed. Ask who pulls the permit." },
              { ok: false, t: "Electrical panel: excluded. Ask what it adds." },
            ].map((r, i) => (
              <li key={r.t} className={`flex items-start gap-2 ${pop(lt, 0.5 + i * 0.6)}`}>
                {r.ok ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-sage" strokeWidth={2.5} /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent-soft-foreground" />}
                <span className={r.ok ? "text-foreground/80" : "font-semibold"}>{r.t}</span>
              </li>
            ))}
          </ul>
        </div>
      );
    case "history":
      return (
        <div className={`${card} p-4`}>
          <p className={small}>John's home · 14 permits, back to 1960</p>
          <ul className="mt-2 border-t border-border text-[13px]">
            {[
              { y: "1960", w: "New house", ok: true },
              { y: "1987", w: "Reroof", ok: true },
              { y: "2009", w: "Water heater", ok: false },
            ].map((r, i) => (
              <li key={r.y} className={`flex items-center justify-between gap-2 border-b border-border py-2 ${!r.ok && lt >= 1.6 ? "-mx-2 rounded-lg bg-danger-bg px-2" : ""} ${pop(lt, 0.2 + i * 0.4)}`}>
                <span>
                  <span className="font-semibold tabular-nums">{r.y}</span> · {r.w}
                </span>
                {r.ok ? <span className="font-semibold text-sage">Signed off</span> : <span className="font-semibold text-danger">No final sign-off</span>}
              </li>
            ))}
          </ul>
          <p className={`mt-3 text-[13px] leading-snug ${pop(lt, 2.2)}`}>
            <span className="font-semibold">Fix first.</span> A new permit brings an inspector, who can ask for this to be closed out before the kitchen passes.{" "}
            <span className="text-muted-foreground">Our read</span>
          </p>
        </div>
      );
    case "watch":
      return (
        <div className="space-y-2.5">
          {[
            { a: 0.3, when: "Today", t: "Your permit needs one answer.", s: "The city asked for corrections on the plans. Your contractor needs to respond." },
            { a: 2.4, when: "9 days later", t: "Approved. You can start.", s: "Your contractor can schedule the first inspection." },
          ].map((n) => (
            <div key={n.when} className={`${card} p-3.5 shadow-soft ${pop(lt, n.a)}`}>
              <p className="flex items-center justify-between text-[12px] text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                  <Bell className="h-3.5 w-3.5" /> Haleo
                </span>
                {n.when}
              </p>
              <p className="mt-1 text-[15px] font-semibold">{n.t}</p>
              <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">{n.s}</p>
            </div>
          ))}
          <p className={`text-[13px] text-muted-foreground ${pop(lt, 3.6)}`}>Mike found out on day 23.</p>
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
        <div className="relative mt-3 h-[300px] overflow-hidden">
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
