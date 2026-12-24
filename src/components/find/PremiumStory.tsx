// What $49 looks like, as a race you can follow without reading
// (docs/concierge.md).
//
// Two neighbors, same street, same kitchen, on one clock. Mike asks around,
// and John hands Haleo the rest. Each is a small illustrated person whose face
// changes with the weeks. Next to each face: a few words, a small copy of the
// real screen (Haleo's) or the real mess (Mike's), and a track toward "work
// starts". The words sit right by the picture, so the eye never travels. The
// gap between the two tracks is the message: John was the one who chose well.
//
// Slow on purpose (CHAPTER seconds each). Tap a week to jump to it, and pause
// any time. Silent: most people watch on a phone with the sound off. No real
// people or businesses. Reduced motion gets week 14 and the story as a list.
import { useEffect, useRef, useState } from "react";
import Wordmark from "@/components/Wordmark";
import { useInView, useReducedMotion } from "framer-motion";
import { AlertCircle, Bell, Check, Download, FileText, Hammer, Pause, Play, RotateCcw } from "lucide-react";
import { SourceBadge } from "@/components/quote/QuoteBits";
import { track } from "@/lib/analytics";

type Who = "mike" | "john";
type Mood = "hopeful" | "unsure" | "worried" | "stressed" | "tired" | "calm" | "pleased" | "happy";
/** when: how long this step took them. Mike counts in weeks; John's steps take seconds and days. */
type Side = { mood: Mood; say: string; art: string; when?: string };
/** track: which of the TRACK steps this is. Chapters without one happen along the way, off the clock. */
type Chapter = { week: number; step: string; track?: number; mike: Side; john: Side };

/** The steps that decide when work starts. Permits come up along the way, in the story, not on this line. */
const TRACK = ["Finding", "Explaining", "Comparing", "Signing", "Work starts"];

const CHAPTERS: Chapter[] = [
  {
    week: 1,
    step: "Finding",
    track: 0,
    mike: { mood: "hopeful", say: "Asks the neighborhood. 40 replies, no answer.", art: "replies", when: "Week 1" },
    john: { mood: "calm", say: "Haleo finds 3 who fit. In seconds.", art: "fit", when: "8 seconds" },
  },
  {
    week: 2,
    step: "Explaining",
    track: 1,
    mike: { mood: "unsure", say: "Explains his kitchen 3 times. Gets 3 quotes for different work.", art: "quotes", when: "Week 2" },
    john: { mood: "pleased", say: "One scope from his photos. All 3 quote against it.", art: "scope", when: "Minutes" },
  },
  {
    week: 4,
    step: "Comparing",
    track: 2,
    mike: { mood: "worried", say: "Still can't tell who's good. His biggest check, on a gut feel.", art: "guess", when: "Week 4" },
    john: { mood: "pleased", say: "Bids he can compare, line by line.", art: "bids", when: "Day 3" },
  },
  {
    week: 6,
    step: "Signing",
    track: 3,
    mike: { mood: "tired", say: "Too worn out to keep looking. Signs one, 30% up front.", art: "signed", when: "Week 6" },
    john: { mood: "pleased", say: "Haleo shows him where to push back. Then he signs.", art: "bid", when: "Day 4" },
  },
  {
    week: 7,
    step: "Old permits",
    mike: { mood: "worried", say: "Nobody tells him an old permit was never closed.", art: "unknown" },
    john: { mood: "pleased", say: "Every permit on his home, ready to download.", art: "history" },
  },
  {
    week: 9,
    step: "Permit moves",
    mike: { mood: "stressed", say: "Is it approved yet? He keeps checking the city's site.", art: "corrections" },
    john: { mood: "pleased", say: "The city asked for changes. Haleo told him that day.", art: "alert" },
  },
  {
    week: 14,
    step: "Work starts",
    track: 4,
    mike: { mood: "tired", say: "Still waiting. Should he even remodel?", art: "waiting", when: "Week 14" },
    john: { mood: "happy", say: "Cabinets going in, on his terms.", art: "building", when: "Week 10" },
  },
];
const CHAPTER = 6.5;
const OUTRO = 7;
const STORY = CHAPTERS.length * CHAPTER;
const END = STORY + OUTRO;

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const at = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
/** Fade and lift in, from local time a. */
const pop = (lt: number, a: number) => `transition-all duration-500 ease-out ${lt >= a ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"}`;

// ─── The people ────────────────────────────────────────────────────────

const LOOK: Record<Who, { skin: string; hair: string; shirt: string }> = {
  mike: { skin: "#EBC2A2", hair: "#3A2F28", shirt: "#A3AEB9" },
  john: { skin: "#B98260", hair: "#22201E", shirt: "hsl(var(--sage))" },
};
const MOUTH: Record<Mood, string> = {
  hopeful: "M23 37 Q28 40.5 33 37",
  unsure: "M23.5 38 Q26 36.8 28 38 T32.5 37.6",
  worried: "M23.5 39 Q28 36.4 32.5 39",
  stressed: "M23 39.6 Q28 35.4 33 39.6",
  tired: "M24 38.6 L32 38.6",
  calm: "M23.5 37.4 Q28 39.4 32.5 37.4",
  pleased: "M23 36.8 Q28 41 33 36.8",
  happy: "M22.5 36.2 Q28 43 33.5 36.2 Z",
};
/** Brows, [left, right] as [x1, y1, x2, y2]: inner ends up when worried, level when calm. */
const BROWS: Record<Mood, [number[], number[]]> = {
  hopeful: [[20.5, 25.2, 25, 24.6], [31, 24.6, 35.5, 25.2]],
  unsure: [[20.5, 25.4, 25, 25.2], [31, 24.2, 35.5, 25.6]],
  worried: [[20.5, 25.6, 25, 24.2], [31, 24.2, 35.5, 25.6]],
  stressed: [[20.5, 26, 25, 23.6], [31, 23.6, 35.5, 26]],
  tired: [[20.5, 25.8, 25, 25.4], [31, 25.4, 35.5, 25.8]],
  calm: [[20.5, 25, 25, 24.8], [31, 24.8, 35.5, 25]],
  pleased: [[20.5, 24.6, 25, 24.2], [31, 24.2, 35.5, 24.6]],
  happy: [[20.5, 24.2, 25, 23.6], [31, 23.6, 35.5, 24.2]],
};

/** A small, friendly portrait. Its face follows the week. */
function Person({ who, mood }: { who: Who; mood: Mood }) {
  const c = LOOK[who];
  const brow = ([x1, y1, x2, y2]: number[]) => <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={c.hair} strokeWidth="1.3" strokeLinecap="round" />;
  return (
    <svg viewBox="0 0 56 64" className="h-full w-full" aria-hidden>
      <path d="M6 64 C7 51 16 46.5 28 46.5 C40 46.5 49 51 50 64 Z" fill={c.shirt} />
      <path d="M24 46.8 L28 51 L32 46.8" fill="none" stroke="rgba(0,0,0,0.18)" strokeWidth="1.2" />
      <rect x="24.5" y="40" width="7" height="8" rx="3" fill={c.skin} />
      <ellipse cx="16.6" cy="31" rx="1.8" ry="2.6" fill={c.skin} />
      <ellipse cx="39.4" cy="31" rx="1.8" ry="2.6" fill={c.skin} />
      <ellipse cx="28" cy="30" rx="11.5" ry="13" fill={c.skin} />
      {who === "mike" ? (
        <path d="M16.4 28 C15.5 18 21 13.4 28.6 13.6 C36 13.8 40.6 18.6 39.6 27.6 C37.6 22.4 33.8 21 29 21.6 C24 22.2 19.6 22.6 16.4 28 Z" fill={c.hair} />
      ) : (
        <path d="M16.6 27 C16 19.6 20.6 15.6 28 15.6 C35.4 15.6 40 19.6 39.4 27 C37.4 22.6 33.6 20.4 28 20.4 C22.4 20.4 18.6 22.6 16.6 27 Z" fill={c.hair} />
      )}
      {brow(BROWS[mood][0])}
      {brow(BROWS[mood][1])}
      {mood === "tired" ? (
        <g fill="none" strokeLinecap="round">
          <path d="M21 29.6 Q23 30.8 25 29.6 M31 29.6 Q33 30.8 35 29.6" stroke="#2A2522" strokeWidth="1.2" />
          <path d="M21.2 32 Q23 33 24.8 32 M31.2 32 Q33 33 34.8 32" stroke="rgba(80,60,60,0.35)" strokeWidth="1" />
        </g>
      ) : (
        <>
          <circle cx="23" cy="29.4" r="1.45" fill="#2A2522" />
          <circle cx="33" cy="29.4" r="1.45" fill="#2A2522" />
        </>
      )}
      {who === "john" && (
        <g fill="none" stroke="#2A2522" strokeWidth="0.9">
          <circle cx="23" cy="29.4" r="3.6" />
          <circle cx="33" cy="29.4" r="3.6" />
          <path d="M26.6 29.2 L29.4 29.2" />
        </g>
      )}
      <path d={MOUTH[mood]} fill={mood === "happy" ? "#7A3B2E" : "none"} stroke="#7A3B2E" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      {(mood === "pleased" || mood === "happy") && (
        <g fill="#E9846B" opacity="0.3">
          <circle cx="19.6" cy="34.4" r="2" />
          <circle cx="36.4" cy="34.4" r="2" />
        </g>
      )}
      {mood === "stressed" && <path d="M41.5 19 Q43.4 22.4 41.5 23.6 Q39.6 22.4 41.5 19 Z" fill="#8EC3E6" />}
    </svg>
  );
}

// ─── The little screens next to each face ─────────────────────────────

const chip = "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-semibold";

function Art({ art, lt }: { art: string; lt: number }) {
  switch (art) {
    case "replies": {
      const n = Math.round(40 * at(lt, 0.4, 3));
      return (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[13px] font-semibold tabular-nums">{n} replies</span>
          {["DM me", "My cousin", "Avoid ours"].map((r, i) => (
            <span key={r} className={`rounded-lg border border-border bg-background px-2 py-0.5 text-[12px] text-muted-foreground ${pop(lt, 0.8 + i * 0.6)}`}>
              {r}
            </span>
          ))}
        </div>
      );
    }
    case "quotes":
    case "guess":
      return (
        <div className="flex gap-1.5">
          {["$18k", "$41k", "$27k"].map((q, i) => (
            <span key={q} className={`flex-1 rounded-lg border border-border bg-background py-1 text-center ${pop(lt, 0.4 + i * 0.5)}`}>
              <span className="block text-[14px] font-semibold tabular-nums">{q}</span>
              <span className="block text-[10px] leading-tight text-muted-foreground">{art === "guess" ? "for what?" : ["cabinets only", "full gut", "+ counters"][i]}</span>
            </span>
          ))}
        </div>
      );
    case "signed":
      return (
        <span className={`${chip} bg-secondary text-foreground/80`}>
          <FileText className="h-3 w-3" /> Signed · $8,070 down
        </span>
      );
    case "unknown":
      return (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-border px-2.5 py-1.5 text-[12px] text-muted-foreground">
          <span>2009 · Water heater</span>
          <span className="font-semibold">Never closed</span>
        </div>
      );
    case "corrections": {
      const day = 1 + Math.round(22 * at(lt, 0.2, 3.2));
      return (
        <div className="rounded-lg border border-danger/40 bg-danger-bg px-2.5 py-1.5 text-danger">
          <p className="flex items-center gap-1.5 text-[12px] font-semibold">
            <AlertCircle className="h-3.5 w-3.5" /> Is my permit approved?
          </p>
          <p className="mt-0.5 text-[15px] font-bold tabular-nums leading-tight">
            Day {day}. {day >= 23 ? "The city asked for changes weeks ago." : "Still checking."}
          </p>
        </div>
      );
    }
    case "waiting":
      return (
        <div className="flex gap-1">
          {Array.from({ length: 14 }, (_, i) => (
            <span key={i} className={`h-3 flex-1 rounded-sm transition-colors duration-300 ${lt >= 0.2 + i * 0.12 ? (i >= 8 ? "bg-danger/60" : "bg-foreground/25") : "bg-secondary"}`} />
          ))}
        </div>
      );
    case "fit":
      return (
        <div className="flex flex-wrap gap-1.5">
          {["Completed a job like yours", "Recently", "In your neighborhood"].map((f, i) => (
            <span key={f} className={`${chip} bg-sage-soft text-foreground ${pop(lt, 0.3 + i * 0.4)}`}>
              <Check className="h-3 w-3 text-sage" strokeWidth={3} /> {f}
            </span>
          ))}
        </div>
      );
    case "scope":
      return (
        <p className="flex items-center gap-1.5 text-[13px] font-semibold">
          <span className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2 py-0.5">
            <FileText className="h-3.5 w-3.5" /> One scope, to all 3
          </span>
          {[0, 1, 2].map((i) => (
            <Check key={i} className={`h-4 w-4 text-sage transition-opacity duration-300 ${lt >= 0.8 + i * 0.4 ? "opacity-100" : "opacity-0"}`} strokeWidth={3} />
          ))}
        </p>
      );
    case "bids":
      return (
        <div className="flex gap-1.5">
          {["$32.5k", "$34.8k", "$36.1k"].map((q, i) => (
            <span key={q} className={`flex-1 rounded-lg border border-border bg-background py-1 text-center ${pop(lt, 0.3 + i * 0.4)}`}>
              <span className="block text-[14px] font-semibold tabular-nums">{q}</span>
              <span className="inline-flex items-center gap-0.5 text-[10px] leading-tight text-sage">
                <Check className="h-2.5 w-2.5" strokeWidth={3} /> same scope
              </span>
            </span>
          ))}
        </div>
      );
    case "bid":
      return (
        <div className="space-y-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-[12px] leading-snug">
          <p className="flex items-start gap-1.5">
            <SourceBadge source="law" className="px-1.5 py-0 text-[10px]" />
            <span>
              <span className="font-semibold">$1,000 max down.</span> They asked 30%.
            </span>
          </p>
          <p className={`flex items-start gap-1.5 ${pop(lt, 0.9)}`}>
            <SourceBadge source="ours" className="px-1.5 py-0 text-[10px]" />
            <span>
              <span className="font-semibold">No permit fees.</span> Ask who pays.
            </span>
          </p>
        </div>
      );
    case "history":
      return (
        <div className="flex items-center justify-between gap-2 rounded-lg bg-foreground px-2.5 py-1.5 text-[12px] text-background">
          <span>
            <span className="font-semibold">2009</span> · Water heater
          </span>
          {lt >= 1.6 ? (
            <span className="inline-flex items-center gap-1 font-semibold text-accent">
              <Download className="h-3 w-3" /> Notes · PDF
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 font-semibold text-accent">
              <AlertCircle className="h-3 w-3" /> No sign-off
            </span>
          )}
        </div>
      );
    case "alert":
      return (
        <div className="rounded-lg border border-border bg-background px-2.5 py-1.5 shadow-soft">
          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Bell className="h-3 w-3 text-foreground" /> <Wordmark to={null} size={12} /> · today
            <SourceBadge source="record" className="px-1.5 py-0 text-[10px]" />
          </p>
          <p className="mt-0.5 text-[13px] font-semibold leading-tight">The city asked for changes. Your contractor has the notes.</p>
        </div>
      );
    case "building":
      return (
        <span className={`${chip} bg-sage-soft text-foreground`}>
          <Hammer className="h-3 w-3 text-sage" /> Work started, week 10 · $1,000 down
        </span>
      );
    default:
      return null;
  }
}

// ─── Each person's weeks, inside their own card ────────────────────────

/** Weeks on the bar. John's work starts at week 10, Mike's at 19 (an illustration). */
const AXIS = 20;
const ROUTE: Record<Who, { start: number; color: string }> = {
  john: { start: 10, color: "hsl(var(--sage))" },
  mike: { start: 19, color: "hsl(var(--danger))" },
};
/** Mike signs in week 6; after that he's waiting on the city. */
const SIGNED = 6;
const pct = (wk: number) => `${(wk / AXIS) * 100}%`;

/** One person's weeks so far, on the same 20-week scale for both, so the bars compare at a glance. */
function LaneTrack({ who, w }: { who: Who; w: number }) {
  const start = ROUTE[who].start;
  const now = Math.min(w, start);
  const done = w >= start;
  const mike = who === "mike";
  return (
    <div className="flex items-center gap-2">
      <div className="relative h-2 flex-1 rounded-full bg-foreground/[0.08]">
        <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: pct(now), background: mike ? "hsl(var(--foreground) / 0.35)" : ROUTE.john.color }} />
        {mike && now > SIGNED && <span className="absolute inset-y-0 rounded-r-full bg-danger/40" style={{ left: pct(SIGNED), width: pct(now - SIGNED) }} />}
      </div>
      <span className={`w-[92px] shrink-0 whitespace-nowrap text-right text-[11px] font-bold tabular-nums ${done ? "" : "text-muted-foreground"}`} style={done ? { color: ROUTE[who].color } : undefined}>
        {done ? (
          <span className="inline-flex items-center gap-0.5">
            <Hammer className="h-3 w-3" /> Starts wk {start}
          </span>
        ) : (
          `Week ${Math.max(1, Math.floor(w))}`
        )}
      </span>
    </div>
  );
}

/** Seven steps, one segment each. Mike's are counted in weeks, John's in seconds and days. */
function StepTrack({ who, chapter, lt, delay }: { who: Who; chapter: number; lt: number; delay: number }) {
  const mike = who === "mike";
  const c = CHAPTERS[chapter];
  // Along the way, the line holds where it was: these moments don't move the clock, they just happen to you.
  const off = c.track === undefined;
  const reached = off ? Math.max(...CHAPTERS.slice(0, chapter).map((x) => x.track ?? -1)) : (c.track as number);
  const last = TRACK.length - 1;
  const waiting = mike && reached === last;
  const fill = (i: number) => i < reached || (i === reached && (off || lt >= delay));
  return (
    <div>
      <div className={`flex items-center gap-2 transition-opacity duration-500 ${off ? "opacity-35" : ""}`}>
        <div className="flex flex-1 gap-[3px]">
          {TRACK.map((name, i) => (
            <span key={name} className="relative h-2 flex-1 overflow-hidden rounded-full bg-foreground/[0.08]">
              <span
                className={`absolute inset-y-0 left-0 rounded-full transition-[width] duration-700 ease-out ${!mike ? "bg-sage" : i === last ? "bg-danger/40" : "bg-foreground/35"}`}
                style={{ width: fill(i) ? "100%" : "0%" }}
              />
            </span>
          ))}
        </div>
        {!off && (
          <span
            key={`when-${chapter}`}
            className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-bold tabular-nums ${pop(lt, delay)} ${
              !mike ? "bg-sage-soft text-sage" : waiting ? "bg-danger-bg text-danger" : "bg-secondary text-muted-foreground"
            }`}
          >
            {!mike && reached === last && <Hammer className="mr-0.5 inline h-3 w-3 align-[-2px]" />}
            {c[who].when}
          </span>
        )}
      </div>
      {mike && (
        <p className="mt-1 flex h-[14px] items-center gap-1 text-[11px] font-semibold text-danger">
          {waiting && (
            <>
              <span className="h-2 w-2 rounded-full bg-danger/40" /> Waiting on the city
            </>
          )}
        </p>
      )}
    </div>
  );
}

function Lane({ who, chapter, lt }: { who: Who; chapter: number; lt: number }) {
  const side = CHAPTERS[chapter][who];
  const john = who === "john";
  // Mike's words land first, John's a beat later, so the eye goes top to bottom.
  const delay = john ? 1.8 : 0.3;
  return (
    <div className={`flex min-h-[216px] gap-3 rounded-2xl p-3 ${john ? "border-2 border-foreground/80 bg-card shadow-lift" : "border border-border bg-card/70"}`}>
      <div className={`h-[64px] w-[56px] shrink-0 overflow-hidden rounded-xl ${john ? "bg-sage-soft" : "bg-secondary"}`}>
        <Person who={who} mood={lt >= delay ? side.mood : (CHAPTERS[Math.max(0, chapter - 1)][who].mood)} />
      </div>
      <div className="min-w-0 flex-1">
        <p className={`text-[11px] font-semibold uppercase tracking-[0.1em] ${john ? "text-foreground" : "text-muted-foreground"}`}>{john ? "John · with Haleo" : "Mike · on his own"}</p>
        <div className="mt-1.5">
          <StepTrack who={who} chapter={chapter} lt={lt} delay={delay} />
        </div>
        <p key={`say-${chapter}`} className={`${john ? "mt-2.5" : "mt-1"} text-[15px] font-semibold leading-snug ${pop(lt, delay)}`}>
          {side.say}
        </p>
        <div key={`art-${chapter}`} className={`mt-2 min-h-[34px] ${pop(lt, delay + 0.5)}`}>
          <Art art={side.art} lt={lt - delay - 0.5} />
        </div>
      </div>
    </div>
  );
}

/** Two acts, said above the clock: what's already done (the finding), then what's next (everything after). */
export type StoryActs = { done: string; next: string };

export default function PremiumStory({ from = "find", className = "", acts }: { from?: "find" | "home"; className?: string; acts?: StoryActs }) {
  const still = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.5 });
  const [t, setT] = useState(0);
  const tRef = useRef(0);
  const [playing, setPlaying] = useState(false);
  const started = useRef(false);
  const runs = useRef(0);

  // Start once it's in view.
  useEffect(() => {
    if (still || !seen || started.current) return;
    started.current = true;
    track("premium_story_started", { from });
    setPlaying(true);
  }, [seen, still, from]);

  // One clock that can pause and jump.
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const next = Math.min(tRef.current + (now - last) / 1000, END);
      last = now;
      tRef.current = next;
      setT(next);
      if (next < END) raf = requestAnimationFrame(tick);
      else {
        setPlaying(false);
        track("premium_story_finished", { from, replays: runs.current });
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, from]);

  const jump = (to: number) => {
    tRef.current = to;
    setT(to);
    setPlaying(true);
  };

  const label = `What $49 looks like. ${CHAPTERS.map((c) => `${c.step}. Mike${c.mike.when ? `, ${c.mike.when}` : ""}: ${c.mike.say} John${c.john.when ? `, ${c.john.when}` : ""}: ${c.john.say}`).join(" ")} Same kitchen. Mike started 9 weeks later, unsure he still wants to remodel. John is building, on his terms, for $49. Mike and John are an illustration.`;
  const last = CHAPTERS.length - 1;

  if (still)
    return (
      <figure ref={ref} aria-label={label} className={`space-y-2 rounded-3xl bg-secondary p-3 ${className}`}>
        <p className="px-1 font-display text-[22px] font-semibold">{CHAPTERS[last].step}</p>
        <Lane who="mike" chapter={last} lt={99} />
        <Lane who="john" chapter={last} lt={99} />
        <ol className="space-y-1 px-1 pt-2 text-[14px] leading-snug">
          {CHAPTERS.map((c) => (
            <li key={c.week}>
              <span className="font-semibold">{c.step}.</span> Mike{c.mike.when && `, ${c.mike.when.toLowerCase()}`}: {c.mike.say} <span className="text-muted-foreground">John{c.john.when && `, ${c.john.when.toLowerCase()}`}: {c.john.say}</span>
            </li>
          ))}
        </ol>
      </figure>
    );

  const outro = t >= STORY;
  const ci = Math.min(last, Math.floor(t / CHAPTER));
  const lt = outro ? 99 : t - ci * CHAPTER;
  const done = t >= END;
  // Where we are on the timeline: glide toward the next chapter's week, then past 14 to Mike's start.
  const w = outro ? CHAPTERS[last].week + (AXIS - 1 - CHAPTERS[last].week) * at(t - STORY, 0, 2.4) : ci < last ? CHAPTERS[ci].week + (CHAPTERS[ci + 1].week - CHAPTERS[ci].week) * at(lt, 0, CHAPTER) : CHAPTERS[last].week;

  return (
    <figure ref={ref} aria-label={label} className={`w-full rounded-3xl bg-secondary p-3 sm:p-4 ${className}`}>
      {/* On /find: "this part's done" while they watch the finding, then "now what?" for the rest. */}
      {acts && (
        <p aria-live="polite" className={`mb-3 min-h-[2.6em] px-1 text-[15px] font-semibold leading-snug transition-opacity duration-500 ${outro ? "opacity-0" : "opacity-100"}`}>
          {ci === 0 ? acts.done : acts.next}
        </p>
      )}
      {/* The clock: which week, the weeks you can tap back to, and pause. */}
      <div className="flex items-center justify-between gap-3 px-1">
        <p className="min-w-0">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{outro ? "Where it ends" : CHAPTERS[ci].track === undefined ? "Along the way" : `Step ${(CHAPTERS[ci].track as number) + 1} of ${TRACK.length}`}</span>
          <span className="block font-display text-[21px] font-semibold leading-tight tracking-[-0.02em]">{outro ? `Week ${Math.floor(w)}` : CHAPTERS[ci].step}</span>
        </p>
        <div className="flex items-center">
          {CHAPTERS.map((c, i) => (
            <button key={c.week} type="button" aria-label={`Go to week ${c.week}`} onClick={() => jump(i * CHAPTER)} className="grid h-9 w-5 place-items-center">
              <span className={`block h-2 rounded-full transition-all duration-300 ${i === ci && !outro ? "w-4 bg-foreground" : i < ci || outro ? "w-2 bg-foreground/50" : "w-2 bg-foreground/15"}`} />
            </button>
          ))}
          <button
            type="button"
            aria-label={done ? "Watch again" : playing ? "Pause" : "Play"}
            onClick={() => {
              if (done) {
                runs.current += 1;
                track("premium_story_replayed", { from });
                jump(0);
              } else setPlaying((x) => !x);
            }}
            className="ml-1.5 grid h-9 w-9 place-items-center rounded-full bg-background text-foreground shadow-soft"
          >
            {done ? <RotateCcw className="h-4 w-4" /> : playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Two neighbors on the same clock. Fixed height, so nothing jumps. */}
      <div className="relative mt-3 min-h-[440px]" aria-hidden>
        <div className={`space-y-2 transition-opacity duration-500 ${outro ? "opacity-0" : "opacity-100"}`}>
          <Lane who="mike" chapter={ci} lt={lt} />
          <Lane who="john" chapter={ci} lt={lt} />
        </div>

        {/* Where it ends: same street, same kitchen, one choice apart. */}
        <div className={`absolute inset-0 flex flex-col justify-center transition-opacity duration-700 ${outro ? "opacity-100" : "pointer-events-none opacity-0"}`}>
          <p className="text-center font-display text-[24px] font-semibold leading-tight tracking-[-0.01em]">
            Same kitchen. <span className="text-danger">Mike started 9 weeks later.</span>
          </p>
          <div className="mt-4 space-y-2">
            {([
              { who: "mike", mood: "tired", line: "Unsure he still wants to remodel.", sub: "$8,070 down. Found out on day 23." },
              { who: "john", mood: "happy", line: "Building, on his terms.", sub: "$1,000 down. Knew the day it moved." },
            ] as const).map((r) => (
              <div key={r.who} className={`flex items-center gap-3 rounded-2xl p-3 ${r.who === "john" ? "border-2 border-foreground/80 bg-card shadow-lift" : "border border-border bg-card/70"}`}>
                <div className={`h-[48px] w-[42px] shrink-0 overflow-hidden rounded-lg ${r.who === "john" ? "bg-sage-soft" : "bg-secondary"}`}>
                  <Person who={r.who} mood={r.mood} />
                </div>
                <span className="min-w-0 flex-1">
                  <span className={`block text-[16px] font-semibold leading-snug ${r.who === "mike" ? "text-muted-foreground" : ""}`}>{r.line}</span>
                  <span className="block text-[13px] text-muted-foreground">{r.sub}</span>
                  <span className="mt-1.5 block">
                    <LaneTrack who={r.who} w={w} />
                  </span>
                </span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-center text-[15px] font-semibold">John handed Haleo the rest, for $49.</p>
        </div>
      </div>

      <figcaption className="mt-2 px-1 text-[12px] text-muted-foreground">Mike and John are an illustration.</figcaption>
    </figure>
  );
}
