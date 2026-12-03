// The homepage's answer to "Fixing up or building out" (/?for=project): Haleo
// asks like a person would. "Got a project in mind?" Then:
//   • Find me contractors who fit (the main path): their vision, written as
//     they answer. One question at a time, the answers always in view, and the
//     sentence above writes itself: "I'd love my kitchen to feel like the heart
//     of the house. It's at 1553 Ilikai Ave." They can say it in their own words,
//     and tap any word in the sentence to change it. Then "Show me contractors
//     who best fit my project".
//   • I already have someone in mind: paste a thread from WhatsApp, Nextdoor or
//     Reddit, or look one contractor up by name (both on /shortlist).
// No sample home here: the next screen is their own answer.
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Bath, Car, ClipboardPaste, CookingPot, HousePlus, PenLine, Search, Umbrella, Wrench, type LucideIcon } from "lucide-react";
import { track } from "@/lib/analytics";
import { isSanJoseZip, looksLikeStreet } from "@/lib/houseLookup";
import { shortlistUrl } from "@/lib/homeGateway";
import { findUrl, JOB_TOKENS, MADLIB, ownWords, vibeLabel } from "@/lib/findFlow";
import type { JobKey } from "@/lib/projectCrews";

type Props = { answer: string; onBack: () => void; onGo: (to: string) => void };

export default function ProjectAsk({ answer, onBack, onGo }: Props) {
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
      <h1 className="mt-5 font-display text-[32px] font-medium leading-[1.06] tracking-[-0.02em] min-[390px]:text-[35px] md:text-[50px]">
        Got a project in mind? <em className="italic text-accent-soft-foreground">Let's find the three who fit.</em>
      </h1>

      {/* The two answers. The first is the main path. */}
      <div className="mt-6 grid gap-2 sm:grid-cols-[1.4fr_1fr]" role="radiogroup" aria-label="How can we help?">
        {(
          [
            { k: "find", t: "Find me contractors who fit", d: "From who's done work like yours nearby" },
            { k: "someone", t: "I have someone in mind", d: "Look up their records" },
          ] as const
        ).map((o) => (
          <button
            key={o.k}
            type="button"
            role="radio"
            aria-checked={mode === o.k}
            onClick={() => {
              setMode(o.k);
              if (o.k === "someone") track("find_someone_in_mind", { via: "opened" });
            }}
            className={`rounded-2xl border-2 px-4 py-3 text-left transition-smooth ${
              mode === o.k ? (o.k === "find" ? "border-foreground bg-foreground text-background shadow-lift" : "border-foreground bg-card") : "border-border bg-card/70 hover:border-foreground/40"
            }`}
          >
            <span className="block text-[16px] font-medium">{o.t}</span>
            <span className={`block text-[13px] ${mode === o.k && o.k === "find" ? "text-background/70" : "text-muted-foreground"}`}>{o.d}</span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {mode === "find" ? (
          <VisionBuilder key="find" onGo={onGo} />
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
  const box = "rounded-[24px] border border-[#ebe4d6] bg-card p-5 shadow-soft md:p-6";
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
        <p className="flex items-center gap-2 text-[16px] font-medium">
          <ClipboardPaste className="h-4 w-4 text-accent-soft-foreground" /> Paste the thread
        </p>
        <p className="mt-0.5 text-[13.5px] text-muted-foreground">From WhatsApp, Nextdoor or Reddit. We'll pull out every name and read each one's city record.</p>
        <textarea
          ref={area}
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          placeholder={'"We used Bay Builders for our kitchen, really happy…"'}
          aria-label="The thread"
          className="mt-3 w-full resize-none rounded-xl border border-border bg-background px-4 py-3 text-[16px] outline-none transition-smooth focus:border-foreground"
        />
        <button type="submit" className="mt-3 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-foreground px-5 text-[15.5px] font-medium text-background transition-smooth hover:bg-foreground/90">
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
        <p className="flex items-center gap-2 text-[16px] font-medium">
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
          <button type="submit" className="inline-flex h-[50px] shrink-0 items-center gap-1.5 rounded-xl border border-foreground px-4 text-[15px] font-medium transition-smooth hover:bg-foreground hover:text-background">
            Look up
          </button>
        </div>
      </form>
    </motion.div>
  );
}

const JOB_ICON: Record<JobKey, LucideIcon> = { kitchen: CookingPot, bathroom: Bath, adu: HousePlus, garage: Car, roof: Umbrella, other: Wrench };
const JOB_SUB: Record<JobKey, string> = {
  kitchen: "Remodel or refresh",
  bathroom: "Remodel or refresh",
  adu: "Build out or add on",
  garage: "Into a room or a home",
  roof: "Repair or replace",
  other: "Anything that needs a pro",
};

type Ask = "job" | "vibe" | "where";

/** Their vision, written as they answer. One question at a time; the sentence above is theirs. */
function VisionBuilder({ onGo }: { onGo: (to: string) => void }) {
  const [ask, setAsk] = useState<Ask>("job");
  const [job, setJob] = useState<JobKey | null>(null);
  const [vibe, setVibe] = useState<string | null>(null);
  const [words, setWords] = useState("");
  const [writing, setWriting] = useState(false);
  const [street, setStreet] = useState("");
  const [zip, setZip] = useState("");
  const [nudge, setNudge] = useState<string | null>(null);
  // Hovering an answer (on a computer) tries it in the sentence first.
  const [peekJob, setPeekJob] = useState<JobKey | null>(null);
  const [peekVibe, setPeekVibe] = useState<string | null>(null);
  const streetRef = useRef<HTMLInputElement>(null);
  const fine = () => window.matchMedia?.("(pointer: fine)").matches;

  const m = job ? MADLIB[job] : null;
  const said = job ? vibeLabel(job, vibe, writing ? words : null) : null;
  const toWhere = () => {
    setAsk("where");
    // On a computer, straight into the address. On a phone, no surprise keyboard.
    if (fine()) setTimeout(() => streetRef.current?.focus(), 250);
  };
  const pickJob = (k: JobKey) => {
    if (k !== job) {
      setVibe(null);
      setWords("");
      setWriting(false);
    }
    setJob(k);
    setNudge(null);
    setAsk("vibe");
  };
  const pickVibe = (k: string) => {
    setVibe(k);
    setWriting(false);
    setWords("");
    toWhere();
  };
  const ownWay = () => {
    setWriting(true);
    setVibe(null);
  };

  const go = () => {
    if (!job) return setAsk("job");
    if (!looksLikeStreet(street)) {
      streetRef.current?.focus();
      return setNudge("Add the house number and street, like 1553 Ilikai Ave.");
    }
    if (!/^\d{5}$/.test(zip.trim())) return setNudge("Add the 5-digit ZIP.");
    const w = writing ? ownWords(words) : null;
    track("find_started", { job, vibe: w ? "own_words" : (vibe ?? "none") });
    if (!isSanJoseZip(zip)) return onGo(`/next?${new URLSearchParams({ zip: zip.trim(), from: "home" }).toString()}`);
    onGo(findUrl({ street, zip, job, vibe, words: w }));
  };

  // A word in their sentence: filled, it's theirs (tap to change); empty, a soft blank waiting.
  const slot = (at: Ask, text: string | null, blank: string, peek?: string | null) => {
    const here = ask === at;
    return (
      <button
        type="button"
        onClick={() => (at === "where" ? toWhere() : setAsk(at))}
        aria-label={text ? `${text}. Change it` : blank}
        className={`rounded-md px-0.5 text-left align-baseline transition-colors ${text ? "italic text-accent-soft-foreground decoration-accent/50 decoration-dotted decoration-2 underline-offset-[6px] hover:bg-accent-soft/60 hover:underline" : ""}`}
      >
        {text ? (
          <motion.span key={text} initial={{ opacity: 0, y: 6, filter: "blur(4px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.35 }} className="inline">
            {text}
          </motion.span>
        ) : peek ? (
          <span className="italic text-accent-soft-foreground/45">{peek}</span>
        ) : (
          <span className={`inline-block h-[0.9em] w-[3.2em] translate-y-[0.12em] rounded-md ${here ? "animate-pulse bg-accent/35" : "bg-foreground/10"}`} />
        )}
      </button>
    );
  };

  const place = street.trim() ? `${street.trim().replace(/\s+/g, " ")}${zip.length === 5 ? `, ${zip}` : ""}` : null;
  const steps: Ask[] = ["job", "vibe", "where"];
  const input =
    "h-[54px] min-w-0 rounded-2xl border border-border bg-background px-4 text-[17px] outline-none transition-smooth placeholder:text-muted-foreground/70 focus:border-foreground focus:ring-2 focus:ring-foreground/10";

  return (
    <motion.form
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      onSubmit={(e) => {
        e.preventDefault();
        if (ask === "vibe") return toWhere();
        go();
      }}
      className="mt-4 overflow-hidden rounded-[24px] border border-[#ebe4d6] bg-card shadow-soft"
    >
      {/* Their vision, writing itself. */}
      <div className="bg-gradient-to-b from-accent-soft/50 to-transparent px-5 pb-4 pt-5 md:px-7 md:pt-6">
        <div className="flex items-center justify-between">
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-accent-soft-foreground">Your project, in your words</p>
          <div className="flex gap-1.5" aria-hidden>
            {steps.map((x, i) => (
              <span key={x} className={`h-1.5 rounded-full transition-all duration-300 ${i <= steps.indexOf(ask) ? "w-5 bg-accent" : "w-1.5 bg-foreground/15"}`} />
            ))}
          </div>
        </div>
        <p aria-live="polite" className="mt-3 font-display text-[25px] font-medium leading-[1.4] tracking-[-0.01em] md:text-[32px]">
          {m ? m.before : peekJob ? MADLIB[peekJob].before : "I'd love my"} {slot("job", m ? m.noun : null, "Pick your project", peekJob ? MADLIB[peekJob].noun : null)}
          {m && (
            <>
              {" "}
              {m.link} {slot("vibe", said, "How you'd like it", peekVibe ? MADLIB[job!].vibes.find((v) => v.key === peekVibe)?.label : null)}
            </>
          )}
          .
          {(ask === "where" || place) && (
            <>
              {" "}
              It's at {slot("where", place, "Your address")}.
            </>
          )}
        </p>
      </div>

      {/* One question at a time. */}
      <div className="px-5 pb-5 md:px-7 md:pb-7">
        <AnimatePresence mode="wait">
          {ask === "job" && (
            <motion.div key="job" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22 }}>
              <p className="text-[16px] font-medium">What are you dreaming about?</p>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label="Your project">
                {JOB_TOKENS.map((j) => {
                  const Icon = JOB_ICON[j.key];
                  const on = job === j.key;
                  return (
                    <button
                      key={j.key}
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        setPeekJob(null);
                        pickJob(j.key);
                      }}
                      onMouseEnter={() => !job && setPeekJob(j.key)}
                      onMouseLeave={() => setPeekJob(null)}
                      className={`group flex min-h-[88px] flex-col items-start justify-between rounded-2xl border p-3.5 text-left transition-smooth active:scale-[0.98] ${
                        on ? "border-foreground bg-foreground text-background" : "border-border bg-background hover:-translate-y-0.5 hover:border-foreground/40 hover:shadow-soft"
                      }`}
                    >
                      <Icon className={`h-5 w-5 ${on ? "text-accent" : "text-accent-soft-foreground"}`} strokeWidth={1.75} />
                      <span>
                        <span className="block text-[15.5px] font-medium leading-tight">{j.label}</span>
                        <span className={`block text-[12.5px] ${on ? "text-background/70" : "text-muted-foreground"}`}>{JOB_SUB[j.key]}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {ask === "vibe" && m && job && (
            <motion.div key={`vibe-${job}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22 }}>
              <p className="text-[16px] font-medium">{m.ask}</p>
              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={m.ask}>
                {m.vibes.map((v) => (
                  <button
                    key={v.key}
                    type="button"
                    aria-pressed={!writing && vibe === v.key}
                    onClick={() => {
                      setPeekVibe(null);
                      pickVibe(v.key);
                    }}
                    onMouseEnter={() => !vibe && !writing && setPeekVibe(v.key)}
                    onMouseLeave={() => setPeekVibe(null)}
                    className={`min-h-[46px] rounded-full border px-4 text-[15.5px] transition-colors duration-100 active:scale-[0.98] ${
                      !writing && vibe === v.key ? "border-foreground bg-foreground text-background" : "border-border bg-background hover:border-foreground/40"
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
                {!writing && (
                  <button type="button" onClick={ownWay} className="inline-flex min-h-[46px] items-center gap-1.5 rounded-full border border-dashed border-accent/60 bg-accent-soft/40 px-4 text-[15.5px] text-accent-soft-foreground transition-colors hover:bg-accent-soft">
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
                    placeholder={m.hint}
                    aria-label={m.ask}
                    enterKeyHint="next"
                    className={`${input} flex-1`}
                  />
                  <button type="submit" disabled={!ownWords(words)} className="inline-flex h-[54px] shrink-0 items-center gap-1.5 rounded-2xl bg-foreground px-5 text-[15px] font-medium text-background transition-smooth hover:bg-foreground/90 disabled:opacity-40">
                    Next <ArrowRight className="h-4 w-4" />
                  </button>
                </motion.div>
              )}
              <button type="button" onClick={toWhere} className="mt-3 min-h-[40px] text-[13.5px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                Skip, I'll explain later
              </button>
            </motion.div>
          )}

          {ask === "where" && (
            <motion.div key="where" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22 }}>
              <p className="text-[16px] font-medium">Where's home?</p>
              <p className="text-[13.5px] text-muted-foreground">We match it to who's done this work near you.</p>
              <div className="mt-3 grid grid-cols-[minmax(0,1fr)_100px] gap-2">
                <input
                  ref={streetRef}
                  value={street}
                  onChange={(e) => {
                    setStreet(e.target.value);
                    setNudge(null);
                  }}
                  placeholder="Street address"
                  aria-label="House number and street"
                  autoComplete="address-line1"
                  enterKeyHint="next"
                  className={input}
                />
                <input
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
              {nudge && <p className="mt-2.5 text-[13.5px] text-destructive">{nudge}</p>}
              <button
                type="submit"
                className="mt-4 inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-foreground px-6 text-center text-[16px] font-medium leading-tight text-background shadow-lift transition-smooth hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 focus-visible:ring-offset-2"
              >
                Show me contractors who best fit my project <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
              <p className="mt-3 text-center text-[13px] text-muted-foreground">Free. From San José's permit records. No ads, no ratings.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.form>
  );
}
