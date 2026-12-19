// The homepage: Haleo, your permit sidekick. The hook is the one thing anyone with a home
// can try in a minute, project or not: read your home's history (free to peek, HOME_PRICE
// for the whole thing). Everything after it answers the next question they'd ask.
//
// Built on one rule (docs/homepage.md, "Hierarchy"): decide what they see first, then
// next, and where they leave.
//   1. The hook: a house keeps a diary; type your address. Beside it, a photo of a made-up
//      house with what the city's records would say about it, pinned on.
//   2. You decide, Haleo does the digging: the swimlane (Lanes).
//   3. What Haleo handles: photo tiles, each a door into its tool (Handles).
//   4. Hiring someone: one made-up job in four pictures (HowItWorks).
//   5. The old way, crossed out, and the line to tell a friend (OldWay).
//   6. The new kid on the block, and what we promise (NewKid, a dark band edge to edge).
//   7. Fair questions, then two prices and nothing else.
// Words: src/lib/homeCopy.ts (checked by homeCopy.test.ts). A project (?for=project)
// goes to its own conversation (ProjectAsk, then /find: docs/find-flow.md).
// ?for=buy|sell open the address step (src/lib/homeIntent.ts). The answer lives in
// the URL, so Back returns here and a link can open straight at one answer.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { track } from "@/lib/analytics";
import Logo from "@/components/Logo";
import SiteHeader from "@/components/SiteHeader";
import { NAV } from "@/lib/nav";
import { INTENT_COPY, parseIntent, type Intent } from "@/lib/homeIntent";
import ProjectAsk from "@/components/find/ProjectAsk";
import AddressStep from "@/components/home/AddressStep";
import { Doubts, Handles, HowItWorks, Lanes, NewKid, OldWay, Prices } from "@/components/home/HomeSections";
import { DISCLAIMER, HERO, HOUSE_NOTES } from "@/lib/homeCopy";
import { HOME_PRICE } from "@/lib/billing";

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

const wrap = "mx-auto max-w-6xl px-5 sm:px-6";
const gap = "mt-20 lg:mt-32";

function Ask({ onChoose }: { onChoose: (i: Intent) => void }) {
  const navigate = useNavigate();
  const start = (from: "hero" | "how" | "price") => {
    track("home_start_project", { from });
    onChoose("project");
  };
  // The hook: their address, straight to their home's history on /house (free to look up).
  const [street, setStreet] = useState("");
  const [zip, setZip] = useState("");
  const streetInput = useRef<HTMLInputElement>(null);
  const readHistory = (from: "hero" | "price") => {
    const s = street.trim();
    const z = zip.trim();
    track("home_history_started", { from, has_address: Boolean(s) });
    const q = new URLSearchParams();
    if (s) q.set("street", s);
    if (/^\d{5}$/.test(z)) q.set("zip", z);
    navigate(q.toString() ? `/house?${q}` : "/house");
  };

  // One primary action per screen (docs/design-values.md): on a phone, once the hero's
  // address box has scrolled away, a button that brings you back to it waits at the bottom.
  const hero = useRef<HTMLFormElement>(null);
  // It steps aside at the prices, which have their own buttons, and stays aside below them.
  const price = useRef<HTMLDivElement>(null);
  // Measured on scroll, not with IntersectionObserver: a fast fling (or End) can jump
  // past the prices without them ever intersecting, and the bar would stay up.
  const [sticky, setSticky] = useState(false);
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const el = hero.current;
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
  const backToBox = () => {
    track("home_history_started", { from: "sticky", has_address: false });
    window.scrollTo({ top: 0, behavior: "smooth" });
    window.setTimeout(() => streetInput.current?.focus({ preventScroll: true }), 350);
  };

  return (
    <div className="pb-20 lg:pb-28">
      <div
        aria-hidden={!sticky}
        className={`fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 px-5 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur transition-all duration-200 ease-out lg:hidden ${
          sticky ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-full opacity-0"
        }`}
      >
        <button type="button" tabIndex={sticky ? 0 : -1} onClick={backToBox} className={primary}>
          {HERO.sticky} <ArrowRight className="h-4 w-4" />
        </button>
        <p className="mt-1.5 text-center text-[12px] text-muted-foreground">{HERO.fine(HOME_PRICE)}</p>
      </div>

      {/* The hook, and the one thing to do: type your address. Beside it, a house with its diary pinned on. */}
      <section className={`${wrap} grid gap-10 pt-6 md:pt-10 lg:grid-cols-[1.1fr_minmax(0,0.9fr)] lg:items-center lg:gap-14 lg:pt-14`}>
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, ease: "easeOut" }}>
          <p className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[13px] font-semibold">
            <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden /> {HERO.eyebrow}
          </p>
          {/* The homepage's one headline may go past the 26px cap (docs/design-values.md). */}
          <h1 className="mt-5 text-balance font-display text-[44px] font-medium leading-[0.98] tracking-[-0.025em] sm:text-[60px] lg:text-[72px]">
            {HERO.title} <span className="block text-muted-foreground">{HERO.turn(HOME_PRICE)}</span>
          </h1>
          <p className="mt-6 max-w-[34rem] text-[17px] leading-[1.45] sm:text-[19px]">{HERO.sub}</p>

          <form
            ref={hero}
            onSubmit={(e) => {
              e.preventDefault();
              readHistory("hero");
            }}
            className="mt-8 flex max-w-[36rem] flex-col gap-2 rounded-[28px] border border-border bg-card p-2 shadow-lift sm:flex-row sm:items-center sm:rounded-full"
          >
            <label className="sr-only" htmlFor="hero-street">
              {HERO.street}
            </label>
            <input
              id="hero-street"
              ref={streetInput}
              value={street}
              onChange={(e) => setStreet(e.target.value)}
              placeholder={HERO.street}
              autoComplete="address-line1"
              className="min-h-[52px] min-w-0 flex-1 rounded-full bg-transparent px-4 text-[16px] outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-accent/40"
            />
            <span className="mx-4 h-px bg-border sm:mx-0 sm:h-7 sm:w-px" aria-hidden />
            <label className="sr-only" htmlFor="hero-zip">
              {HERO.zip}
            </label>
            <input
              id="hero-zip"
              value={zip}
              onChange={(e) => setZip(e.target.value.replace(/\D/g, "").slice(0, 5))}
              placeholder={HERO.zip}
              inputMode="numeric"
              autoComplete="postal-code"
              className="min-h-[52px] rounded-full bg-transparent px-4 text-[16px] outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-accent/40 sm:w-[5.5rem]"
            />
            <button type="submit" className="inline-flex min-h-[52px] shrink-0 items-center justify-center gap-2 rounded-full bg-foreground px-6 text-[16px] font-semibold text-background transition-smooth hover:bg-foreground/90">
              {HERO.button} <ArrowRight className="h-4 w-4" />
            </button>
          </form>
          <p className="mt-3 max-w-[36rem] px-2 text-[14px] leading-snug text-muted-foreground">{HERO.fine(HOME_PRICE)}</p>

          <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-3 text-[15px]">
            <span className="rounded-full bg-accent/15 px-3 py-1.5 font-semibold">{HERO.curious}</span>
            <span className="text-muted-foreground">
              {HERO.project}{" "}
              <button type="button" onClick={() => start("hero")} className="font-semibold text-foreground underline decoration-border underline-offset-[5px] transition-smooth hover:decoration-foreground">
                {HERO.projectLink}
              </button>
            </span>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay: 0.08, ease: "easeOut" }}>
          <HousePhoto />
        </motion.div>
      </section>

      <div className={`${wrap} ${gap}`}>
        <Lanes />
      </div>

      <div className={`${wrap} ${gap}`}>
        <Handles onOpen={(tile) => track("home_tile_opened", { tile })} />
      </div>

      <div className={`${wrap} ${gap}`}>
        <HowItWorks onStart={() => start("how")} />
      </div>

      <div className={`${wrap} ${gap}`}>
        <OldWay />
      </div>

      <div className={gap}>
        <NewKid />
      </div>

      <div className={`${wrap} ${gap}`}>
        <Doubts onOpen={(q) => track("home_faq_opened", { q })} />
      </div>

      {/* The exit: two prices, nothing hidden, each with its button. */}
      <div ref={price} className={`${wrap} ${gap}`}>
        <Prices onHome={() => readHistory("price")} onProject={() => start("price")} />
      </div>
    </div>
  );
}

/**
 * The hero picture: a photo of a made-up house with what the city's records would say
 * about it, pinned on like sticky notes. Labelled as made up, because it is.
 */
function HousePhoto() {
  const spots = ["left-3 top-12 sm:-left-6 sm:top-[14%]", "right-3 top-[44%] sm:-right-6", "left-3 bottom-[10%] sm:-left-4"];
  return (
    <figure className="relative mx-auto max-w-[30rem]" aria-label={`${HOUSE_NOTES.label}: ${HOUSE_NOTES.notes.join(". ")}`}>
      <div className="overflow-hidden rounded-[32px] bg-muted shadow-lift">
        <img src="/home/house.jpg" alt="" width={1000} height={1250} className="aspect-square h-full w-full object-cover sm:aspect-[4/5]" />
      </div>
      <span className="absolute right-4 top-4 rounded-full bg-background/90 px-2.5 py-1 text-[12px] font-semibold text-muted-foreground backdrop-blur">{HOUSE_NOTES.label}</span>
      {HOUSE_NOTES.notes.map((n, i) => (
        <motion.span
          key={n}
          aria-hidden
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.3 + i * 0.15, ease: "easeOut" }}
          className={`absolute flex max-w-[15rem] items-center gap-2 rounded-2xl bg-card px-3.5 py-2.5 text-[14px] font-semibold leading-snug shadow-lift ${spots[i]} ${i === 2 ? "border border-accent/60" : ""}`}
        >
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${i === 2 ? "bg-accent" : "bg-sage"}`} />
          {n}
        </motion.span>
      ))}
    </figure>
  );
}

const primary =
  "inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-foreground px-6 text-[16px] font-semibold text-background shadow-lift transition-smooth hover:bg-foreground/90 sm:w-auto";

export default Index;
