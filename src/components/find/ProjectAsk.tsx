// The homepage's answer to "Fixing up or building out" (/?for=project): Haleo
// asks like a person would. "Got a project in mind?" Then:
//   • Find me contractors who fit (the main path): their vision, written as
//     they answer, from a whole-home gut to a few rooms (each its own goal) to
//     just one trade like flooring or plumbing. One question at a time, the answers always in view, and the
//     sentence above writes itself (its waiting blank cycles real answers in light grey, so it explains itself): "I'd love my kitchen to feel like the heart
//     of the house. It's at 123 Sample St." They can say it in their own words,
//     and tap any word in the sentence to change it. Then "Show me contractors
//     who best fit my project".
//   • I already have someone in mind: paste a thread from WhatsApp, Nextdoor or
//     Reddit, or look one contractor up by name (both on /shortlist).
// No sample home here: the next screen is their own answer.
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import ChoiceTile from "@/components/ChoiceTile";
import { ArrowLeft, ArrowRight, Bath, Car, ClipboardPaste, CookingPot, Home, HousePlus, PenLine, Plus, Search, Umbrella, UserCheck, Wrench, X, type LucideIcon } from "lucide-react";
import { useStreetSuggest } from "@/hooks/useStreetSuggest";
import { track } from "@/lib/analytics";
import { isSanJoseZip, looksLikeStreet } from "@/lib/houseLookup";
import { shortlistUrl } from "@/lib/homeGateway";
import { ownWords } from "@/lib/findFlow";
import { canAddRoom, goalOf, laterGoal, MAX_VIBES, PARTS, toggleVibe, vibesOf, PROJECT_TILES, roomsLeft, scopeUrl, MATCHED_TRADES, type PartKey, type Pick, type Scope } from "@/lib/projectScope";

type Known = { street: string; zip: string };
type Props = { answer: string; onBack: () => void; onGo: (to: string) => void; known?: Known };

/** "123 SAMPLE ST" as a person writes it: "123 Sample St". */
const asWritten = (street: string) => street.trim().replace(/\s+/g, " ").toLowerCase().replace(/\b([a-z])/g, (c) => c.toUpperCase());

export default function ProjectAsk({ answer, onBack, onGo, known }: Props) {
  const [mode, setMode] = useState<"find" | "someone">("find");
  return (
    <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="mx-auto max-w-2xl px-5 pb-16 pt-5 sm:px-6 md:pt-12 lg:pb-24">
      <button
        type="button"
        onClick={onBack}
        aria-label={`${answer}. Change your answer`}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-border bg-secondary/60 py-1.5 pl-3 pr-4 text-[14px] text-foreground/80 transition-smooth hover:border-foreground/40"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> {answer}
      </button>
      <h1 className="mt-5 font-display text-[26px] font-semibold leading-[1.15] tracking-[-0.02em] min-[390px]:text-[26px] md:text-[26px]">
        {known ? (
          <>
            Planning work on {asWritten(known.street)}? <em className="not-italic text-muted-foreground">Let's find the three who fit.</em>
          </>
        ) : (
          <>
            Got a project in mind? <em className="not-italic text-muted-foreground">Let's find the three who fit.</em>
          </>
        )}
      </h1>
      {/* Don't ask twice: they already gave us the house, so say so, and only ask about the work. */}
      {known && <p className="mt-2 text-[16px] leading-snug text-muted-foreground">We already have the address and its permit history. Just tell us about the work.</p>}

      {/* The two answers, asked as a question: picking one isn't a submit. */}
      <p id="start-q" className="mt-7 text-[14px] font-semibold uppercase tracking-[0.14em] text-accent-soft-foreground">Where are you starting?</p>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-labelledby="start-q">
        {(
          [
            { k: "find", t: "Find me contractors who fit", d: "From who's done work like yours nearby", Icon: Search },
            { k: "someone", t: "I have someone in mind", d: "Look up their records", Icon: UserCheck },
          ] as const
        ).map((o) => {
          const on = mode === o.k;
          return (
            <button
              key={o.k}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => {
                setMode(o.k);
                if (o.k === "someone") track("find_someone_in_mind", { via: "opened" });
              }}
              className={`flex items-start gap-3 rounded-2xl border-2 px-4 py-3.5 text-left transition-smooth ${
                on ? "border-accent-soft-foreground bg-accent-soft/50" : "border-border bg-card hover:border-foreground/30"
              }`}
            >
              <span aria-hidden className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${on ? "border-accent-soft-foreground" : "border-foreground/25"}`}>
                {on && <span className="h-2.5 w-2.5 rounded-full bg-accent-soft-foreground" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-semibold text-foreground">{o.t}</span>
                <span className="block text-[14px] text-muted-foreground">{o.d}</span>
              </span>
              <o.Icon aria-hidden className={`mt-0.5 h-4 w-4 shrink-0 ${on ? "text-accent-soft-foreground" : "text-muted-foreground/60"}`} />
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {mode === "find" ? (
          <VisionBuilder key="find" onGo={onGo} known={known} />
        ) : (
          <SomeoneInMind key="someone" onGo={onGo} />
        )}
      </AnimatePresence>
    </motion.section>
  );
}

/** "I already have someone in mind": the thread they were sent, or one name. */
function SomeoneInMind({ onGo }: { onGo: (to: string) => void }) {
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (window.matchMedia?.("(pointer: fine)").matches) area.current?.focus({ preventScroll: true });
  }, []);
  const box = "rounded-3xl border border-[#EBEBEB] bg-card p-5 shadow-soft md:p-6";
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 grid gap-3">
      <form
        className={box}
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return area.current?.focus();
          track("find_someone_in_mind", { via: "thread" });
          onGo(shortlistUrl({ text }));
        }}
      >
        <p className="flex items-center gap-2 text-[16px] font-semibold">
          <ClipboardPaste className="h-4 w-4 text-accent-soft-foreground" /> Paste the thread
        </p>
        <p className="mt-0.5 text-[14px] text-muted-foreground">From WhatsApp, Nextdoor or Reddit. We'll pull out every name and read each one's city record.</p>
        <textarea
          ref={area}
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          placeholder={'"We used Bay Builders for our kitchen, really happy…"'}
          aria-label="The thread"
          className="mt-3 w-full resize-none rounded-xl border border-border bg-background px-4 py-3 text-[16px] outline-none transition-smooth focus:border-foreground"
        />
        <button type="submit" className="mt-3 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-foreground px-5 text-[15px] font-semibold text-background transition-smooth hover:bg-foreground/90">
          Read these names <ArrowRight className="h-4 w-4" />
        </button>
      </form>
      <form
        className={box}
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          track("find_someone_in_mind", { via: "name" });
          onGo(shortlistUrl({ name }));
        }}
      >
        <p className="flex items-center gap-2 text-[16px] font-semibold">
          <Search className="h-4 w-4 text-accent-soft-foreground" /> Or look up one contractor
        </p>
        <div className="mt-3 flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Their name or company"
            aria-label="Contractor's name or company"
            className="h-[50px] min-w-0 flex-1 rounded-xl border border-border bg-background px-4 text-[16px] outline-none transition-smooth focus:border-foreground"
          />
          <button type="submit" className="inline-flex h-[50px] shrink-0 items-center gap-1.5 rounded-xl border border-foreground px-4 text-[15px] font-semibold transition-smooth hover:bg-foreground hover:text-background">
            Look up
          </button>
        </div>
      </form>
    </motion.div>
  );
}

const TILE_ICON: Partial<Record<PartKey, LucideIcon>> = { whole: Home, kitchen: CookingPot, bathroom: Bath, adu: HousePlus, garage: Car, roof: Umbrella };
const TILE_SUB: Partial<Record<PartKey, string>> = {
  whole: "Down to the studs, or room by room",
  kitchen: "One room, or a few",
  bathroom: "One room, or a few",
  adu: "Build out or add on",
  garage: "Into a room or a home",
  roof: "Repair or replace",
};

type Ask = "job" | "vibe" | "where";

/**
 * Their vision, written as they answer. One question at a time; the sentence
 * above is theirs. The whole range fits in it: a whole home, a few rooms (each
 * with its own goal, "my bathroom like a spa"), one big job, or just one trade.
 */
function VisionBuilder({ onGo, known }: { onGo: (to: string) => void; known?: Known }) {
  const [ask, setAsk] = useState<Ask>("job");
  const [scope, setScope] = useState<Scope>([]);
  // The part whose goal is being asked: the first, or a room they added.
  const [cur, setCur] = useState(0);
  const [words, setWords] = useState("");
  const [writing, setWriting] = useState(false);
  // A home they came from: the address is already theirs, filled in, never asked again.
  const [street, setStreet] = useState(known ? asWritten(known.street) : "");
  const [zip, setZip] = useState(known?.zip ?? "");
  const [nudge, setNudge] = useState<string | null>(null);
  // Hovering an answer (on a computer) tries it in the sentence first.
  const [peekPart, setPeekPart] = useState<PartKey | null>(null);
  const [peekVibe, setPeekVibe] = useState<string | null>(null);
  const streetRef = useRef<HTMLInputElement>(null);
  const fine = () => window.matchMedia?.("(pointer: fine)").matches;

  const part = scope[cur] ? PARTS[scope[cur].key] : null;
  // What the sentence shows: their own words as they type them.
  const live: Scope = scope.map((p, i) => (i === cur && writing ? { key: p.key, words } : p));
  const rooms = scope.length > 0 && PARTS[scope[0].key].group === "room";

  const toWhere = () => {
    setWriting(false);
    setWords("");
    setAsk("where");
    // On a computer, straight into the address. On a phone, no surprise keyboard.
    if (fine()) setTimeout(() => streetRef.current?.focus(), 250);
  };
  // With the address already known, the last answer about the work is the last question.
  const knownOk = looksLikeStreet(street) && /^\d{5}$/.test(zip.trim()) && !!known;
  const next = (sc: Scope = scope) => (knownOk ? go(sc) : toWhere());
  const askGoal = (i: number) => {
    setCur(i);
    const p = scope[i];
    setWriting(!!p?.words);
    setWords(p?.words ?? "");
    setAsk("vibe");
  };
  const setPick = (i: number, p: Pick) => setScope((s) => s.map((x, j) => (j === i ? p : x)));
  const pickPart = (k: PartKey) => {
    if (scope[0]?.key !== k) setScope([{ key: k }]);
    setCur(0);
    setWriting(false);
    setWords("");
    setNudge(null);
    setAsk("vibe");
  };
  // Feelings stack: "brighter and easier to cook in". Tap as many as fit (up to three), then Next.
  const pickVibe = (v: string) => {
    if (!part) return;
    setWriting(false);
    setPick(cur, toggleVibe(scope[cur] ?? { key: part.key }, v));
  };
  const sameAgain = () => {
    // "brighter, too": the room before's goal, carried over in one tap.
    const prev = scope[cur - 1];
    const g = prev ? goalOf(prev) : null;
    if (!part || !g) return;
    const labels = prev.words ? [] : vibesOf(prev).map((k) => PARTS[prev.key].vibes.find((v) => v.key === k)!.label);
    const keys = labels.map((l) => part.vibes.find((x) => x.label === l)?.key);
    setWriting(false);
    setPick(cur, labels.length && keys.every(Boolean) ? { key: part.key, vibe: keys.join(",") } : { key: part.key, words: g });
  };
  const addRoom = (k: PartKey) => {
    track("find_room_added", { room: k, rooms: scope.length + 1 });
    setScope((s) => [...s, { key: k }]);
    setCur(scope.length);
    setWriting(false);
    setWords("");
    setAsk("vibe");
  };
  const removeRoom = (i: number) => {
    setScope((s) => s.filter((_, j) => j !== i));
    setCur(0);
  };
  const toWhole = () => {
    track("find_whole_home_chosen", { from: scope.map((p) => p.key).join("+") });
    const whole: Scope = [{ key: "whole", vibe: "rooms" }];
    setScope(whole);
    setCur(0);
    next(whole);
  };
  const saveWords = () => {
    const said = part && ownWords(words) ? scope.map((x, j) => (j === cur ? { key: part.key, words: ownWords(words) } : x)) : scope;
    setScope(said);
    next(said);
  };

  const go = (sc: Scope = scope, at = { street, zip }) => {
    const { street: st, zip: z } = at;
    if (!sc.length) return setAsk("job");
    if (!looksLikeStreet(st)) {
      streetRef.current?.focus();
      return setNudge("Add the house number and street, like 123 Sample St.");
    }
    if (!/^\d{5}$/.test(z.trim())) return setNudge("Add the 5-digit ZIP.");
    const first = sc[0];
    track("find_started", { job: first.key, rooms: sc.length, vibe: ownWords(first.words) ? "own_words" : (first.vibe ?? "none"), address: known ? "carried" : "typed" });
    if (!isSanJoseZip(z)) return onGo(`/next?${new URLSearchParams({ zip: z.trim(), from: "home" }).toString()}`);
    onGo(scopeUrl(st, z, sc));
  };

  // Picked from the city's list: street and ZIP exact, so straight on to the three. No ZIP on file: they add it.
  const zipRef = useRef<HTMLInputElement>(null);
  const suggest = useStreetSuggest(
    street,
    (a) => {
      setStreet(a.street);
      setNudge(null);
      if (a.zip) {
        setZip(a.zip);
        go(scope, { street: a.street, zip: a.zip });
      } else zipRef.current?.focus();
    },
    "project",
  );

  // A word in their sentence: filled, it's theirs (tap to change); empty, a soft blank waiting.
  const slot = (id: string, text: string | null, blank: string, onTap: () => void, active: boolean, peek?: string | null, ghosts?: string[]) => (
    // Inline text, not a <button>: Chrome lays buttons out as blocks, so a long answer would push the period to its own line.
    <span
      key={id}
      role="button"
      tabIndex={0}
      onClick={onTap}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onTap();
        }
      }}
      aria-label={text ? `${text}. Change it` : blank}
      className={`cursor-pointer rounded-md outline-none focus-visible:ring-2 focus-visible:ring-accent/50 px-0.5 text-left align-baseline transition-colors [box-decoration-break:clone] ${text ? "underline decoration-accent decoration-2 underline-offset-[6px] hover:bg-accent-soft/60" : ""}`}
    >
      {text ? (
        <motion.span key={text} initial={{ opacity: 0, y: 6, filter: "blur(4px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.35 }}>
          {text}
        </motion.span>
      ) : peek ? (
        <span className="text-foreground/25">{peek}</span>
      ) : active && ghosts?.length ? (
        <Ghost words={ghosts} />
      ) : (
        <span className={`inline-block h-[0.9em] w-[3.2em] translate-y-[0.12em] rounded-md ${active ? "animate-pulse bg-accent/35" : "bg-foreground/10"}`} />
      )}
    </span>
  );
  const peekOf = (i: number) => (i === cur && peekVibe && part ? part.vibes.find((v) => v.key === peekVibe)?.label ?? null : null);

  // The sentence, clause by clause: "I'd love my kitchen to feel more open, and my bathroom like a spa."
  const first = live[0] ? PARTS[live[0].key] : peekPart ? PARTS[peekPart] : null;
  const clauses = live.slice(1).map((p, j) => {
    const i = j + 1;
    const m = PARTS[p.key];
    const editing = ask === "vibe" && cur === i;
    const g = laterGoal(p, live[i - 1]) ?? (editing ? null : "too");
    return (
      <span key={`${p.key}-${i}`}>
        {i === live.length - 1 ? ", and my " : ", my "}
        {slot(`n${i}`, m.noun, m.noun, () => askGoal(i), false)} {slot(`g${i}`, g, "How you'd like it", () => askGoal(i), editing, peekOf(i), writing ? undefined : m.vibes.map((v) => v.label))}
      </span>
    );
  });

  const place = street.trim() ? `${street.trim().replace(/\s+/g, " ")}${zip.length === 5 ? `, ${zip}` : ""}` : null;
  const steps: Ask[] = knownOk && ask !== "where" ? ["job", "vibe"] : ["job", "vibe", "where"];
  const input =
    "h-[54px] min-w-0 rounded-2xl border border-border bg-background px-4 text-[16px] outline-none transition-smooth placeholder:text-muted-foreground/70 focus:border-foreground focus:ring-2 focus:ring-foreground/10";
  const chip = (on: boolean) => `min-h-[46px] rounded-full border px-4 text-[15px] transition-colors duration-100 active:scale-[0.98] ${on ? "border-foreground bg-foreground text-background" : "border-border bg-background hover:border-foreground/40"}`;
  const chosen = scope[cur] ? vibesOf(scope[cur]) : [];
  const answered = !writing && (chosen.length > 0 || !!ownWords(scope[cur]?.words));
  const prevGoal = cur > 0 && scope[cur - 1] ? goalOf(scope[cur - 1]) : null;

  return (
    <motion.form
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      onSubmit={(e) => {
        e.preventDefault();
        if (ask === "vibe") return saveWords();
        go();
      }}
      className="mt-4 overflow-hidden rounded-3xl border border-[#EBEBEB] bg-card shadow-soft"
    >
      {/* Their vision, writing itself. */}
      <div className="bg-gradient-to-b from-accent-soft/50 to-transparent px-5 pb-4 pt-5 md:px-7 md:pt-6">
        <div className="flex items-center justify-between">
          <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-accent-soft-foreground">Your project, in your words</p>
          <div className="flex gap-1.5" aria-hidden>
            {steps.map((x, i) => (
              <span key={x} className={`h-1.5 rounded-full transition-all duration-300 ${i <= steps.indexOf(ask) ? "w-5 bg-accent" : "w-1.5 bg-foreground/15"}`} />
            ))}
          </div>
        </div>
        <p aria-live="polite" className="mt-3 font-display text-[26px] font-semibold leading-[1.4] tracking-[-0.01em] md:text-[26px]">
          {first ? first.before : "I'd love my"} {slot("n0", live[0] ? first!.noun : null, "Pick your project", () => setAsk("job"), ask === "job", peekPart ? PARTS[peekPart].noun : null, JOB_GHOSTS)}
          {live[0] && (
            <>
              {first!.link ? ` ${first!.link} ` : " "}
              {slot("g0", goalOf(live[0]), "How you'd like it", () => askGoal(0), ask === "vibe" && cur === 0, peekOf(0), writing ? undefined : first!.vibes.map((v) => v.label))}
            </>
          )}
          {clauses}.
          {(ask === "where" || place) && (
            <>
              {" "}
              It's at {slot("where", place, "Your address", toWhere, ask === "where", null, ["your address"])}.
            </>
          )}
        </p>
      </div>

      {/* One question at a time. */}
      <div className="px-5 pb-5 md:px-7 md:pb-7">
        <AnimatePresence mode="wait">
          {ask === "job" && (
            <motion.div key="job" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22 }}>
              <p className="text-[16px] font-semibold">Which part of your home?</p>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label="Your project">
                {PROJECT_TILES.map((k) => {
                  const Icon = TILE_ICON[k] ?? Wrench;
                  const on = scope[0]?.key === k;
                  return (
                    <ChoiceTile
                      key={k}
                      Icon={Icon}
                      title={PARTS[k].label}
                      hint={TILE_SUB[k]}
                      on={on}
                      onClick={() => {
                        setPeekPart(null);
                        pickPart(k);
                      }}
                      onMouseEnter={() => !scope.length && setPeekPart(k)}
                      onMouseLeave={() => setPeekPart(null)}
                    />
                  );
                })}
              </div>
              {/* The other end of the range: just one part of the work. */}
              <p className="mt-5 text-[14px] text-muted-foreground">Or just one part of it</p>
              <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Just one trade">
                {[...MATCHED_TRADES, "other" as const].map((k) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={scope[0]?.key === k}
                    onClick={() => {
                      setPeekPart(null);
                      pickPart(k);
                    }}
                    onMouseEnter={() => !scope.length && setPeekPart(k)}
                    onMouseLeave={() => setPeekPart(null)}
                    className={`min-h-[40px] rounded-full border px-3.5 text-[14px] transition-colors duration-100 active:scale-[0.98] ${
                      scope[0]?.key === k ? "border-foreground bg-foreground text-background" : "border-border bg-background/60 text-foreground/85 hover:border-foreground/40"
                    }`}
                  >
                    {k === "other" ? "Something else" : PARTS[k].label}
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {ask === "vibe" && part && (
            <motion.div key={`vibe-${cur}-${part.key}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22 }}>
              <p className="text-[16px] font-semibold">{cur > 0 ? `And the ${part.short}?` : part.ask}</p>
              <p className="text-[14px] text-muted-foreground">Pick any that fit.</p>
              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={part.ask}>
                {prevGoal && (
                  <button type="button" onClick={sameAgain} aria-pressed={!writing && !!scope[cur] && goalOf(scope[cur]) === prevGoal} className={chip(!writing && !!scope[cur] && goalOf(scope[cur]) === prevGoal)}>
                    {prevGoal}, too
                  </button>
                )}
                {part.vibes
                  .filter((v) => v.label !== prevGoal)
                  .map((v) => (
                    <button
                      key={v.key}
                      type="button"
                      aria-pressed={!writing && chosen.includes(v.key)}
                      onClick={() => {
                        setPeekVibe(null);
                        pickVibe(v.key);
                      }}
                      onMouseEnter={() => !chosen.length && !writing && setPeekVibe(v.key)}
                      onMouseLeave={() => setPeekVibe(null)}
                      className={chip(!writing && chosen.includes(v.key))}
                    >
                      {v.label}
                    </button>
                  ))}
                {!writing && (
                  <button
                    type="button"
                    onClick={() => setWriting(true)}
                    className="inline-flex min-h-[46px] items-center gap-1.5 rounded-full border border-dashed border-accent/60 bg-accent-soft/40 px-4 text-[15px] text-accent-soft-foreground transition-colors hover:bg-accent-soft"
                  >
                    <PenLine className="h-4 w-4" /> In my own words
                  </button>
                )}
              </div>
              {writing && (
                <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="mt-3 flex gap-2">
                  <input
                    autoFocus
                    value={words}
                    onChange={(e) => setWords(e.target.value.slice(0, 80))}
                    placeholder={part.hint}
                    aria-label={part.ask}
                    enterKeyHint="next"
                    className={`${input} flex-1`}
                  />
                  <button type="submit" disabled={!ownWords(words)} className="inline-flex h-[54px] shrink-0 items-center gap-1.5 rounded-2xl bg-foreground px-5 text-[15px] font-semibold text-background transition-smooth hover:bg-foreground/90 disabled:opacity-40">
                    Next <ArrowRight className="h-4 w-4" />
                  </button>
                </motion.div>
              )}
              {/* More than one room, asked here, before the address: each one tap, each with its own goal. */}
              {rooms && !writing && (
                <div className="mt-5 flex flex-wrap items-center gap-1.5 border-t border-border/70 pt-4">
                  <span className="mr-1 text-[14px] text-muted-foreground">{scope.length > 1 ? "Also doing" : "Doing more rooms too?"}</span>
                  {scope.slice(1).map((p, j) => (
                    <span key={p.key} className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-foreground/30 bg-accent-soft/40 pl-3.5 pr-1 text-[14px]">
                      {PARTS[p.key].label}
                      <button type="button" onClick={() => removeRoom(j + 1)} aria-label={`Remove the ${PARTS[p.key].short}`} className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                  {canAddRoom(scope)
                    ? roomsLeft(scope).map((k) => (
                        <button key={k} type="button" onClick={() => addRoom(k)} className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-dashed border-border px-3.5 text-[14px] text-foreground/80 transition-colors hover:border-foreground/40 hover:text-foreground">
                          <Plus className="h-3.5 w-3.5" /> {PARTS[k].label}
                        </button>
                      ))
                    : (
                        <button type="button" onClick={toWhole} className="inline-flex min-h-[38px] items-center gap-1 rounded-full px-2 text-[14px] font-semibold text-accent-soft-foreground underline-offset-4 hover:underline">
                          More than that? Make it the whole home <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                </div>
              )}
              {answered ? (
                <motion.button
                  type="button"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  onClick={() => next()}
                  className="mt-4 inline-flex min-h-[50px] items-center gap-1.5 rounded-2xl bg-foreground px-6 text-[15px] font-semibold text-background transition-smooth hover:bg-foreground/90"
                >
                  {knownOk ? "Show me the three who fit" : chosen.length >= MAX_VIBES ? "That's it" : "Next"} <ArrowRight className="h-4 w-4" />
                </motion.button>
              ) : (
                !writing && (
                  <button type="button" onClick={() => next()} className="mt-3 min-h-[40px] text-[14px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                    Skip, I'll explain later
                  </button>
                )
              )}
            </motion.div>
          )}

          {ask === "where" && (
            <motion.div key="where" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22 }}>
              <p className="text-[16px] font-semibold">Where's home?</p>
              <p className="text-[14px] text-muted-foreground">We match it to who's done this work near you.</p>
              <div className="mt-3 grid grid-cols-[minmax(0,1fr)_100px] gap-2">
                <div className="relative min-w-0">
                  <input
                    ref={streetRef}
                    value={street}
                    onChange={(e) => {
                      setStreet(e.target.value);
                      setNudge(null);
                    }}
                    placeholder="Street address"
                    aria-label="House number and street"
                    autoComplete="off"
                    enterKeyHint="next"
                    {...suggest.inputProps}
                    className={`${input} w-full`}
                  />
                  {suggest.list}
                </div>
                <input
                  ref={zipRef}
                  value={zip}
                  onChange={(e) => {
                    setZip(e.target.value.replace(/\D/g, "").slice(0, 5));
                    setNudge(null);
                  }}
                  placeholder="ZIP"
                  aria-label="ZIP code"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  enterKeyHint="go"
                  className={input}
                />
              </div>
              {nudge && <p className="mt-2.5 text-[14px] text-destructive">{nudge}</p>}
              <button
                type="submit"
                className="mt-4 inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-foreground px-6 text-center text-[16px] font-semibold leading-tight text-background shadow-lift transition-smooth hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 focus-visible:ring-offset-2"
              >
                Show me contractors who best fit my project <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
              <p className="mt-3 text-center text-[14px] text-muted-foreground">Free. From San José's permit records. No ads, no ratings.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.form>
  );
}

/** Rooms that read right after "I'd love my", to show what goes in the blank. */
const JOB_GHOSTS = PROJECT_TILES.filter((k) => PARTS[k].before === "I'd love my").map((k) => PARTS[k].noun);

/**
 * The waiting blank, filled with real answers that come and go, and a caret:
 * the sentence reads whole from the first second, and it's plain a word of
 * theirs goes here. Reduced motion holds the first one.
 */
function Ghost({ words }: { words: string[] }) {
  const still = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (still || words.length < 2) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % words.length), 1800);
    return () => window.clearInterval(id);
  }, [still, words.length]);
  return (
    <span className="relative whitespace-nowrap">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={words[i % words.length]}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.25 }}
          className="text-foreground/25"
        >
          {words[i % words.length]}
        </motion.span>
      </AnimatePresence>
      <span aria-hidden className="ml-0.5 inline-block h-[0.85em] w-[2px] translate-y-[0.1em] animate-pulse rounded bg-accent" />
    </span>
  );
}
