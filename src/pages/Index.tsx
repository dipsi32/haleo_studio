// The homepage is a short conversation. First the value, in as few words as it
// takes: "Hiring a contractor" / "Skip the asking around." / "We do the digging.
// You choose from the few who fit your home." The picture does the rest
// (components/home/TwoWays): two neighbors, one asking around for weeks, one
// using Haleo, done in seconds. Once, never looping. Then it hands off:
// "Let's find yours. What are you working on?", as three tiles (the project tile leads), with the
// picture beside it and the three public sources under it.
// A project (?for=project) goes to its own conversation (ProjectAsk, then
// /find: docs/find-flow.md). The other answers (?for=buy|sell) shape the
// headline, the button, the sample, and the view of the house page they land
// on (src/lib/homeIntent.ts). "Just curious" goes straight to /house, the one place to look a home up. The answer lives in the URL, so Back returns to
// the question and a link can open straight at one answer (?for=buy).
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { BadgeCheck, ClipboardCheck, FileSearch, Hammer, KeyRound, Signpost } from "lucide-react";
import { track } from "@/lib/analytics";
import Logo from "@/components/Logo";
import SiteHeader from "@/components/SiteHeader";
import { NAV } from "@/lib/nav";
import { INTENT_COPY, parseIntent, type Intent } from "@/lib/homeIntent";
import ProjectAsk from "@/components/find/ProjectAsk";
import AddressStep from "@/components/home/AddressStep";
import ChoiceTile from "@/components/ChoiceTile";
import TwoWays from "@/components/home/TwoWays";
import PremiumStory from "@/components/find/PremiumStory";

const Index = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const intent = parseIntent(params.get("for"));

  const choose = (i: Intent) => {
    track("home_intent_chosen", { intent: i });
    // Just curious: straight to the house page, the one place to look a home up.
    if (i === "look") return navigate("/house");
    setParams({ for: i });
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <SiteHeader floating={false} />
      <main className="flex-1">
        {intent === "project" ? (
          <ProjectAsk answer={INTENT_COPY.project.answer} onBack={() => setParams({})} onGo={navigate} />
        ) : intent === "look" ? (
          // One place to look up a home: the house page (old links to ?for=look land there too).
          <Navigate to="/house" replace />
        ) : intent ? (
          <AddressStep intent={intent} onBack={() => setParams({})} onGo={navigate} />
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

const TILES: { intent: Intent; Icon: typeof Hammer }[] = [
  { intent: "project", Icon: Hammer },
  { intent: "buy", Icon: KeyRound },
  { intent: "sell", Icon: Signpost },
];

/** Step one: the promise in two lines, the one question as the hero, and the product beside it. */
function Ask({ onChoose }: { onChoose: (i: Intent) => void }) {
  const navigate = useNavigate();
  const [primary, ...rest] = TILES;
  const tile = (t: (typeof TILES)[number], big: boolean) => {
    const c = INTENT_COPY[t.intent];
    return <ChoiceTile Icon={t.Icon} title={c.answer} hint={c.hint} layout={big ? "row" : "stack"} lead={big} onClick={() => onChoose(t.intent)} />;
  };

  return (
    <section className="mx-auto grid max-w-6xl gap-10 px-5 pb-14 pt-4 sm:px-6 md:pt-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-center lg:gap-16 lg:pb-20 lg:pt-14">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">Hiring a contractor</p>
        <h1 className="mt-2 font-display text-[26px] font-semibold leading-[1.15] tracking-[-0.02em]">Skip the asking around.</h1>
        <p className="mt-2 max-w-[34rem] text-[16px] leading-[1.45] text-muted-foreground">We do the digging. You choose from the few who fit your home.</p>

        {/* On a phone the picture sits right under the promise, so the story lands before the choice. */}
        <div className="mt-6 lg:hidden">
          <TwoWays />
        </div>

        {/* The picture ends on "your best fit 3"; this picks the thread up and hands them the first step. */}
        <h2 className="mt-10 font-display text-[22px] font-semibold leading-tight tracking-[-0.01em]">Let's find yours.</h2>
        <p className="mt-1 text-[16px] text-muted-foreground">What are you working on?</p>
        <div className="mt-4 grid gap-2.5">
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

      <div className="hidden lg:block">
        <TwoWays />
      </div>

      {/* After the three: what $49 does, as a story. Permit alerts live here now, inside the $49. */}
      {/* On a computer the words sit beside the story, so neither half of the page sits empty. */}
      <div className="lg:col-span-2 lg:grid lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:items-start lg:gap-16">
        <div className="lg:sticky lg:top-24">
          <h2 className="font-display text-[22px] font-semibold leading-tight tracking-[-0.01em] lg:text-[26px]">
            Found them? <span className="text-muted-foreground">We can take it from there.</span>
          </h2>
          <p className="mt-2 hidden max-w-sm text-[16px] leading-relaxed text-muted-foreground lg:block">
            The calls, the site visits, bids that finally compare. Same kitchen, two neighbors: watch whose work starts first.
          </p>
        </div>
        <div className="mt-4 max-w-xl lg:mt-0 lg:max-w-none">
          <PremiumStory from="home" />
        </div>
      </div>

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

export default Index;
