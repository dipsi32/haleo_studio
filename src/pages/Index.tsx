// The homepage. One question, asked calmly: which home? The band behind it is
// the city's parcel map, the record we read, with one lot lit. Three real
// steps, one card, then why the answer can be trusted. Planning a project or
// selling sit below, as two quiet cards, not beside the question.
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronDown, Landmark, Lock, ShieldCheck } from "lucide-react";
import { track } from "@/lib/analytics";
import Logo from "@/components/Logo";
import SiteHeader from "@/components/SiteHeader";
import { NAV } from "@/lib/nav";
import Gateway from "@/components/home/Gateway";
import ParcelMap from "@/components/home/ParcelMap";
import type { GatewayPath } from "@/lib/homeGateway";
import { houseUrl, isSanJoseZip, looksLikeStreet } from "@/lib/houseLookup";

const STEPS = ["Enter your address", "We read the city's file", "Read your home's story"];

// Why the answer can be trusted. Each line is something the product does.
const TRUST = [
  { icon: Landmark, title: "Straight from the city", text: "Every permit San José has on file for the home, with the city's own documents." },
  { icon: ShieldCheck, title: "Signed off, or still open", text: "Which work the city's inspectors approved, and what was never closed." },
  { icon: Lock, title: "Free and private", text: "No sign-up to start. We don't share your address with anyone." },
];

const EXAMPLE = { street: "5343 Lenora Ave", zip: "95124" };

const Index = () => {
  const navigate = useNavigate();
  const [street, setStreet] = useState("");
  const [zip, setZip] = useState("");
  const [nudge, setNudge] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [path, setPath] = useState<GatewayPath | null>(null);

  const read = (s = street, z = zip, via: "form" | "example" | "selling" = "form") => {
    if (!looksLikeStreet(s)) return setNudge("Add the house number and street, like 1553 Ilikai Ave.");
    if (!/^\d{5}$/.test(z.trim())) return setNudge("Add the 5-digit ZIP.");
    track("home_door_clicked", { door: "house", where: via });
    // Outside San José: no dead end, a vote for their city.
    if (!isSanJoseZip(z)) return navigate(`/next?${new URLSearchParams({ zip: z.trim(), from: "home" }).toString()}`);
    navigate(houseUrl(s, z));
  };

  const field = "h-[52px] sm:h-14 min-w-0 rounded-xl border border-[#d9dcd5] bg-white px-4 text-[16px] outline-none transition-smooth placeholder:text-[#8b9089] focus:border-foreground focus:ring-2 focus:ring-foreground/10";

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader floating={false} />

      {/* THE QUESTION, on the city's map */}
      <section className="relative isolate overflow-hidden border-y border-[#e4e6e0] bg-[#f3f4f0]">
        <ParcelMap className="absolute inset-0 -z-10 h-full w-full" />
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_60%_55%_at_50%_58%,#f3f4f0_35%,rgba(243,244,240,0.55)_70%,rgba(243,244,240,0)_100%)]" />

        <div className="mx-auto max-w-3xl px-4 pb-10 pt-9 text-center sm:px-6 sm:pt-14 md:pb-20 md:pt-24">
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mx-auto max-w-2xl font-display text-[31px] font-medium leading-[1.08] tracking-[-0.02em] text-foreground min-[390px]:text-[35px] md:text-[56px]"
          >
            Every home has a story. Read yours.
          </motion.h1>
          <p className="mx-auto mt-3 max-w-lg text-[15.5px] leading-relaxed text-[#4b5049] md:mt-4 md:text-[18px]">
            What was built, who built it, and what the city signed off, read from San José's records for you.
          </p>

          <ol className="mx-auto mt-6 grid max-w-xl grid-cols-3 gap-3 text-left md:mt-10">
            {STEPS.map((s, i) => (
              <li key={s} className="flex flex-col items-center gap-2 text-center sm:flex-row sm:items-center sm:gap-3 sm:text-left">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-foreground/70 text-[12.5px] font-medium md:h-9 md:w-9 md:text-[13px]">{i + 1}</span>
                <span className="text-[12.5px] leading-snug text-[#3d423c] md:text-[14.5px]">{s}</span>
              </li>
            ))}
          </ol>

          <motion.form
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            onSubmit={(e) => {
              e.preventDefault();
              read();
            }}
            className="mx-auto mt-6 max-w-xl rounded-[20px] bg-white p-4 text-left shadow-[0_1px_2px_rgba(20,24,20,0.06),0_24px_60px_-24px_rgba(20,24,20,0.28)] sm:p-7 md:mt-10"
          >
            <h2 className="text-center font-display text-[20px] font-medium tracking-[-0.01em] md:text-[23px]">Which home?</h2>
            <div className="mt-3 grid sm:mt-4 grid-cols-[minmax(0,1fr)_96px] gap-2.5 sm:grid-cols-[minmax(0,1fr)_110px_auto]">
              <input
                value={street}
                onChange={(e) => {
                  setStreet(e.target.value);
                  setNudge(null);
                }}
                placeholder="Street address"
                aria-label="House number and street"
                autoComplete="address-line1"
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
                autoComplete="postal-code"
                className={field}
              />
              <button
                type="submit"
                className="col-span-2 inline-flex h-[52px] sm:h-14 items-center justify-center gap-2 rounded-xl bg-foreground px-7 text-[16px] font-medium text-background transition-smooth hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 focus-visible:ring-offset-2 sm:col-span-1"
              >
                Read its story <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            {nudge ? (
              <p className="mt-3 text-center text-[13.5px] text-destructive">{nudge}</p>
            ) : (
              <p className="mt-3 text-center text-[13.5px] text-muted-foreground">
                Want to see one first?{" "}
                <button
                  type="button"
                  onClick={() => read(EXAMPLE.street, EXAMPLE.zip, "example")}
                  className="font-medium text-foreground underline decoration-foreground/25 underline-offset-4 hover:decoration-foreground"
                >
                  Open 5343 Lenora Ave
                </button>
              </p>
            )}
          </motion.form>
        </div>
      </section>

      {/* WHY IT CAN BE TRUSTED */}
      <section className="mx-auto max-w-5xl px-5 py-16 sm:px-6 md:py-24">
        <h2 className="text-center font-display text-[26px] font-medium tracking-[-0.01em] md:text-[32px]">Built on the record, not on reviews</h2>
        <ul className="mt-10 grid gap-8 sm:grid-cols-3 sm:gap-10">
          {TRUST.map((t) => (
            <li key={t.title} className="text-center">
              <t.icon className="mx-auto h-6 w-6 text-foreground" strokeWidth={1.6} />
              <p className="mt-3 text-[16.5px] font-medium">{t.title}</p>
              <p className="mx-auto mt-1.5 max-w-[17rem] text-[14.5px] leading-relaxed text-muted-foreground">{t.text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* THE NEXT STEP, for whoever needs it */}
      <section className="border-t border-border bg-[#f7f8f5]">
        <div className="mx-auto grid max-w-3xl gap-3 px-5 py-12 sm:px-6 md:py-16">
          <div className="rounded-[20px] border border-border bg-white shadow-soft">
            <button
              type="button"
              aria-expanded={more}
              onClick={() => {
                setMore((m) => !m);
                if (!more) track("home_door_clicked", { door: "more", where: "home" });
              }}
              className="flex w-full items-center justify-between gap-4 p-5 text-left md:p-6"
            >
              <span>
                <span className="block text-[17px] font-medium">Planning a project for your home?</span>
                <span className="mt-0.5 block text-[14px] text-muted-foreground">See who's built it nearby, check a name, or check a quote before you sign.</span>
              </span>
              <ChevronDown className={`h-5 w-5 shrink-0 text-muted-foreground transition-transform ${more ? "rotate-180" : ""}`} />
            </button>
            <AnimatePresence initial={false}>
              {more && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div className="px-5 pb-5 md:px-6 md:pb-6">
                    <Gateway selected={path} onSelect={setPath} where="hero" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <button
            type="button"
            onClick={() => read(EXAMPLE.street, EXAMPLE.zip, "selling")}
            className="flex items-center justify-between gap-4 rounded-[20px] border border-border bg-white p-5 text-left shadow-soft transition-smooth hover:-translate-y-0.5 md:p-6"
          >
            <span>
              <span className="block text-[17px] font-medium">Selling a home?</span>
              <span className="mt-0.5 block text-[14px] text-muted-foreground">Give your buyers its story at closing, printed and framed. See an example.</span>
            </span>
            <ArrowRight className="h-5 w-5 shrink-0 text-muted-foreground" />
          </button>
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
