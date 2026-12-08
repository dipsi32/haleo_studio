// The homepage picture: two neighbors hiring for the same kitchen, side by side.
//
// Asking around: the post, the replies pouring in (the noise you'd have to
// read), the calls, quotes that don't match, and weeks later still not sure.
// A day counter and a bar crawl along with it, so the time is something you see.
// With Haleo: you type your address, you say what you're doing, and your best
// fit 3 are there, picked from recent work like yours near you. Seconds.
// Then one line: Weeks of asking around. Or your best fit 3, in seconds.
//
// One clock (t, seconds) drives everything, so counters, bars and rows stay in
// step. Plays once when it comes into view; reduced motion shows the end.
// Generic on purpose: no real people or businesses.
import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { Check, FileText, HelpCircle, PhoneMissed } from "lucide-react";

const END = 5.6;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const at = (t: number, a: number, b: number) => clamp((t - a) / (b - a));

/** The replies, as they'd really read. */
const REPLIES = [
  "Try Mike, he did our deck!",
  "DM me",
  "Following",
  "My cousin does this",
  "Avoid the guy we used",
  "Same question here",
  "Who did the house on the corner?",
  "Get 3 quotes and compare",
  "Ours ghosted us halfway",
  "Following",
  "Check if they're licensed!!",
  "Mine took 2 weeks to call back",
];
const FEED = { from: 0.3, to: 2.1 };
const ROW = 26; // px per reply row
const WINDOW = 78; // three rows showing at a time

/** After the replies: each beat, when it lands and on what day. */
const BEATS = [
  { t: 2.6, day: 9, Icon: PhoneMissed, text: "Called 9. Two called back." },
  { t: 3.6, day: 27, Icon: FileText, text: "Quotes: $18k, $41k, $26k" },
  { t: 4.6, day: 41, Icon: HelpCircle, text: "Still not sure who to pick." },
];
const LAST_DAY = 41;

const dayAt = (t: number) => {
  if (t < FEED.from) return 1;
  if (t < BEATS[0].t) return 1 + Math.round(2 * at(t, FEED.from, BEATS[0].t));
  for (let i = BEATS.length - 1; i >= 0; i--) {
    if (t >= BEATS[i].t) {
      const n = BEATS[i + 1];
      return n ? Math.round(BEATS[i].day + (n.day - BEATS[i].day) * at(t, BEATS[i].t, n.t)) : BEATS[i].day;
    }
  }
  return 1;
};

/** With Haleo: two things typed, then the answer. */
const TYPED = [
  { label: "Your address", value: "Willow St, San José", from: 0.4, to: 1.1 },
  { label: "Your project", value: "Redo the kitchen", from: 1.3, to: 1.9 },
];
const FOUND = 2.2;
const FIT = ["Completed a job like yours", "Recently", "In your neighborhood"];
const PUNCH = 5.1;

const show = (on: boolean) => `transition-all duration-300 ease-out ${on ? "translate-y-0 opacity-100" : "translate-y-1.5 opacity-0"}`;

export default function TwoWays() {
  const still = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.4 });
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
  const feed = at(t, FEED.from, FEED.to);
  const replies = Math.round(67 * feed);
  const found = t >= FOUND;
  // Each lane sizes its header to its own width (container units), so the label stays on one
  // line and the big word never spills, on any phone or text size. Same height both sides:
  // the two bars always line up.
  const lane = "flex min-w-0 flex-col rounded-2xl border bg-card p-3 [container-type:inline-size] sm:p-4";
  const label = "truncate whitespace-nowrap text-[clamp(9px,8.6cqi,12px)] font-semibold uppercase leading-[1.3] tracking-[0.08em]";
  const big = "mt-1 whitespace-nowrap font-display text-[clamp(20px,18cqi,40px)] font-semibold leading-none tracking-[-0.02em] tabular-nums";
  const bar = "mt-3 h-1.5 w-full overflow-hidden rounded-full bg-foreground/10";

  return (
    <figure
      ref={ref}
      className="w-full rounded-3xl bg-secondary p-2.5 sm:p-4"
      aria-label="Two neighbors hiring for the same kitchen. Asking around: a post with dozens of replies, calls that go nowhere, quotes that don't match, and weeks later still not sure who to pick. With Haleo: type your address and your project, and in seconds you have your best fit 3, picked from recent work like yours near you."
    >
      <div aria-hidden className="grid grid-cols-2 gap-2 sm:gap-3">
        {/* Asking around */}
        <div className={`${lane} border-border`}>
          <p className={`${label} text-muted-foreground`}>Asking around</p>
          <p className={big}>Day {day}</p>
          <div className={bar}>
            <div className="h-full rounded-full bg-foreground/70" style={{ width: `${(day / LAST_DAY) * 100}%` }} />
          </div>

          {/* The post, and the replies pouring in under it. */}
          <div className={`mt-4 ${show(t >= FEED.from)}`}>
            <p className="text-[12px] font-semibold leading-snug sm:text-[13px]">“Anyone know a good contractor?”</p>
            <p className="mt-0.5 text-[12px] tabular-nums text-muted-foreground">{replies} replies</p>
            <div className="relative mt-1.5 overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_20%,black_80%,transparent)]" style={{ height: WINDOW }}>
              <ul style={{ transform: `translateY(${WINDOW - feed * (REPLIES.length * ROW)}px)` }}>
                {REPLIES.map((r, i) => (
                  <li key={i} className="flex h-[26px] items-center gap-1.5">
                    <span className="h-4 w-4 shrink-0 rounded-full" style={{ background: ["#D4D4D4", "#C2C2C2", "#DCDCDC", "#CACACA"][i % 4] }} />
                    <span className="truncate rounded-xl bg-secondary px-2 py-0.5 text-[12px] text-foreground/75">{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <ul className="mt-3 space-y-2">
            {BEATS.map((b, i) => {
              const last = i === BEATS.length - 1;
              return (
                <li key={i} className={`flex gap-2 ${show(t >= b.t)}`}>
                  <b.Icon className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${last ? "text-danger" : "text-muted-foreground"}`} />
                  <span className={`text-[12px] leading-snug sm:text-[13px] ${last ? "font-semibold" : "text-foreground/80"}`}>{b.text}</span>
                </li>
              );
            })}
          </ul>
        </div>

        {/* With Haleo */}
        <div className={`${lane} transition-all duration-500 ${found ? "border-foreground shadow-lift" : "border-border"}`}>
          <p className={`${label} text-accent-soft-foreground`}>With Haleo</p>
          <p className={big}>Seconds</p>
          {/* Same scale as the other bar: done before it can show. */}
          <div className={bar}>
            <div className={`h-full w-1.5 rounded-full transition-colors duration-300 ${found ? "bg-sage" : "bg-foreground/40"}`} />
          </div>

          {/* What you type: two things you already know. */}
          <div className="mt-4 space-y-2">
            {TYPED.map((f) => {
              const p = at(t, f.from, f.to);
              const typing = t >= f.from && p < 1;
              return (
                <div key={f.label} className={show(t >= f.from - 0.1)}>
                  <p className="text-[12px] text-muted-foreground">{f.label}</p>
                  <p className="mt-0.5 flex h-7 items-center rounded-lg border border-border bg-background px-2 text-[12px] font-semibold sm:text-[13px]">
                    <span className="truncate">{f.value.slice(0, Math.round(f.value.length * p))}</span>
                    {typing && <span className="ml-px h-3.5 w-px shrink-0 bg-foreground" />}
                  </p>
                </div>
              );
            })}
          </div>

          {/* And there they are. */}
          <div className={`mt-3 border-t border-border pt-3 ${show(found)}`}>
            <p className="text-[14px] font-semibold leading-tight sm:text-[16px]">Your best fit 3</p>
            <p className="mt-0.5 text-[12px] leading-snug text-muted-foreground">From recent work like yours, near you.</p>
            <ul className="mt-2 space-y-2">
              {FIT.map((f, i) => (
                <li key={f} className={`flex items-center gap-2 ${show(t >= FOUND + 0.15 * (i + 1))}`}>
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-sage-soft">
                    <Check className="h-3 w-3 text-sage" strokeWidth={2.5} />
                  </span>
                  <span className="min-w-0">
                    <span className="block h-1.5 w-12 rounded bg-foreground/15" />
                    <span className="mt-1 block text-[12px] leading-tight text-muted-foreground">{f}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* The line it all lands on. */}
      <p aria-hidden className={`px-1.5 pb-0.5 pt-3 text-[16px] font-semibold leading-snug sm:px-2 sm:text-[18px] ${show(t >= PUNCH)}`}>
        <span className="text-muted-foreground">Weeks of asking around.</span> Or your best fit 3, in seconds.
      </p>
    </figure>
  );
}
