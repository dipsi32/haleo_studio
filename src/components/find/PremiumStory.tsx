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
import { useInView, useReducedMotion } from "framer-motion";
import { AlertCircle, Bell, Check, Download, FileText, Hammer, Pause, Play, RotateCcw } from "lucide-react";
import { SourceBadge } from "@/components/quote/QuoteBits";
import { track } from "@/lib/analytics";

type Who = "mike" | "john";
type Mood = "hopeful" | "unsure" | "worried" | "stressed" | "tired" | "calm" | "pleased" | "happy";
type Side = { mood: Mood; say: string; art: string; p: number };
type Chapter = { week: number; mike: Side; john: Side };

/** One clock, the weeks that matter. p is how close each is to work starting (0 to 1). */
const CHAPTERS: Chapter[] = [
  {
    week: 1,
    mike: { mood: "hopeful", say: "Asks the neighborhood. 40 replies, no answer.", art: "replies", p: 0.05 },
    john: { mood: "calm", say: "Haleo finds 3 who fit. In seconds.", art: "fit", p: 0.14 },
  },
  {
    week: 2,
    mike: { mood: "unsure", say: "Explains his kitchen 3 times. Gets 3 quotes for different work.", art: "quotes", p: 0.12 },
    john: { mood: "pleased", say: "One scope from his photos. All 3 quote against it.", art: "scope", p: 0.3 },
  },
  {
    week: 3,
    mike: { mood: "unsure", say: "Can't compare them. Which one is right?", art: "guess", p: 0.2 },
    john: { mood: "pleased", say: "Bids he can compare, line by line.", art: "bids", p: 0.46 },
  },
  {
    week: 4,
    mike: { mood: "worried", say: "Signs one. Pays 30% up front.", art: "signed", p: 0.32 },
    john: { mood: "pleased", say: "Haleo shows him where to push back.", art: "bid", p: 0.6 },
  },
  {
    week: 6,
    mike: { mood: "worried", say: "Doesn't know an old permit was never closed.", art: "unknown", p: 0.4 },
    john: { mood: "pleased", say: "Every permit on his home, ready to download.", art: "history", p: 0.74 },
  },
  {
    week: 9,
    mike: { mood: "stressed", say: "His permit moved. He didn't realize.", art: "corrections", p: 0.44 },
    john: { mood: "pleased", say: "His permit moved. Haleo told him that day.", art: "alert", p: 0.9 },
  },
  {
    week: 14,
    mike: { mood: "tired", say: "Losing confidence. Should he even remodel?", art: "waiting", p: 0.48 },
    john: { mood: "happy", say: "Cabinets going in, on his terms.", art: "building", p: 1 },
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
            <AlertCircle className="h-3.5 w-3.5" /> Permit: corrections requested
          </p>
          <p className="mt-0.5 text-[15px] font-bold tabular-nums leading-tight">
            Day {day}. {day >= 23 ? "He finally notices." : "He hasn't noticed."}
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
          {["On your street", "4 blocks over", "In your ZIP"].map((f, i) => (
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
            <Bell className="h-3 w-3 text-foreground" /> <span className="font-semibold text-foreground">Haleo</span> · today
            <SourceBadge source="record" className="px-1.5 py-0 text-[10px]" />
          </p>
          <p className="mt-0.5 text-[13px] font-semibold leading-tight">Corrections requested. Here's what to ask.</p>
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

// ─── Both stories on one graph ─────────────────────────────────────────

/** Weeks on the graph. Mike's work starts at week 19, John's at 10 (an illustration). */
const AXIS = 20;
/** [week, how close to work starting (0 to 1)]. */
const ROUTE: Record<Who, { pts: [number, number][]; start: number; color: string }> = {
  mike: {
    pts: [[0, 0], [1, 0.05], [2, 0.12], [3, 0.2], [4, 0.3], [6, 0.38], [9, 0.44], [12.3, 0.45], [14, 0.5], [17, 0.72], [19, 1]],
    start: 19,
    color: "hsl(var(--danger))",
  },
  john: {
    pts: [[0, 0], [1, 0.16], [2, 0.32], [3, 0.48], [4, 0.6], [6, 0.74], [9, 0.9], [10, 1]],
    start: 10,
    color: "hsl(var(--sage))",
  },
};
/** The weeks Mike's permit had moved and he didn't know. */
const BLIND: [number, number] = [9, 12.3];
const W = 300;
const H = 100;
const X = (wk: number) => (wk / AXIS) * W;
const Y = (p: number) => H - p * (H - 8) - 2;
const pct = (wk: number) => `${(wk / AXIS) * 100}%`;
const path = (pts: [number, number][]) => pts.map(([wk, p], i) => `${i ? "L" : "M"}${X(wk).toFixed(1)} ${Y(p).toFixed(1)}`).join(" ");

/** One graph: both routes on the same weeks, drawn up to week w. The gap between where each line reaches the top is the point. */
function Timeline({ w, gap }: { w: number; gap: boolean }) {
  return (
    <div className="rounded-2xl border border-border bg-card px-3 pb-2.5 pt-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] font-semibold">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-[3px] w-4 rounded-full" style={{ background: ROUTE.john.color }} /> John, with Haleo
        </span>
        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <span className="h-[3px] w-4 rounded-full" style={{ background: ROUTE.mike.color }} /> Mike, on his own
        </span>
      </div>

      <div className="relative ml-1 mr-2 mt-4 h-[104px]">
        {/* "work starts" line across the top */}
        <span className="absolute inset-x-0 top-[2px] border-t border-dashed border-foreground/25" />
        <span className="absolute -top-[13px] left-0 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Work starts</span>
        {/* the weeks Mike didn't know his permit had moved */}
        {w > BLIND[0] && (
          <span className="absolute bottom-0 top-0 bg-danger/10" style={{ left: pct(BLIND[0]), width: pct(Math.min(w, BLIND[1]) - BLIND[0]) }} />
        )}
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
          <defs>
            <clipPath id="story-upto">
              <rect x="-4" y="-4" width={X(w) + 4} height={H + 8} />
            </clipPath>
          </defs>
          <g clipPath="url(#story-upto)" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={path(ROUTE.mike.pts)} stroke={ROUTE.mike.color} strokeWidth="3" vectorEffect="non-scaling-stroke" />
            <path d={path(ROUTE.john.pts)} stroke={ROUTE.john.color} strokeWidth="3.5" vectorEffect="non-scaling-stroke" />
          </g>
        </svg>
        {/* where each one starts work */}
        {(["john", "mike"] as const).map((who) =>
          w >= ROUTE[who].start ? (
            <span key={who} className="absolute top-[2px] grid h-6 w-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 bg-background" style={{ left: pct(ROUTE[who].start), borderColor: ROUTE[who].color }}>
              <Hammer className="h-3 w-3" style={{ color: ROUTE[who].color }} />
            </span>
          ) : null,
        )}
        {w > BLIND[0] + 1 && (
          <span className="absolute bottom-1 -translate-x-1/2 whitespace-nowrap text-[10px] font-semibold text-danger" style={{ left: pct((BLIND[0] + BLIND[1]) / 2) }}>
            Didn't know
          </span>
        )}
        {gap && (
          <span className="absolute top-[14px] flex -translate-y-1/2 items-center" style={{ left: pct(ROUTE.john.start), width: pct(ROUTE.mike.start - ROUTE.john.start) }}>
            <span className="h-0 flex-1 border-t-2 border-danger" />
            <span className="px-1.5 text-[12px] font-bold text-danger">+{ROUTE.mike.start - ROUTE.john.start} weeks</span>
            <span className="h-0 flex-1 border-t-2 border-danger" />
          </span>
        )}
        {/* now */}
        {w < AXIS - 1 && <span className="absolute bottom-0 top-0 border-l border-foreground/30" style={{ left: pct(w) }} />}
      </div>

      <div className="relative ml-1 mr-2 mt-1.5 h-4 text-[10px] tabular-nums text-muted-foreground">
        {[1, 5, 10, 15, 20].map((k) => (
          <span key={k} className={`absolute ${k === 1 ? "" : "-translate-x-1/2"}`} style={{ left: k === 1 ? 0 : pct(k) }}>
            {k === 1 ? "Week 1" : k}
          </span>
        ))}
      </div>
    </div>
  );
}

function Lane({ who, chapter, lt }: { who: Who; chapter: number; lt: number }) {
  const side = CHAPTERS[chapter][who];
  const john = who === "john";
  // Mike's words land first, John's a beat later, so the eye goes top to bottom.
  const delay = john ? 1.8 : 0.3;
  return (
    <div className={`flex min-h-[184px] gap-3 rounded-2xl p-3 ${john ? "border-2 border-foreground/80 bg-card shadow-lift" : "border border-border bg-card/70"}`}>
      <div className={`h-[64px] w-[56px] shrink-0 overflow-hidden rounded-xl ${john ? "bg-sage-soft" : "bg-secondary"}`}>
        <Person who={who} mood={lt >= delay ? side.mood : (CHAPTERS[Math.max(0, chapter - 1)][who].mood)} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
          <span className="h-[3px] w-3 rounded-full" style={{ background: ROUTE[who].color }} />
          <span className={john ? "text-foreground" : ""}>{john ? "John · with Haleo" : "Mike · on his own"}</span>
        </p>
        <p key={`say-${chapter}`} className={`mt-2 text-[15px] font-semibold leading-snug ${pop(lt, delay)}`}>
          {side.say}
        </p>
        <div key={`art-${chapter}`} className={`mt-2 min-h-[34px] ${pop(lt, delay + 0.5)}`}>
          <Art art={side.art} lt={lt - delay - 0.5} />
        </div>
      </div>
    </div>
  );
}

export default function PremiumStory({ from = "find", className = "" }: { from?: "find" | "home"; className?: string }) {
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

  const label = `What $49 looks like. ${CHAPTERS.map((c) => `Week ${c.week}: Mike, ${c.mike.say}. John, ${c.john.say}.`).join(" ")} Same kitchen. Mike started 9 weeks later, unsure he still wants to remodel. John is building, on his terms, for $49. Mike and John are an illustration.`;
  const last = CHAPTERS.length - 1;

  if (still)
    return (
      <figure ref={ref} aria-label={label} className={`space-y-2 rounded-3xl bg-secondary p-3 ${className}`}>
        <p className="px-1 font-display text-[22px] font-semibold">Week 14</p>
        <Timeline w={AXIS - 1} gap />
        <Lane who="mike" chapter={last} lt={99} />
        <Lane who="john" chapter={last} lt={99} />
        <ol className="space-y-1 px-1 pt-2 text-[14px] leading-snug">
          {CHAPTERS.map((c) => (
            <li key={c.week}>
              <span className="font-semibold">Week {c.week}.</span> Mike: {c.mike.say}. <span className="text-muted-foreground">John: {c.john.say}.</span>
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
  const gap = outro && t - STORY >= 2.4;

  return (
    <figure ref={ref} aria-label={label} className={`w-full rounded-3xl bg-secondary p-3 sm:p-4 ${className}`}>
      {/* The clock: which week, the weeks you can tap back to, and pause. */}
      <div className="flex items-center justify-between gap-3 px-1">
        <p className="font-display text-[26px] font-semibold leading-none tabular-nums tracking-[-0.02em]">Week {outro ? Math.floor(w) : CHAPTERS[ci].week}</p>
        <div className="flex items-center">
          {CHAPTERS.map((c, i) => (
            <button key={c.week} type="button" aria-label={`Go to week ${c.week}`} onClick={() => jump(i * CHAPTER)} className="grid h-9 w-6 place-items-center">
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

      <div className="mt-3" aria-hidden>
        <Timeline w={w} gap={gap} />
      </div>

      {/* Two neighbors on the same clock. Fixed height, so nothing jumps. */}
      <div className="relative mt-2 min-h-[376px]" aria-hidden>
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
                <span className="min-w-0">
                  <span className={`block text-[16px] font-semibold leading-snug ${r.who === "mike" ? "text-muted-foreground" : ""}`}>{r.line}</span>
                  <span className="block text-[13px] text-muted-foreground">{r.sub}</span>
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
