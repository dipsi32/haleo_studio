// The homepage is a short conversation. First it says what Haleo does and
// asks one thing: "So, what's the plan?" Nothing else competes with that.
// Their answer (?for=project|buy|sell|look) shapes everything after it: the
// headline, the button, the sample, and the view of the house page they land
// on (src/lib/homeIntent.ts). The answer lives in the URL, so Back returns to
// the question and a link can open straight at one answer (?for=buy).
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { track } from "@/lib/analytics";
import Logo from "@/components/Logo";
import SiteHeader from "@/components/SiteHeader";
import { NAV } from "@/lib/nav";
import { isSanJoseZip, looksLikeStreet } from "@/lib/houseLookup";
import { INTENT_COPY, intentDestination, parseIntent, type Intent } from "@/lib/homeIntent";
import { JOBS, jobOf, type JobKey } from "@/lib/projectCrews";

const EXAMPLE = { street: "5343 Lenora Ave", zip: "95124" };
const ASKED: Intent[] = ["project", "buy", "sell"];

// What the city's record shows for the example house (read from the live lookup).
const SAMPLE_ROWS = [
  { year: "2025", what: "Addition and remodel", done: true },
  { year: "2021", what: "EV charger", done: false },
  { year: "2016", what: "New roof", done: false },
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
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader floating={false} />
      <main className="flex-1">{intent ? <Answer intent={intent} onBack={() => setParams({})} onGo={navigate} /> : <Ask onChoose={choose} />}</main>
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-7">
          <Logo />
          <div className="flex items-center gap-6 text-[13.5px] text-muted-foreground">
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

/** Step one: what Haleo does, and the one question. */
function Ask({ onChoose }: { onChoose: (i: Intent) => void }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mx-auto max-w-[680px] px-5 pb-16 pt-6 sm:px-6 md:pb-24 md:pt-16"
    >
      <h1 className="font-display text-[29px] font-medium leading-[1.1] tracking-[-0.02em] min-[390px]:text-[31px] md:text-[46px]">
        Know your home's history. Hire people who've done jobs like yours.
      </h1>
      <p className="mt-3 text-[16px] leading-relaxed text-[#4b5049] md:text-[17.5px]">Straight from San José's permit records, in plain English.</p>

      <h2 className="mt-7 font-display text-[20px] font-medium md:mt-10">So, what's the plan?</h2>
      <ul className="mt-3 grid gap-2.5">
        {ASKED.map((i) => {
          const c = INTENT_COPY[i];
          return (
            <li key={i}>
              <button
                type="button"
                onClick={() => onChoose(i)}
                className="group flex w-full items-center gap-4 rounded-[18px] border border-[#dcdfd8] bg-card px-4 py-3.5 text-left transition-smooth hover:-translate-y-px hover:border-foreground hover:shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/25 sm:px-5 sm:py-4"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[18px] font-medium leading-snug">{c.answer}</span>
                  <span className="mt-0.5 block text-[14px] leading-snug text-muted-foreground">{c.hint}</span>
                </span>
                <ArrowRight className="h-5 w-5 shrink-0 text-muted-foreground transition-smooth group-hover:translate-x-0.5 group-hover:text-foreground" />
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-[14px] text-muted-foreground">
        Just curious about a house?{" "}
        <button
          type="button"
          onClick={() => onChoose("look")}
          className="font-medium text-foreground underline decoration-foreground/25 underline-offset-4 hover:decoration-foreground"
        >
          Look one up
        </button>
      </p>
    </motion.section>
  );
}

/** Step two: written for their answer. One address, then the page made for it. */
function Answer({ intent, onBack, onGo }: { intent: Intent; onBack: () => void; onGo: (to: string) => void }) {
  const c = INTENT_COPY[intent];
  const [street, setStreet] = useState("");
  const [zip, setZip] = useState("");
  const [nudge, setNudge] = useState<string | null>(null);
  // A project: which one, so "Show me who's built it" can show exactly that.
  const [job, setJob] = useState<JobKey | null>(null);
  const streetRef = useRef<HTMLInputElement>(null);
  const project = intent === "project";

  // On a computer, the cursor waits in the address box. On a phone, no surprise keyboard.
  useEffect(() => {
    if (window.matchMedia?.("(pointer: fine)").matches) streetRef.current?.focus({ preventScroll: true });
  }, [intent]);

  const read = (s: string, z: string, via: "form" | "example") => {
    if (project && via === "form" && !job) return setNudge("Pick the project first, so we know whose work to show you.");
    if (!looksLikeStreet(s)) return setNudge("Add the house number and street, like 1553 Ilikai Ave.");
    if (!/^\d{5}$/.test(z.trim())) return setNudge("Add the 5-digit ZIP.");
    track("home_door_clicked", { door: "house", where: via === "example" ? `${intent}_example` : intent });
    // Outside San José: no dead end, a vote for their city.
    if (!isSanJoseZip(z)) return onGo(`/next?${new URLSearchParams({ zip: z.trim(), from: "home" }).toString()}`);
    onGo(intentDestination(intent, s.trim(), z.trim(), project ? job ?? "kitchen" : null));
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
        <h1 className="mt-5 font-display text-[31px] font-medium leading-[1.08] tracking-[-0.02em] min-[390px]:text-[34px] md:text-[50px]">{c.headline}</h1>
        <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-[#4b5049] md:mt-4 md:text-[17.5px]">{c.sub}</p>

        {project && (
          <fieldset className="mt-6 max-w-xl">
            <legend className="font-display text-[18px] font-medium">What's the project?</legend>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {JOBS.map((j) => (
                <button
                  key={j.key}
                  type="button"
                  aria-pressed={job === j.key}
                  onClick={() => {
                    setJob(j.key);
                    setNudge(null);
                    track("home_job_picked", { job: j.key });
                  }}
                  className={`min-h-[44px] rounded-full border px-4 text-[15px] transition-smooth ${
                    job === j.key ? "border-foreground bg-foreground text-background" : "border-[#dcdfd8] bg-white hover:border-foreground/50"
                  }`}
                >
                  {j.label}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            read(street, zip, "form");
          }}
          className={`${project ? "mt-4" : "mt-6"} max-w-xl rounded-[18px] border border-border bg-white p-3 shadow-[0_1px_2px_rgba(20,24,20,0.05),0_20px_50px_-26px_rgba(20,24,20,0.3)]`}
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
              className="col-span-2 inline-flex h-[52px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-foreground px-6 text-[16px] font-medium text-background transition-smooth hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 focus-visible:ring-offset-2 sm:col-span-1 sm:h-14"
            >
              {c.cta} <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          {nudge && <p className="px-1 pt-2.5 text-[13.5px] text-destructive">{nudge}</p>}
        </form>
        <p className="mt-3 max-w-xl text-[13.5px] text-muted-foreground">Free. Straight from San José's records. No ads, no ratings.</p>
      </div>

      {/* The example house, told for their answer. */}
      <button
        type="button"
        onClick={() => read(EXAMPLE.street, EXAMPLE.zip, "example")}
        className="group overflow-hidden rounded-[22px] border border-border bg-card text-left shadow-[0_1px_2px_rgba(20,24,20,0.05),0_24px_56px_-30px_rgba(20,24,20,0.3)] transition-smooth hover:-translate-y-0.5"
      >
        <span className="block border-b border-border px-5 pb-3.5 pt-4">
          <span className="inline-block rounded-full bg-secondary px-2.5 py-0.5 text-[12px] font-medium text-muted-foreground">Sample home</span>
          <span className="mt-2 block font-display text-[23px] font-medium leading-tight">{EXAMPLE.street}</span>
          <span className="mt-0.5 block text-[13.5px] text-muted-foreground">14 permits since 1960 · 3 never signed off</span>
        </span>
        <span className="block px-5">
          {SAMPLE_ROWS.map((r) => (
            <span key={r.year} className="flex items-center justify-between gap-3 border-b border-border py-3 text-[14.5px] last:border-b-0">
              <span className="min-w-0">
                <span className="mr-2 font-semibold tabular-nums">{r.year}</span>
                {r.what}
              </span>
              {r.done ? (
                <span className="inline-flex shrink-0 items-center gap-1 font-medium text-sage">
                  <Check className="h-3.5 w-3.5" strokeWidth={2.5} /> Signed off
                </span>
              ) : (
                <span className="shrink-0 font-medium text-[#b4532a]">No final sign-off</span>
              )}
            </span>
          ))}
        </span>
        <span className="block bg-accent-soft px-5 py-4">
          <span className="block text-[14.5px] font-medium leading-snug">{c.sampleLine}</span>
          <span className="mt-1.5 inline-flex items-center gap-1 text-[14px] font-semibold text-accent-soft-foreground">
            {project ? `See who's built ${(jobOf(job) ?? jobOf("kitchen"))!.plural} near here` : c.sampleLink} <ArrowRight className="h-3.5 w-3.5 transition-smooth group-hover:translate-x-0.5" />
          </span>
        </span>
      </button>
    </motion.section>
  );
}

export default Index;
