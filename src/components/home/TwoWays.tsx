// The homepage picture: two neighbors hiring for the same kitchen.
// One asks around: a post with 67 replies, calls nobody returns, a visit that
// moves, three quotes that don't match, and on day 41 still not sure. The other
// uses Haleo: an address and a job in, the city's records read, the few who fit
// in seconds. Both play at once, so Haleo's lane is done while the other is
// still on day 4. That contrast is the message.
//
// One clock drives everything (t, in seconds), so the counters and the rows
// stay in step. Plays once, when it comes into view; reduced motion shows the
// end. An illustration, labelled as one: generic, no real names or numbers.
import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { Check, Loader2, MessageCircle, PhoneMissed, CalendarX, FileText, HelpCircle } from "lucide-react";

const END = 5.4;

/** Asking around: when each beat lands (t), and the day it happens. */
const SLOW = [
  { t: 0.3, day: 1, Icon: MessageCircle, text: "“Anyone know a good contractor?”", sub: (t: number) => `${Math.round(67 * clamp((t - 0.3) / 1.2))} replies` },
  { t: 1.6, day: 4, Icon: PhoneMissed, text: "Called 9. Two called back." },
  { t: 2.6, day: 15, Icon: CalendarX, text: "First site visit. Moved, again." },
  { t: 3.6, day: 32, Icon: FileText, text: "Quotes: $18k, $41k, $26k" },
  { t: 4.6, day: 41, Icon: HelpCircle, text: "Still not sure who to pick." },
];

/** With Haleo: the steps, and when each is done. */
const FAST = [
  { start: 0.3, done: 0.8, text: "Kitchen remodel, your address" },
  { start: 0.8, done: 1.5, text: "Read the city's permits near you" },
  { start: 1.5, done: 2.1, text: "Checked sign-offs and licenses" },
];
const FAST_DONE = 2.1;
const FIT = ["6 kitchen permits nearby", "Every one signed off", "Worked on your street"];

function clamp(x: number) {
  return Math.max(0, Math.min(1, x));
}

const dayAt = (t: number) => {
  if (t < SLOW[0].t) return 0;
  for (let i = SLOW.length - 1; i >= 0; i--) {
    if (t >= SLOW[i].t) {
      const next = SLOW[i + 1];
      if (!next) return SLOW[i].day;
      return Math.round(SLOW[i].day + (next.day - SLOW[i].day) * clamp((t - SLOW[i].t) / (next.t - SLOW[i].t)));
    }
  }
  return 0;
};
const secAt = (t: number) => Math.round(8 * clamp((t - 0.3) / (FAST_DONE - 0.3)));

const show = (on: boolean) => `transition-all duration-300 ease-out ${on ? "translate-y-0 opacity-100" : "translate-y-1.5 opacity-0"}`;

export default function TwoWays() {
  const still = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.45 });
  const [t, setT] = useState(still ? END : 0);

  useEffect(() => {
    if (still) return setT(END);
    if (!seen) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const s = (now - t0) / 1000;
      setT(Math.min(s, END));
      if (s < END) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen, still]);

  const day = dayAt(t);
  const sec = secAt(t);
  const fastDone = t >= FAST_DONE;
  const lane = "flex min-w-0 flex-col rounded-2xl border bg-card p-3 sm:p-4";

  return (
    <figure ref={ref} className="w-full" aria-label="Two neighbors hiring for the same kitchen. Asking around: a post with 67 replies, calls, a site visit that moves, three quotes that don't match, and on day 41 still not sure who to pick. With Haleo: the city's permits read and the three who fit, in seconds.">
      <div aria-hidden className="grid grid-cols-2 gap-2 sm:gap-3">
        {/* Asking around */}
        <div className={`${lane} border-border`}>
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Asking around</p>
          <p className="mt-1 font-display text-[22px] font-semibold leading-none tabular-nums">{day ? `Day ${day}` : "Day 1"}</p>
          <ul className="mt-3 space-y-2">
            {SLOW.map((s, i) => (
              <li key={i} className={`flex gap-2 ${show(t >= s.t)}`}>
                <s.Icon className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${i === SLOW.length - 1 ? "text-foreground" : "text-muted-foreground"}`} />
                <span className="min-w-0">
                  <span className={`block text-[12px] leading-snug sm:text-[13px] ${i === SLOW.length - 1 ? "font-semibold" : "text-foreground/80"}`}>{s.text}</span>
                  {s.sub && <span className="block text-[12px] tabular-nums text-muted-foreground">{s.sub(t)}</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* With Haleo */}
        <div className={`${lane} transition-colors duration-500 ${fastDone ? "border-foreground" : "border-border"}`}>
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-accent-soft-foreground">With Haleo</p>
          <p className="mt-1 font-display text-[22px] font-semibold leading-none tabular-nums">{sec} sec</p>
          <ul className="mt-3 space-y-2">
            {FAST.map((f) => (
              <li key={f.text} className={`flex items-start gap-2 ${show(t >= f.start)}`}>
                {t >= f.done ? <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage" strokeWidth={2.5} /> : <Loader2 className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin text-muted-foreground" />}
                <span className="text-[12px] leading-snug text-foreground/80 sm:text-[13px]">{f.text}</span>
              </li>
            ))}
          </ul>
          <div className={`mt-3 border-t border-border pt-3 ${show(fastDone)}`}>
            <p className="text-[13px] font-semibold sm:text-[14px]">The 3 who fit</p>
            <ul className="mt-2 space-y-2">
              {FIT.map((f, i) => (
                <li key={f} className={`flex items-center gap-2 ${show(t >= FAST_DONE + 0.15 * (i + 1))}`}>
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-secondary">
                    <Check className="h-3 w-3 text-sage" strokeWidth={2.5} />
                  </span>
                  <span className="min-w-0">
                    <span className="block h-1.5 w-14 rounded bg-foreground/15" />
                    <span className="mt-1 block text-[12px] leading-tight text-muted-foreground">{f}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <figcaption className="mt-2 text-right text-[12px] text-muted-foreground">An illustration</figcaption>
    </figure>
  );
}
