// The homepage says what Haleo is for in one breath, then shows it.
//
// What we learned (docs/homepage.md): finding contractors is easy, hiring the
// right one is the hard part, and that's where Haleo earns its keep: the scope
// written, the bids chased, every bid read, the permit watched. A tester in
// her 50s, remodeling, couldn't find that on the old page (a "Day 41" race,
// "Skip the asking around", "your best fit 3"). So now:
//   1. The promise, said plainly, and one button: start with my project.
//   2. What $49 gets you, step by step, each with a small example (WhatWeDo).
//   3. Who we call, in one sentence, and that nobody pays to be on the list.
//   4. The free doors, as one row of buttons.
// Second pass: "too wordy and cluttered". Every block is one line or a picture.
// A project (?for=project) goes to its own conversation (ProjectAsk, then
// /find: docs/find-flow.md). ?for=buy|sell open the address step for that
// view of the house page (src/lib/homeIntent.ts). The answer lives in the URL,
// so Back returns here and a link can open straight at one answer.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { track } from "@/lib/analytics";
import Logo from "@/components/Logo";
import SiteHeader from "@/components/SiteHeader";
import { NAV } from "@/lib/nav";
import { INTENT_COPY, parseIntent, type Intent } from "@/lib/homeIntent";
import ProjectAsk from "@/components/find/ProjectAsk";
import AddressStep from "@/components/home/AddressStep";
import WhatWeDo from "@/components/home/WhatWeDo";
import { CONCIERGE } from "../../supabase/functions/_shared/concierge";

/** A home they came here from (/house/history, or Back from /find): its address, so we don't ask again. */
const knownHome = (p: URLSearchParams) => {
  const street = p.get("street")?.trim() ?? "";
  const zip = p.get("zip")?.trim() ?? "";
  return street && /^\d{5}$/.test(zip) ? { street, zip } : undefined;
};

const Index = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const intent = parseIntent(params.get("for"));

  // Where they were on the homepage when they chose, so Back puts them there again
  // (the browser's own guess on a same-page Back landed ~330px down from the top).
  const leftAt = useRef<number | null>(null);
  const choose = (i: Intent) => {
    track("home_intent_chosen", { intent: i });
    // Just curious: straight to the house page, the one place to look a home up.
    if (i === "look") return navigate("/house");
    leftAt.current = window.scrollY;
    setParams({ for: i });
    window.scrollTo({ top: 0 });
  };
  // Back to the homepage from a step: exactly where they left it, or the top.
  const was = useRef(intent);
  useLayoutEffect(() => {
    if (was.current && !intent) {
      const y = leftAt.current ?? 0;
      window.scrollTo({ top: y });
      // The browser restores its own guess just after a Back; set ours once more after it.
      requestAnimationFrame(() => window.scrollTo({ top: y }));
    }
    was.current = intent;
  }, [intent]);
  // The step's own back button: the same as the browser's Back when they came from here,
  // so Back after it doesn't bounce them into the step again.
  const back = () => (leftAt.current !== null ? navigate(-1) : setParams({}));

  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <SiteHeader floating={false} />
      <main className="flex-1">
        {intent === "project" ? (
          <ProjectAsk answer={INTENT_COPY.project.answer} onBack={back} onGo={navigate} known={knownHome(params)} />
        ) : intent === "look" ? (
          // One place to look up a home: the house page (old links to ?for=look land there too).
          <Navigate to="/house" replace />
        ) : intent ? (
          <AddressStep intent={intent} onBack={back} onGo={navigate} />
        ) : (
          <Ask onChoose={choose} />
        )}
      </main>
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-7">
          <Logo />
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 whitespace-nowrap text-[14px] text-muted-foreground">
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

const primary =
  "inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-foreground px-6 text-[16px] font-semibold text-background shadow-lift transition-smooth hover:bg-foreground/90 sm:w-auto";

type Door = { id: string; label: string; href?: string; intent?: Intent };

/** For people who arrive holding something: a quote, a name, a home. Free, one tap each. */
const DOORS: Door[] = [
  { id: "quote", label: "Check a quote", href: NAV.quote.href },
  { id: "names", label: "Check names from neighbors", href: NAV.names.href },
  { id: "house", label: "Look up a home's permits", intent: "look" },
  { id: "buy", label: INTENT_COPY.buy.answer, intent: "buy" },
  { id: "sell", label: INTENT_COPY.sell.answer, intent: "sell" },
];

function Ask({ onChoose }: { onChoose: (i: Intent) => void }) {
  const navigate = useNavigate();
  const start = (from: "hero" | "sticky") => {
    track("home_start_project", { from });
    onChoose("project");
  };
  // One primary action per screen (docs/design-values.md): on a phone, once the hero's
  // button has scrolled away, the same button waits at the bottom of the screen.
  const heroButton = useRef<HTMLButtonElement>(null);
  // It steps aside again at the end, where the free doors are the choice and the footer needs the room.
  const doors = useRef<HTMLElement>(null);
  const [away, setAway] = useState(false);
  const [atEnd, setAtEnd] = useState(false);
  useEffect(() => {
    const el = heroButton.current;
    const end = doors.current;
    if (!el || !end || typeof IntersectionObserver === "undefined") return;
    const hero = new IntersectionObserver(([e]) => setAway(!e.isIntersecting && e.boundingClientRect.top < 0));
    const last = new IntersectionObserver(([e]) => setAtEnd(e.isIntersecting || e.boundingClientRect.top < 0));
    hero.observe(el);
    last.observe(end);
    return () => {
      hero.disconnect();
      last.disconnect();
    };
  }, []);
  const sticky = away && !atEnd;
  const h2 = "text-balance font-display text-[22px] font-semibold leading-tight tracking-[-0.015em]";

  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-4 sm:px-6 md:pt-10 lg:pt-14">
      <div
        aria-hidden={!sticky}
        className={`fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 px-5 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur transition-all duration-200 ease-out lg:hidden ${
          sticky ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-full opacity-0"
        }`}
      >
        <button type="button" tabIndex={sticky ? 0 : -1} onClick={() => start("sticky")} className={primary}>
          Start with my project <ArrowRight className="h-4 w-4" />
        </button>
        <p className="mt-1.5 text-center text-[12px] text-muted-foreground">Seeing the three is free.</p>
      </div>
      <section className="grid gap-10 lg:grid-cols-2 lg:items-start lg:gap-16">
        {/* The promise, and the one thing to do. */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="lg:sticky lg:top-24">
          <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">Remodeling in San José</p>
          <h1 className="mt-2 text-balance font-display text-[26px] font-semibold leading-[1.15] tracking-[-0.02em]">
            Finding a contractor is easy. <span className="text-muted-foreground">Hiring the right one is the hard part.</span>
          </h1>
          <p className="mt-3 max-w-[30rem] text-[16px] leading-[1.45]">
            Haleo does the hard part for you. We find three contractors who've done work like yours nearby, get their bids, and tell you what's fair and what's wrong in each one.
          </p>
          <button ref={heroButton} type="button" onClick={() => start("hero")} className={`${primary} mt-6`}>
            Start with my project <ArrowRight className="h-4 w-4" />
          </button>
          <p className="mt-3 max-w-[30rem] text-[14px] leading-snug text-muted-foreground">
            <span className="font-semibold text-foreground">Seeing the three is free.</span> Having us get and read their bids is {CONCIERGE.price}, refunded if none of them comes out.
          </p>
        </motion.div>

        <WhatWeDo />
      </section>

      {/* How the three are chosen, in one breath: the ranking crewsForJob (src/lib/projectCrews.ts) uses. */}
      <section aria-labelledby="who-we-call" className="mt-12 border-t border-border pt-8 lg:mt-14 lg:pt-10">
        <h2 id="who-we-call" className={h2}>Who we call</h2>
        <p className="mt-2 max-w-[40rem] text-[16px] leading-[1.45] text-muted-foreground">
          Three contractors from San José's permit records: who's worked on your street, done the most work like yours, and is still doing it.{" "}
          <span className="font-semibold text-foreground">Nobody pays to be on your list.</span>
        </p>
      </section>

      {/* Some people arrive holding something already. */}
      <section ref={doors} aria-labelledby="have-something" className="mt-10 border-t border-border pt-8 lg:pt-10">
        <h2 id="have-something" className={h2}>
          Already have a quote or a name? <span className="text-muted-foreground">Start there, free.</span>
        </h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {DOORS.map((d) => (
            <li key={d.id}>
              <button
                type="button"
                onClick={() => {
                  track("home_door_chosen", { door: d.id });
                  if (d.intent) onChoose(d.intent);
                  else if (d.href) navigate(d.href);
                }}
                className="min-h-[44px] rounded-full border border-border bg-card px-4 text-[15px] font-semibold transition-smooth hover:border-foreground/40"
              >
                {d.label}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default Index;
