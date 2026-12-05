// The homepage picture: two neighbors hiring for the same kitchen, side by side.
//
// Asking around: the post, then the replies themselves pouring in (67 of them,
// the noise you'd have to read), the calls, the visit that moves, three quotes
// that don't match, and on day 41 still not sure. A bar on a 41-day scale
// crawls across under the day count, so the time is something you see.
// With Haleo: the address and job in, the city's records read, the few who fit,
// in 8 seconds. Its bar, on the same scale, is a dot that's already done.
// Then one line: 41 days of guessing. Or 8 seconds to the few who fit.
//
// One clock (t, seconds) drives everything, so counters, bars and rows stay in
// step. Plays once when it comes into view; reduced motion shows the end.
// An illustration, labelled as one: generic, no real people or businesses.
import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { CalendarX, Check, FileText, HelpCircle, Loader2, PhoneMissed } from "lucide-react";

const END = 6.6;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const at = (t: number, a: number, b: number) => clamp((t - a) / (b - a));

/** The replies, as they'd really read. Generic on purpose. */
const REPLIES = [
  "Try Mike, he did our deck!",
  "DM me",
  "Following",
  "My cousin does this",
  "Avoid the guy we used",
  "We used someone in 2019, can't find his number",
  "Same question here",
  "Who did the house on the corner?",
  "Commenting to follow",
  "Get 3 quotes and compare",
  "Ours ghosted us halfway",
  "Following",
  "Check if they're licensed!!",
  "Mine took 2 weeks to call back",
];
const FEED = { from: 0.3, to: 2.1 };
const ROW = 26; // px per reply row

/** After the replies: each beat, when it lands and on what day. */
const BEATS = [
  { t: 2.4, day: 4, Icon: PhoneMissed, text: "Called 9. Two called back." },
  { t: 3.3, day: 15, Icon: CalendarX, text: "Site visit. Moved, again." },
  { t: 4.2, day: 32, Icon: FileText, text: "Quotes: $18k, $41k, $26k" },
  { t: 5.1, day: 41, Icon: HelpCircle, text: "Still not sure who to pick." },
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

const FAST = [
  { start: 0.3, done: 0.8, text: "Your address and the job" },
  { start: 0.8, done: 1.5, text: "Read the city's permits near you" },
  { start: 1.5, done: 2.1, text: "Checked sign-offs and licenses" },
];
const FAST_DONE = 2.1;
const FIT = ["6 kitchen permits nearby", "City signed off their work", "Worked on your street"];
const PUNCH = 5.8;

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
  const sec = Math.round(8 * at(t, 0.3, FAST_DONE));
  const fastDone = t >= FAST_DONE;
  const lane = "flex min-w-0 flex-col rounded-2xl border bg-card p-3 sm:p-4";
  const label = "text-[12px] font-semibold uppercase tracking-[0.08em]";
  const big = "mt-1 font-display text-[32px] font-semibold leading-none tracking-[-0.02em] tabular-nums sm:text-[40px]";
  const bar = "mt-3 h-1.5 w-full overflow-hidden rounded-full bg-foreground/10";

  return (
    <figure
      ref={ref}
      className="w-full rounded-3xl bg-secondary p-2.5 sm:p-4"
      aria-label="Two neighbors hiring for the same kitchen. Asking around: a post with 67 replies, calls, a site visit that moves, three quotes that don't match, and on day 41 still not sure who to pick. With Haleo: the city's permits read and the three who fit, in 8 seconds."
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
            <div className="relative mt-2 h-[104px] overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_18%,black_82%,transparent)]">
              <ul style={{ transform: `translateY(${104 - feed * (REPLIES.length * ROW)}px)` }}>
                {REPLIES.map((r, i) => (
                  <li key={i} className="flex h-[26px] items-center gap-1.5">
                    <span className="h-4 w-4 shrink-0 rounded-full" style={{ background: ["#D4D4D4", "#C2C2C2", "#DCDCDC", "#CACACA"][i % 4] }} />
                    <span className="truncate rounded-xl bg-secondary px-2 py-0.5 text-[12px] text-foreground/75">{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <ul className="mt-2 space-y-2">
            {BEATS.map((b, i) => (
              <li key={i} className={`flex gap-2 ${show(t >= b.t)}`}>
                <b.Icon className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${i === BEATS.length - 1 ? "text-danger" : "text-muted-foreground"}`} />
                <span className={`text-[12px] leading-snug sm:text-[13px] ${i === BEATS.length - 1 ? "font-semibold" : "text-foreground/80"}`}>{b.text}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* With Haleo */}
        <div className={`${lane} transition-all duration-500 ${fastDone ? "border-foreground shadow-lift" : "border-border"}`}>
          <p className={`${label} text-accent-soft-foreground`}>With Haleo</p>
          <p className={big}>{sec} sec</p>
          {/* Same 41-day scale: it's done before the bar can show it. */}
          <div className={bar}>
            <div className={`h-full w-1.5 rounded-full transition-colors duration-300 ${fastDone ? "bg-sage" : "bg-foreground/40"}`} />
          </div>

          <ul className="mt-4 space-y-2">
            {FAST.map((f) => (
              <li key={f.text} className={`flex items-start gap-2 ${show(t >= f.start)}`}>
                {t >= f.done ? <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage" strokeWidth={2.5} /> : <Loader2 className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin text-muted-foreground" />}
                <span className="text-[12px] leading-snug text-foreground/80 sm:text-[13px]">{f.text}</span>
              </li>
            ))}
          </ul>
          <div className={`mt-3 border-t border-border pt-3 ${show(fastDone)}`}>
            <p className="text-[14px] font-semibold sm:text-[16px]">The 3 who fit</p>
            <ul className="mt-2 space-y-2">
              {FIT.map((f, i) => (
                <li key={f} className={`flex items-center gap-2 ${show(t >= FAST_DONE + 0.15 * (i + 1))}`}>
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-sage-soft">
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

      {/* The line it all lands on. */}
      <div className="flex items-end justify-between gap-3 px-1.5 pb-0.5 pt-3 sm:px-2">
        <p aria-hidden className={`text-[16px] font-semibold leading-snug sm:text-[18px] ${show(t >= PUNCH)}`}>
          <span className="text-muted-foreground">41 days of guessing.</span> Or 8 seconds to the few who fit.
        </p>
        <figcaption className="shrink-0 text-[12px] text-muted-foreground">Illustration</figcaption>
      </div>
    </figure>
  );
}
