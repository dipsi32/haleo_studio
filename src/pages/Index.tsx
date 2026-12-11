// The homepage: Haleo is on the homeowner's side from "I want to remodel" to
// "I signed with confidence". The permit records are one of the tools, not the pitch.
//
// What we learned (docs/homepage.md): a tester in her 50s, remodeling, couldn't
// tell what we do; the next pass was too wordy. This one is built to land in five
// seconds:
//   1. The promise, the price, one button, and beside it a made-up shortlist.
//   2. How it works, in four cards.
//   3. A fair price can still cost you thousands: a made-up quote through the real
//      four-part verdict (VerdictCard), then what Haleo checks in every bid (CHECKS).
//   4. Why not a chatbot: what Haleo knows that a pasted page doesn't (CHATBOT).
//   5. Why Haleo: beside lead sites and the city portal, Haleo's column first.
//   5. The price, with exactly what it includes and the refund promise.
//   6. Fair questions, then the free doors for people holding a quote or a name.
//   The footer says what Haleo is and isn't (DISCLAIMER).
// Words: src/lib/homeCopy.ts (checked by homeCopy.test.ts). A project (?for=project)
// goes to its own conversation (ProjectAsk, then /find: docs/find-flow.md).
// ?for=buy|sell open the address step (src/lib/homeIntent.ts). The answer lives in
// the URL, so Back returns here and a link can open straight at one answer.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { track } from "@/lib/analytics";
import Logo from "@/components/Logo";
import SiteHeader from "@/components/SiteHeader";
import { NAV } from "@/lib/nav";
import { INTENT_COPY, parseIntent, type Intent } from "@/lib/homeIntent";
import ProjectAsk from "@/components/find/ProjectAsk";
import AddressStep from "@/components/home/AddressStep";
import { BidExample, Checks, Doubts, HowItWorks, NotAChatbot, Price, ShortlistExample, WhyHaleo } from "@/components/home/HomeSections";
import { DISCLAIMER, HERO, NAMES_LINE } from "@/lib/homeCopy";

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
        <div className="mx-auto max-w-6xl px-6 pt-7">
          <p className="max-w-[44rem] text-[14px] leading-snug text-muted-foreground">{DISCLAIMER}</p>
        </div>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 pb-7 pt-5">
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
  const start = (from: "hero" | "sticky" | "price") => {
    track("home_start_project", { from });
    onChoose("project");
  };
  // One primary action per screen (docs/design-values.md): on a phone, once the hero's
  // button has scrolled away, the same button waits at the bottom of the screen.
  const heroButton = useRef<HTMLButtonElement>(null);
  // It steps aside at the price, which has its own button, and stays aside below it.
  const price = useRef<HTMLDivElement>(null);
  // Measured on scroll, not with IntersectionObserver: a fast fling (or End) can jump
  // past the price without it ever intersecting, and the bar would stay up.
  const [sticky, setSticky] = useState(false);
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const el = heroButton.current;
      const end = price.current;
      if (!el || !end) return;
      setSticky(el.getBoundingClientRect().bottom < 0 && end.getBoundingClientRect().top > window.innerHeight);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-4 sm:px-6 md:pt-10 lg:pt-14">
      <div
        aria-hidden={!sticky}
        className={`fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 px-5 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur transition-all duration-200 ease-out lg:hidden ${
          sticky ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-full opacity-0"
        }`}
      >
        <button type="button" tabIndex={sticky ? 0 : -1} onClick={() => start("sticky")} className={primary}>
          {HERO.button} <ArrowRight className="h-4 w-4" />
        </button>
        <p className="mt-1.5 text-center text-[12px] text-muted-foreground">
          {HERO.sticky}
        </p>
      </div>

      {/* The promise and the one thing to do, beside what they'd get. */}
      <section className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-16">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, ease: "easeOut" }}>
          <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{HERO.eyebrow}</p>
          {/* The homepage's one headline may go past the 26px cap (docs/design-values.md). */}
          <h1 className="mt-3 text-balance font-display text-[30px] font-semibold leading-[1.1] tracking-[-0.025em] sm:text-[36px] lg:text-[40px]">
            {HERO.title} <span className="block text-muted-foreground">{HERO.turn}</span>
          </h1>
          <p className="mt-4 max-w-[32rem] text-[17px] leading-[1.45]">{HERO.sub}</p>
          <button ref={heroButton} type="button" onClick={() => start("hero")} className={`${primary} mt-6`}>
            {HERO.button} <ArrowRight className="h-4 w-4" />
          </button>
          <p className="mt-3 text-[15px] leading-snug text-muted-foreground">
            <span className="font-semibold text-foreground">{HERO.priceLead}</span> {HERO.priceRest}
          </p>
          <p className="mt-2 flex items-start gap-2 text-[15px] font-semibold leading-snug">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sage" aria-hidden /> {HERO.side}
          </p>
        </motion.div>
        <ShortlistExample />
      </section>

      <div className="mt-14 lg:mt-20">
        <HowItWorks />
      </div>

      <div className="mt-14 lg:mt-20">
        <BidExample
          onCheck={() => {
            track("home_door_chosen", { door: "quote_example" });
            navigate(NAV.quote.href);
          }}
        />
      </div>

      <div className="mt-14 lg:mt-20">
        <Checks />
      </div>

      <div className="mt-14 lg:mt-20">
        <NotAChatbot />
      </div>

      <div className="mt-14 lg:mt-20">
        <WhyHaleo />
      </div>

      <div ref={price} className="mt-14 lg:mt-20">
        <Price onStart={() => start("price")} />
      </div>

      <div className="mt-12 lg:mt-16">
        <Doubts onOpen={(q) => track("home_faq_opened", { q })} />
      </div>

      {/* Some people arrive holding something already. */}
      <section aria-labelledby="have-something" className="mt-12 border-t border-border pt-8 lg:mt-16 lg:pt-10">
        <h2 id="have-something" className="text-balance font-display text-[22px] font-semibold leading-tight tracking-[-0.015em]">
          Already have a quote or a name? <span className="text-muted-foreground">Start there, free.</span>
        </h2>
        <p className="mt-2 max-w-[40rem] text-[15px] leading-[1.45] text-muted-foreground">{NAMES_LINE}</p>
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
