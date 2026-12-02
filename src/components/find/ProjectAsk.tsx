// The homepage's answer to "Fixing up or building out" (/?for=project): Haleo
// asks like a person would. "Got a project in mind?" Then:
//   • Find me contractors who fit (the main path): the project as a sentence
//     they finish in taps ("I'd love my [kitchen] to feel [more open]"), the
//     address written into it, and "Show me contractors who best fit my project".
//   • I already have someone in mind: paste a thread from WhatsApp, Nextdoor or
//     Reddit, or look one contractor up by name (both on /shortlist).
// No sample home here: the next screen is their own answer.
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ChevronDown, ClipboardPaste, Search } from "lucide-react";
import Chips from "@/components/find/Chips";
import { track } from "@/lib/analytics";
import { isSanJoseZip, looksLikeStreet } from "@/lib/houseLookup";
import { shortlistUrl } from "@/lib/homeGateway";
import { findUrl, JOB_TOKENS, MADLIB, vibeOf } from "@/lib/findFlow";
import type { JobKey } from "@/lib/projectCrews";

type Props = { answer: string; onBack: () => void; onGo: (to: string) => void };
type Token = "job" | "vibe" | null;

export default function ProjectAsk({ answer, onBack, onGo }: Props) {
  const [mode, setMode] = useState<"find" | "someone">("find");
  const [job, setJob] = useState<JobKey | null>(null);
  const [vibe, setVibe] = useState<string | null>(null);
  const [open, setOpen] = useState<Token>("job");
  const [street, setStreet] = useState("");
  const [zip, setZip] = useState("");
  const [nudge, setNudge] = useState<string | null>(null);
  const streetRef = useRef<HTMLInputElement>(null);

  const pickJob = (k: string) => {
    const next = k as JobKey;
    if (next !== job) setVibe(null);
    setJob(next);
    setNudge(null);
    setOpen("vibe");
  };
  const pickVibe = (k: string) => {
    setVibe(k);
    setOpen(null);
    // On a computer, straight on to the address. On a phone, no surprise keyboard.
    if (window.matchMedia?.("(pointer: fine)").matches) setTimeout(() => streetRef.current?.focus(), 150);
  };

  const go = () => {
    if (!job) {
      setOpen("job");
      return setNudge("Pick your project first.");
    }
    if (!looksLikeStreet(street)) return setNudge("Add the house number and street, like 1553 Ilikai Ave.");
    if (!/^\d{5}$/.test(zip.trim())) return setNudge("Add the 5-digit ZIP.");
    track("find_started", { job, vibe: vibe ?? "none" });
    if (!isSanJoseZip(zip)) return onGo(`/next?${new URLSearchParams({ zip: zip.trim(), from: "home" }).toString()}`);
    onGo(findUrl({ street, zip, job, vibe }));
  };

  const m = job ? MADLIB[job] : null;
  const token = (t: Exclude<Token, null>, text: string, empty: boolean) => (
    <button
      type="button"
      onClick={() => setOpen(open === t ? null : t)}
      aria-expanded={open === t}
      className={`mx-0.5 inline-flex items-baseline gap-1 rounded-lg px-1.5 align-baseline transition-colors duration-100 ${
        open === t ? "bg-accent text-foreground" : empty ? "bg-accent-soft text-accent-soft-foreground" : "text-foreground underline decoration-accent decoration-[3px] underline-offset-[6px] hover:bg-accent-soft"
      }`}
    >
      <em className={empty ? "not-italic" : "italic"}>{text}</em>
      <ChevronDown className={`h-[0.55em] w-[0.55em] shrink-0 self-center transition-transform ${open === t ? "rotate-180" : ""}`} strokeWidth={2.5} />
    </button>
  );

  const line = "h-[52px] min-w-0 border-0 border-b-2 border-foreground/25 bg-transparent px-1 font-display text-[22px] outline-none transition-smooth placeholder:text-foreground/35 focus:border-foreground md:text-[26px]";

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
          <motion.form
            key="find"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            onSubmit={(e) => {
              e.preventDefault();
              go();
            }}
            className="mt-4 rounded-[24px] border border-[#ebe4d6] bg-card p-5 shadow-soft md:p-7"
          >
            {/* The sentence they finish. */}
            <p className="font-display text-[25px] font-medium leading-[1.45] tracking-[-0.01em] md:text-[32px]">
              {m ? m.before : "I'd love"} {token("job", m ? m.noun : "my project", !m)}
              {m && (
                <>
                  {" "}
                  {m.link} {token("vibe", vibeOf(job!, vibe)?.label ?? "…", !vibe)}
                </>
              )}
              .
            </p>
            <AnimatePresence mode="wait">
              {open && (
                <motion.div key={open + (job ?? "")} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4">
                  {open === "job" ? (
                    <Chips big label="Your project" options={JOB_TOKENS.map((j) => ({ value: j.key, label: j.label }))} value={job} onPick={pickJob} />
                  ) : m ? (
                    <>
                      <Chips big label="How you'd like it" options={m.vibes.map((v) => ({ value: v.key, label: v.label }))} value={vibe} onPick={pickVibe} />
                      <button type="button" onClick={() => setOpen(null)} className="mt-2 min-h-[36px] text-[13px] text-muted-foreground underline-offset-4 hover:underline">
                        Skip this one
                      </button>
                    </>
                  ) : null}
                </motion.div>
              )}
            </AnimatePresence>

            {/* The address, as part of the sentence. */}
            <p className="mt-6 font-display text-[25px] font-medium leading-tight md:text-[32px]">It's at</p>
            <div className="mt-1 grid grid-cols-[minmax(0,1fr)_92px] items-end gap-3">
              <input
                ref={streetRef}
                value={street}
                onChange={(e) => {
                  setStreet(e.target.value);
                  setNudge(null);
                }}
                placeholder="your street address"
                aria-label="House number and street"
                autoComplete="address-line1"
                className={line}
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
                className={line}
              />
            </div>
            {nudge && <p className="mt-3 text-[13.5px] text-destructive">{nudge}</p>}

            <button
              type="submit"
              className="mt-6 inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-foreground px-6 text-center text-[16px] font-medium leading-tight text-background shadow-lift transition-smooth hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 focus-visible:ring-offset-2"
            >
              Show me contractors who best fit my project <ArrowRight className="h-4 w-4 shrink-0" />
            </button>
            <p className="mt-3 text-center text-[13px] text-muted-foreground">Free. From San José's permit records. No ads, no ratings.</p>
          </motion.form>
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
