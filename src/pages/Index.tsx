// The homepage says what Haleo is for in one breath, then shows it.
//
// What we learned (docs/homepage.md): finding contractors is easy, hiring the
// right one is the hard part, and that's where Haleo earns its keep: the scope
// written, the bids chased, every bid read, the permit watched. A tester in
// her 50s, remodeling, couldn't find that on the old page (a "Day 41" race,
// "Skip the asking around", "your best fit 3"). So now:
//   1. The promise, said plainly, and one button: start with my project.
//   2. What we do for you, step by step, each with a small example (WhatWeDo).
//   3. How we pick who to call, and that nobody pays to be on the list.
//   4. The free doors, for people who'd rather start with what they have.
// A project (?for=project) goes to its own conversation (ProjectAsk, then
// /find: docs/find-flow.md). ?for=buy|sell open the address step for that
// view of the house page (src/lib/homeIntent.ts). The answer lives in the URL,
// so Back returns here and a link can open straight at one answer.
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, BadgeCheck, ClipboardCheck, FileSearch, FileText, House, KeyRound, ListChecks, Signpost } from "lucide-react";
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
          <ProjectAsk answer={INTENT_COPY.project.answer} onBack={() => setParams({})} onGo={navigate} known={knownHome(params)} />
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

const primary =
  "inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-foreground px-6 text-[16px] font-semibold text-background shadow-lift transition-smooth hover:bg-foreground/90 sm:w-auto";

type Door = { id: string; Icon: typeof FileText; label: string; hint: string; href?: string; intent?: Intent };

/** The free doors: start with what you already have. Words from NAV where they exist, so the menu and this agree. */
const DOORS: Door[] = [
  { id: "quote", Icon: FileText, label: "I have a quote", hint: "We'll read it line by line, free", href: NAV.quote.href },
  { id: "names", Icon: ListChecks, label: "I have names from neighbors", hint: "Paste the thread. We'll check each one's city record", href: NAV.names.href },
  { id: "buy", Icon: KeyRound, label: NAV.buy.label, hint: NAV.buy.hint, intent: "buy" },
  { id: "sell", Icon: Signpost, label: NAV.sell.label, hint: NAV.sell.hint, intent: "sell" },
  { id: "house", Icon: House, label: "Look up a home's permits", hint: NAV.house.hint, intent: "look" },
];

/** Who we call: the order crewsForJob (src/lib/projectCrews.ts) ranks by, said the way a neighbor would. */
const WHY = [
  { Icon: FileSearch, t: "Near you, your street first", d: "Who has worked on your street comes first: they know homes like yours, and it's a short drive" },
  { Icon: ClipboardCheck, t: "The kind of work you need", d: "Who has pulled the most permits for work like yours, in your ZIP" },
  { Icon: BadgeCheck, t: "Still doing it", d: "A permit for this work in the last three years, not one job long ago" },
]

function Ask({ onChoose }: { onChoose: (i: Intent) => void }) {
  const navigate = useNavigate();
  const start = (from: string) => {
    track("home_start_project", { from });
    onChoose("project");
  };
  const h2 = "font-display text-[22px] font-semibold leading-tight tracking-[-0.015em]";

  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-4 sm:px-6 md:pt-10 lg:pt-14">
      <section className="grid gap-10 lg:grid-cols-2 lg:items-start lg:gap-16">
        {/* The promise, and the one thing to do. */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="lg:sticky lg:top-24">
          <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">Remodeling a home in San José</p>
          <h1 className="mt-2 font-display text-[26px] font-semibold leading-[1.15] tracking-[-0.02em]">
            Finding a contractor is easy. <span className="text-muted-foreground">Hiring the right one is the hard part.</span>
          </h1>
          <p className="mt-3 max-w-[34rem] text-[16px] leading-[1.45]">
            We do the hard part with you. We write up your project, get the bids in, and read every bid for what's missing, what's overpriced and where to push back.
          </p>
          <div className="mt-6">
            <button type="button" onClick={() => start("hero")} className={primary}>
              Start with my project <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-3 max-w-[34rem] text-[14px] leading-snug text-muted-foreground">
            First, you see the three contractors we'd call, free. If you want us to take it from there, it's{" "}
            <span className="font-semibold text-foreground">{CONCIERGE.price}, once.</span> {CONCIERGE.guarantee}
          </p>
        </motion.div>

        <WhatWeDo />
      </section>

      {/* How the three are chosen: the question every tester asks, and where we differ from a directory. */}
      <section aria-labelledby="who-we-call" className="mt-14 border-t border-border pt-10">
        <h2 id="who-we-call" className={h2}>
          Who we call, and why them
        </h2>
        <p className="mt-2 max-w-[40rem] text-[16px] leading-[1.45] text-muted-foreground">
          Not whoever paid for a spot, and not whoever replies first on Nextdoor. We read San José's permit records and pick three who have done work like yours:
        </p>
        <ul className="mt-5 grid gap-2.5 sm:grid-cols-3">
          {WHY.map(({ Icon, t, d }) => (
            <li key={t} className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-accent-soft-foreground" strokeWidth={1.9} />
              <span>
                <span className="block text-[16px] font-semibold leading-snug">{t}</span>
                <span className="mt-0.5 block text-[14px] leading-snug text-muted-foreground">{d}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[14px] text-muted-foreground">
          <span className="font-semibold text-foreground">Nobody pays to be on your list.</span> No ads, no ratings, and every decision is yours.
        </p>
        <button
          type="button"
          onClick={() => start("who")}
          className="hit mt-6 inline-flex items-center gap-1.5 text-[16px] font-semibold underline decoration-accent decoration-2 underline-offset-4 hover:decoration-foreground"
        >
          See the three for my project <ArrowRight className="h-4 w-4" />
        </button>
      </section>

      {/* The free doors: some people arrive holding something already. */}
      <section aria-labelledby="have-something" className="mt-14 border-t border-border pt-10">
        <h2 id="have-something" className={h2}>
          Already have something in hand? <span className="text-muted-foreground">Start there, free.</span>
        </h2>
        <ul className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {DOORS.map((d) => (
            <li key={d.id}>
              <button
                type="button"
                onClick={() => {
                  track("home_door_chosen", { door: d.id });
                  if (d.intent) onChoose(d.intent);
                  else if (d.href) navigate(d.href);
                }}
                className="flex h-full w-full items-start gap-3 rounded-2xl border border-border bg-card p-4 text-left transition-smooth hover:border-foreground/40"
              >
                <d.Icon className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" strokeWidth={1.9} />
                <span className="min-w-0">
                  <span className="block text-[16px] font-semibold leading-snug">{d.label}</span>
                  <span className="mt-0.5 block text-[14px] leading-snug text-muted-foreground">{d.hint}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[14px] text-muted-foreground">
          Everything we show comes from public records: San José's permits, the city's inspection sign-offs and the state license board.
        </p>
      </section>
    </div>
  );
}

export default Index;
