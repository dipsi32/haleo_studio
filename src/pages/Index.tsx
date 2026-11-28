// The homepage. One goal, the one every homeowner and realtor shares: read
// this house's story. An address box in the first screen, an example of
// what comes back, and nothing competing with it. Hiring, checking names and
// checking a quote sit one tap away ("Planning a project?"), not beside it.
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronDown, FileText, ScrollText, Users } from "lucide-react";
import { track } from "@/lib/analytics";
import Logo from "@/components/Logo";
import SiteHeader from "@/components/SiteHeader";
import { NAV } from "@/lib/nav";
import Gateway from "@/components/home/Gateway";
import type { GatewayPath } from "@/lib/homeGateway";
import { houseUrl, isSanJoseZip, looksLikeStreet } from "@/lib/houseLookup";

// What comes back, in the homeowner's words. Each is something the city's record holds.
const GETS = [
  { icon: FileText, text: "Every permit on file, back to the first one, with the city's own documents" },
  { icon: Users, text: "Who did the work, and whether the city signed it off" },
  { icon: ScrollText, text: "Its Birth Certificate, to keep, frame or give at closing" },
];

const EXAMPLE = { street: "5343 Lenora Ave", zip: "95124" };

const Index = () => {
  const navigate = useNavigate();
  const [street, setStreet] = useState("");
  const [zip, setZip] = useState("");
  const [nudge, setNudge] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [path, setPath] = useState<GatewayPath | null>(null);

  const read = (s = street, z = zip, via: "form" | "example" = "form") => {
    if (!looksLikeStreet(s)) return setNudge("Add the house number and street, like 1553 Ilikai Ave.");
    if (!/^\d{5}$/.test(z.trim())) return setNudge("Add the 5-digit ZIP.");
    track("home_door_clicked", { door: "house", where: via });
    // Outside San José: no dead end, a vote for their city.
    if (!isSanJoseZip(z)) return navigate(`/next?${new URLSearchParams({ zip: z.trim(), from: "home" }).toString()}`);
    navigate(houseUrl(s, z));
  };

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader floating={false} />

      {/* THE ONE THING: read your house's story */}
      <section className="mx-auto max-w-3xl px-5 pb-14 pt-3 sm:px-6 sm:pt-6 md:pb-20 md:pt-14">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <p className="eyebrow text-accent">For any San José home · Free</p>
          <h1 className="mt-3 font-display text-[34px] font-light leading-[1.05] tracking-tight min-[390px]:text-[40px] md:mt-4 md:text-[60px]">
            Every house has a story. <span className="italic">Read yours.</span>
          </h1>
          <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-muted-foreground min-[390px]:text-[17px] md:mt-4 md:text-[18px]">
            The city keeps a record of every permit pulled on your home. We read it for you: what was done, who did it, and what's still open.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              read();
            }}
            className="mt-5 rounded-[26px] border border-border bg-card p-2.5 shadow-soft sm:mt-7 sm:p-3.5"
          >
            <div className="grid grid-cols-[minmax(0,1fr)_92px] gap-2 sm:grid-cols-[minmax(0,1fr)_120px_auto]">
              <input
                value={street}
                onChange={(e) => {
                  setStreet(e.target.value);
                  setNudge(null);
                }}
                placeholder="Street address"
                aria-label="House number and street"
                autoComplete="address-line1"
                className="min-h-[54px] rounded-2xl border border-border bg-background px-4 text-[16px] outline-none focus:border-foreground/40"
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
                className="min-h-[54px] rounded-2xl border border-border bg-background px-4 text-[16px] outline-none focus:border-foreground/40"
              />
              <button
                type="submit"
                className="col-span-2 inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-foreground px-6 text-[16px] font-medium text-background transition-smooth hover:opacity-90 sm:col-span-1"
              >
                Read its story <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            {nudge && <p className="px-2 pt-2 text-[13.5px] text-destructive">{nudge}</p>}
          </form>
          <p className="mt-3 px-1 text-[13px] text-muted-foreground">
            Or{" "}
            <button
              type="button"
              onClick={() => read(EXAMPLE.street, EXAMPLE.zip, "example")}
              className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
            >
              see an example house
            </button>
            . Selling one? Realtors give buyers its Birth Certificate at closing.
          </p>
        </motion.div>

        {/* What comes back: a glimpse, labelled as an example. */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="mt-10 grid gap-6 md:grid-cols-[minmax(0,1fr)_300px] md:items-center"
        >
          <ul className="space-y-3.5">
            {GETS.map((g) => (
              <li key={g.text} className="flex items-start gap-3 text-[15.5px] leading-snug">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                  <g.icon className="h-4 w-4" />
                </span>
                <span className="pt-1">{g.text}</span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => read(EXAMPLE.street, EXAMPLE.zip, "example")}
            aria-label="Open the example house"
            className="rounded-[22px] border border-[#d9c9a3] bg-[#fdfaf3] p-5 text-left text-[#2a2620] shadow-soft transition-smooth hover:-translate-y-0.5"
          >
            <span className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8a7445]">
              Birth Certificate <span className="rounded-full bg-[#f1e7cf] px-2 py-0.5 tracking-wider">Example</span>
            </span>
            <span className="mt-2 block font-display text-[22px] font-light leading-tight">5343 Lenora Ave</span>
            <span className="mt-0.5 block text-[12.5px] text-[#6b6150]">On the city's books since 1960 · 14 permits</span>
            <span className="mt-3 block space-y-1 text-[13px]">
              <span className="flex gap-3">
                <span className="w-9 font-semibold tabular-nums">2015</span> Solar went up
              </span>
              <span className="flex gap-3">
                <span className="w-9 font-semibold tabular-nums">2025</span> Grew
              </span>
              <span className="flex gap-3 text-[#9a5a3a]">
                <span className="w-9 font-semibold tabular-nums">3</span> loose ends to close
              </span>
            </span>
          </button>
        </motion.div>
      </section>

      {/* EVERYTHING ELSE, one tap away: planning a project, names, a quote. */}
      <section className="border-t border-border bg-secondary/40">
        <div className="mx-auto max-w-3xl px-5 py-10 sm:px-6 md:py-14">
          <button
            type="button"
            aria-expanded={more}
            onClick={() => {
              setMore((m) => !m);
              if (!more) track("home_door_clicked", { door: "more", where: "home" });
            }}
            className="flex w-full items-center justify-between gap-4 rounded-3xl border border-border bg-card p-5 text-left shadow-soft transition-smooth hover:-translate-y-0.5"
          >
            <span>
              <span className="block font-display text-[21px] leading-tight">
                Planning a project, <span className="italic">or holding a quote?</span>
              </span>
              <span className="mt-1 block text-[14px] text-muted-foreground">Find who's built it nearby, check names from neighbors, or check a quote before you sign.</span>
            </span>
            <ChevronDown className={`h-5 w-5 shrink-0 text-muted-foreground transition-transform ${more ? "rotate-180" : ""}`} />
          </button>
          <AnimatePresence initial={false}>
            {more && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="pt-5">
                  <Gateway selected={path} onSelect={setPath} where="hero" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <p className="mt-6 text-center text-[13px] text-muted-foreground">Public records, not ads or ratings. Haleo doesn't vet, endorse or rate anyone.</p>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8">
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

export default Index;
