// The homepage is a short conversation. First the value, in as few words as it
// takes: "Hiring a contractor? Skip the asking around." / "We find the three who
// fit. You make the call." The picture does the rest: the usual mess (a thread
// of 40 names, calls nobody returns, quotes that don't match) piles up around
// the example answer, then quietly steps back as the answer comes forward. Once,
// never looping. Then the one question,
// "What's the plan?", as three tiles (the project tile leads), with an example
// of the answer beside it and the three public sources under it.
// A project (?for=project) goes to its own conversation (ProjectAsk, then
// /find: docs/find-flow.md). The other answers (?for=buy|sell|look) shape the
// headline, the button, the sample, and the view of the house page they land
// on (src/lib/homeIntent.ts). The answer lives in the URL, so Back returns to
// the question and a link can open straight at one answer (?for=buy).
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, BadgeCheck, Check, ClipboardCheck, Download, FileSearch, FileText, Lock, Hammer, KeyRound, Lightbulb, MapPin, Signpost } from "lucide-react";
import { track } from "@/lib/analytics";
import Logo from "@/components/Logo";
import SiteHeader from "@/components/SiteHeader";
import { NAV } from "@/lib/nav";
import { isSanJoseZip, looksLikeStreet } from "@/lib/houseLookup";
import { INTENT_COPY, intentDestination, parseIntent, type Intent } from "@/lib/homeIntent";
import ProjectAsk from "@/components/find/ProjectAsk";
import { HOME_PRICE } from "@/lib/billing";

const EXAMPLE = { street: "5343 Lenora Ave", zip: "95124" };

// The kinds of documents a home's history holds, from the example house's real record.
const HISTORY_SAMPLE = [
  { kind: "Permit · 2025", what: "Addition and remodel" },
  { kind: "Inspection notice · 2025", what: "Final inspection, signed off" },
  { kind: "Permit · 2016", what: "New roof, no final sign-off" },
];

const Index = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const intent = parseIntent(params.get("for"));

  const choose = (i: Intent) => {
    track("home_intent_chosen", { intent: i });
    setParams({ for: i });
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <SiteHeader floating={false} />
      <main className="flex-1">
        {intent === "project" ? (
          <ProjectAsk answer={INTENT_COPY.project.answer} onBack={() => setParams({})} onGo={navigate} />
        ) : intent ? (
          <Answer intent={intent} onBack={() => setParams({})} onGo={navigate} />
        ) : (
          <Ask onChoose={choose} />
        )}
      </main>
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-7">
          <Logo />
          <div className="flex items-center gap-6 text-[14px] text-muted-foreground">
            <Link to="/pro" className="transition-smooth hover:text-foreground">
              {NAV.pro.label}
            </Link>
            <Link to="/next" className="transition-smooth hover:text-foreground">
              Not in San José?
            </Link>
            <span>© {new Date().getFullYear()} Haleo</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

// How it usually goes: the scraps of a search, as they pile up. Generic on
// purpose (no real names, numbers or businesses). Where each sits, and its tilt.
const THE_USUAL: { text: string; at: string; tilt: number }[] = [
  { text: "Anyone know a good contractor? · 43 replies", at: "left-0 top-0", tilt: -3 },
  { text: "Called 6. Two called back.", at: "right-0 top-[9%]", tilt: 3 },
  { text: "Who did your kitchen?", at: "left-[8%] top-[19%]", tilt: 2 },
  { text: "Voicemail full.", at: "right-[10%] top-[28%]", tilt: -4 },
  { text: "Is their license still active?", at: "left-0 top-[39%]", tilt: 2 },
  { text: "“My guy is great, DM me”", at: "right-[3%] top-[49%]", tilt: -2 },
  { text: "3 bids, 3 different scopes", at: "left-[12%] top-[60%]", tilt: -3 },
  { text: "Quotes: $18k · $41k · $26k", at: "right-[6%] top-[70%]", tilt: 2 },
  { text: "Site visit: Tue, 8 to 12. Again.", at: "left-[3%] top-[81%]", tilt: -2 },
  { text: "Still waiting on that estimate", at: "right-0 bottom-0", tilt: 3 },
];

const TILES: { intent: Intent; Icon: typeof Hammer }[] = [
  { intent: "project", Icon: Hammer },
  { intent: "buy", Icon: KeyRound },
  { intent: "sell", Icon: Signpost },
];

/** Step one: the promise in two lines, the one question as the hero, and the product beside it. */
function Ask({ onChoose }: { onChoose: (i: Intent) => void }) {
  const [primary, ...rest] = TILES;
  const tile = (t: (typeof TILES)[number], big: boolean) => {
    const c = INTENT_COPY[t.intent];
    return (
      <button
        type="button"
        onClick={() => onChoose(t.intent)}
        className={`group flex h-full w-full text-left transition-smooth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 ${
          big
            ? "items-center gap-4 rounded-3xl border border-border bg-card p-5 shadow-lift hover:border-foreground/40 sm:p-6"
            : "flex-col gap-3 rounded-3xl border border-border bg-card p-4 hover:border-foreground/40 sm:p-5"
        }`}
      >
        <span className={`grid shrink-0 place-items-center rounded-2xl ${big ? "h-14 w-14 bg-accent text-foreground" : "h-11 w-11 bg-accent-soft text-accent-soft-foreground"}`}>
          <t.Icon className={big ? "h-6 w-6" : "h-5 w-5"} strokeWidth={1.9} />
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block font-display font-semibold leading-tight ${"text-[16px]"}`}>{c.answer}</span>
          <span className={`mt-1 block text-[14px] leading-snug $text-muted-foreground`}>{c.hint}</span>
        </span>
        {big && <ArrowRight className="h-5 w-5 shrink-0 text-foreground transition-smooth group-hover:translate-x-1" />}
      </button>
    );
  };

  return (
    <section className="mx-auto grid max-w-6xl gap-10 px-5 pb-14 pt-4 sm:px-6 md:pt-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-center lg:gap-16 lg:pb-20 lg:pt-14">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <h1 className="font-display text-[26px] font-semibold leading-[1.15] tracking-[-0.025em] md:text-[26px]">
          Hiring a contractor?
          <br />
          <span className="text-muted-foreground">Skip the asking around.</span>
        </h1>
        <p className="mt-3 text-[16px] leading-snug text-foreground/75">We find the three who fit. You make the call.</p>

        <h2 className="mt-8 text-[14px] font-semibold uppercase tracking-[0.1em] text-muted-foreground md:mt-10">What's the plan?</h2>
        <div className="mt-3 grid gap-2.5">
          {tile(primary, true)}
          <div className="grid grid-cols-2 gap-2.5">{rest.map((t) => <div key={t.intent}>{tile(t, false)}</div>)}</div>
        </div>
        <p className="mt-4 text-[14px] text-muted-foreground">
          Just curious about your house?{" "}
          <button type="button" onClick={() => onChoose("look")} className="hit font-semibold text-foreground underline decoration-accent decoration-2 underline-offset-4 hover:decoration-foreground">
            Look it up
          </button>
        </p>
      </motion.div>

      <FromNoise>
        <ShortlistSample onOpen={() => onChoose("project")} />
      </FromNoise>

      {/* Proof: where every line comes from. */}
      <div className="lg:col-span-2">
        <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">We did the homework, from three public sources</p>
        <ul className="mt-3 grid gap-2.5 sm:grid-cols-3">
          {[
            { Icon: FileSearch, t: "San José permit records", d: "Who has done work like yours, and where" },
            { Icon: ClipboardCheck, t: "City inspection sign-offs", d: "Whether the city signed the work off" },
            { Icon: BadgeCheck, t: "State license board", d: "Whether a license is active" },
          ].map(({ Icon, t, d }) => (
            <li key={t} className="flex items-start gap-3 rounded-2xl border border-[#EBEBEB] bg-card/70 p-4">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-accent-soft-foreground" strokeWidth={1.9} />
              <span>
                <span className="block text-[14px] font-semibold">{t}</span>
                <span className="block text-[14px] leading-snug text-muted-foreground">{d}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[14px] text-muted-foreground">Free. No ads, no ratings. Your call, always.</p>
      </div>
    </section>
  );
}

/**
 * The picture: the scraps of a search pile up around the answer, then step back
 * and the answer comes forward. Plays once. With reduced motion, the end state.
 */
function FromNoise({ children }: { children: React.ReactNode }) {
  const still = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  // Plays when it comes into view: on a computer that's at load, on a phone when they scroll to it.
  const seen = useInView(ref, { once: true, amount: 0.4 });
  const play = !still && seen;
  const gap = 0.16;
  const settle = 0.2 + THE_USUAL.length * gap + 0.45;
  return (
    <figure ref={ref} className="relative isolate px-1 py-16 sm:px-4" aria-label="The usual search: a neighborhood thread, calls nobody returns, quotes that don't match, site visits. Then three who fit.">
      {THE_USUAL.map((n, i) => (
        <motion.span
          key={n.text}
          aria-hidden
          initial={still ? false : { opacity: 0, y: 6 }}
          animate={still ? { opacity: 0.4 } : play ? { opacity: [0, 1, 1, 0.4], y: 0 } : { opacity: 0, y: 6 }}
          transition={{
            opacity: { duration: settle + 0.6 - (0.2 + i * gap), times: [0, 0.1, 0.72, 1], ease: "easeOut", delay: 0.2 + i * gap },
            y: { duration: 0.25, delay: 0.2 + i * gap },
          }}
          style={{ rotate: n.tilt }}
          className={`absolute ${n.at} -z-10 whitespace-nowrap rounded-xl border border-[#E2E2E2] bg-card px-3 py-2 text-[12px] text-foreground/80 sm:text-[13px]`}
        >
          {n.text}
        </motion.span>
      ))}
      <motion.div
        initial={still ? false : { opacity: 0, y: 16 }}
        animate={still || play ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
        transition={{ duration: 0.5, ease: "easeOut", delay: still ? 0 : settle }}
      >
        {children}
      </motion.div>
    </figure>
  );
}

/**
 * The product, on the page: what a project's answer looks like, in the house
 * page's own shape (ProjectCrews: "Start here", fact chips, the home's
 * heads-up). An example, labelled as one, with made-up names: the facts are
 * the kind we show, not claims about real businesses.
 */
function ShortlistSample({ onOpen }: { onOpen: () => void }) {
  const chip = "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] leading-tight";
  return (
    <div className="relative isolate">
      <div className="overflow-hidden rounded-3xl border border-[#EBEBEB] bg-card shadow-lift">
        <div className="flex items-center justify-between gap-2 border-b border-border px-5 py-3.5">
          <span className="text-[14px] text-muted-foreground">
            <span className="font-semibold text-foreground">Kitchen remodel</span> · 95124
          </span>
          <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[12px] font-semibold text-muted-foreground">Example</span>
        </div>
        <div className="px-5 pb-4 pt-4">
          <p className="text-[12px] font-semibold uppercase tracking-[0.09em] text-accent-soft-foreground">Start here</p>
          <p className="mt-1 font-display text-[22px] font-semibold leading-tight">
            Alder &amp; Pine Builders
          </p>
          <p className="mt-1 text-[14px] leading-snug text-foreground/75">The most kitchen permits near you, the latest this October.</p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <span className={`${chip} bg-secondary`}>4 kitchen permits in 95124</span>
            <span className={`${chip} bg-sage-soft`}>
              <Check className="h-3 w-3 text-sage" strokeWidth={2.5} /> 9 city sign-offs
            </span>
            <span className={`${chip} bg-sage-soft`}>
              <MapPin className="h-3 w-3" /> Worked on your street
            </span>
          </div>
        </div>
        {[
          { n: "Marlow Remodeling", f: ["3 kitchen permits", "Latest Aug 2026"] },
          { n: "Brightline Construction", f: ["2 kitchen permits", "Also pulls electrical permits"] },
        ].map((r) => (
          <div key={r.n} className="flex items-center justify-between gap-3 border-t border-border px-5 py-3">
            <span className="min-w-0 truncate text-[14px] font-semibold">{r.n}</span>
            <span className="hidden shrink-0 gap-1.5 sm:flex">
              {r.f.map((x) => (
                <span key={x} className={`${chip} bg-secondary text-foreground/80`}>
                  {x}
                </span>
              ))}
            </span>
          </div>
        ))}
        <div className="flex items-start gap-2.5 bg-accent-soft px-5 py-3.5 text-[14px] leading-snug">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-accent-soft-foreground" />
          <span>
            <span className="font-semibold">An EV charger went in (2021).</span> <span className="text-foreground/75">We'll ask them to check panel capacity before they quote.</span>
          </span>
        </div>
        <button type="button" onClick={onOpen} className="group flex w-full items-center justify-between gap-2 border-t border-border px-5 py-3.5 text-left text-[14px] font-semibold transition-smooth hover:bg-secondary/60">
          Get yours: start with your address
          <ArrowRight className="h-4 w-4 transition-smooth group-hover:translate-x-0.5" />
        </button>
      </div>
    </div>
  );
}

/** Step two: written for their answer. One address, then the page made for it. */
function Answer({ intent, onBack, onGo }: { intent: Intent; onBack: () => void; onGo: (to: string) => void }) {
  const c = INTENT_COPY[intent];
  const [street, setStreet] = useState("");
  const [zip, setZip] = useState("");
  const [nudge, setNudge] = useState<string | null>(null);
  const streetRef = useRef<HTMLInputElement>(null);

  // On a computer, the cursor waits in the address box. On a phone, no surprise keyboard.
  useEffect(() => {
    if (window.matchMedia?.("(pointer: fine)").matches) streetRef.current?.focus({ preventScroll: true });
  }, [intent]);

  const read = (s: string, z: string, via: "form" | "example") => {
    if (!looksLikeStreet(s)) return setNudge("Add the house number and street, like 1553 Ilikai Ave.");
    if (!/^\d{5}$/.test(z.trim())) return setNudge("Add the 5-digit ZIP.");
    track("home_door_clicked", { door: "house", where: via === "example" ? `${intent}_example` : intent });
    // Outside San José: no dead end, a vote for their city.
    if (!isSanJoseZip(z)) return onGo(`/next?${new URLSearchParams({ zip: z.trim(), from: "home" }).toString()}`);
    onGo(intentDestination(intent, s.trim(), z.trim()));
  };

  const field =
    "h-[52px] min-w-0 rounded-xl border border-[#d9dcd5] bg-white px-4 text-[16px] outline-none transition-smooth placeholder:text-[#8b9089] focus:border-foreground focus:ring-2 focus:ring-foreground/10 sm:h-14";

  return (
    <motion.section
      key={intent}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto grid max-w-6xl gap-8 px-5 pb-16 pt-5 sm:px-6 md:pt-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center lg:gap-14 lg:pb-24"
    >
      <div>
        <button
          type="button"
          onClick={onBack}
          aria-label={`${c.answer}. Change your answer`}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-border bg-secondary/60 py-1.5 pl-3 pr-4 text-[14px] text-foreground/80 transition-smooth hover:border-foreground/40"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {c.answer}
        </button>
        <h1 className="mt-5 font-display text-[26px] font-semibold leading-[1.15] tracking-[-0.02em] min-[390px]:text-[26px] md:text-[26px]">{c.headline}</h1>
        <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-[#4b5049] md:mt-4 md:text-[16px]">{c.sub}</p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            read(street, zip, "form");
          }}
          className={`mt-6 max-w-xl rounded-[18px] border border-border bg-white p-3 shadow-[0_1px_2px_rgba(20,24,20,0.05),0_20px_50px_-26px_rgba(20,24,20,0.3)]`}
        >
          <div className="grid grid-cols-[minmax(0,1fr)_96px] gap-2 sm:grid-cols-[minmax(0,1fr)_104px_auto]">
            <input
              ref={streetRef}
              value={street}
              onChange={(e) => {
                setStreet(e.target.value);
                setNudge(null);
              }}
              placeholder={c.placeholder}
              aria-label="House number and street"
              autoComplete={intent === "buy" ? "off" : "address-line1"}
              className={field}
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
              autoComplete={intent === "buy" ? "off" : "postal-code"}
              className={field}
            />
            <button
              type="submit"
              className="col-span-2 inline-flex h-[52px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-foreground px-6 text-[16px] font-semibold text-background transition-smooth hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 focus-visible:ring-offset-2 sm:col-span-1 sm:h-14"
            >
              {c.cta} <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          {nudge && <p className="px-1 pt-2.5 text-[14px] text-destructive">{nudge}</p>}
        </form>
        <p className="mt-3 max-w-xl text-[14px] text-muted-foreground">Free. Straight from San José's records. No ads, no ratings.</p>
      </div>

      {/* Quietly, beside the main task: what a home's history holds, and that it's theirs for a small, one-time price. */}
      <aside className="rounded-3xl border border-border bg-card/70 p-5 md:p-6">
        <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-accent-soft-foreground">Inside a home's history</p>
        <p className="mt-1.5 font-display text-[22px] font-semibold leading-snug">
          Every permit and inspection notice, <em className="not-italic text-muted-foreground">each one a download.</em>
        </p>
        <ul className="mt-4 space-y-2">
          {HISTORY_SAMPLE.map((d, i) => (
            <li key={d.what} className={`flex items-center gap-3 rounded-xl bg-background px-3.5 py-2.5 ${i === HISTORY_SAMPLE.length - 1 ? "opacity-60" : ""}`}>
              <FileText className="h-4 w-4 shrink-0 text-accent-soft-foreground" strokeWidth={1.8} />
              <span className="min-w-0 flex-1">
                <span className="block text-[12px] uppercase tracking-[0.06em] text-muted-foreground">{d.kind}</span>
                <span className="block truncate text-[14px] font-semibold">{d.what}</span>
              </span>
              {i === HISTORY_SAMPLE.length - 1 ? <Lock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" /> : <Download className="h-4 w-4 shrink-0 text-foreground/60" />}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[14px] leading-snug text-muted-foreground">Or all of them in one PDF, for your home. {HOME_PRICE}, one time.</p>
        <button
          type="button"
          onClick={() => {
            track("home_door_clicked", { door: "house", where: `${intent}_history_sample` });
            onGo(`/house/history?${new URLSearchParams({ street: EXAMPLE.street, zip: EXAMPLE.zip, ...(intent === "buy" ? { as: "buyer" } : intent === "sell" ? { as: "seller" } : {}) }).toString()}`);
          }}
          className="group mt-2 inline-flex min-h-[40px] items-center gap-1 text-[14px] font-semibold text-accent-soft-foreground underline-offset-4 hover:underline"
        >
          See a sample home's history <ArrowRight className="h-3.5 w-3.5 transition-smooth group-hover:translate-x-0.5" />
        </button>
      </aside>
    </motion.section>
  );
}

export default Index;
