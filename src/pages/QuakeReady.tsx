// /quake-ready: where a neighbor lands from "Send the quake check" (the link carries
// no one's address). One question, one box: their address goes to their own house
// report, opened on the earthquake card (?focus=quake). Outside San José, the same
// honest page /house gives (OutsideSanJose, via /house).
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import { track } from "@/lib/analytics";
import { houseUrl, looksLikeStreet } from "@/lib/houseLookup";
import { EBB } from "@/lib/homeReady";

export default function QuakeReady() {
  const navigate = useNavigate();
  const [street, setStreet] = useState("");
  const [zip, setZip] = useState("");
  const [nudge, setNudge] = useState<string | null>(null);
  useEffect(() => {
    track("quake_ready_opened", {});
  }, []);

  const go = () => {
    if (!looksLikeStreet(street)) return setNudge("Add the house number and street, like 123 Sample St.");
    if (!/^\d{5}$/.test(zip.trim())) return setNudge("Add your 5-digit ZIP.");
    track("quake_ready_started", { zip: zip.trim() });
    navigate(`${houseUrl(street, zip)}&focus=quake`);
  };

  return (
    <main className="min-h-screen bg-background">
      <SiteHeader floating={false} />
      <section className="mx-auto max-w-xl px-5 pb-24 pt-10 sm:pt-16">
        <p className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[13px] font-semibold">
          <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden /> Made in San José
        </p>
        <h1 className="mt-5 text-balance font-display text-[40px] font-medium leading-[1.02] tracking-[-0.025em] sm:text-[52px]">
          Is your house quake-ready? <span className="block text-muted-foreground">Check in 30 seconds.</span>
        </h1>
        <p className="mt-5 text-[17px] leading-[1.45]">
          Type your address. Haleo goes through the city's permits on your home and the state's earthquake maps, and tells you what it found.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            go();
          }}
          className="mt-8 flex flex-col gap-2 rounded-[28px] border border-border bg-card p-2 shadow-lift"
        >
          <label className="sr-only" htmlFor="quake-street">
            Your street address
          </label>
          <input
            id="quake-street"
            value={street}
            onChange={(e) => setStreet(e.target.value)}
            placeholder="Your street address"
            autoComplete="address-line1"
            className="min-h-[52px] rounded-full bg-transparent px-4 text-[16px] outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-accent/40"
          />
          <span className="mx-4 h-px bg-border" aria-hidden />
          <label className="sr-only" htmlFor="quake-zip">
            ZIP
          </label>
          <input
            id="quake-zip"
            value={zip}
            onChange={(e) => setZip(e.target.value.replace(/\D/g, "").slice(0, 5))}
            placeholder="ZIP"
            inputMode="numeric"
            autoComplete="postal-code"
            className="min-h-[52px] rounded-full bg-transparent px-4 text-[16px] outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-accent/40"
          />
          <button type="submit" className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-foreground px-6 text-[16px] font-semibold text-background transition-smooth hover:bg-foreground/90">
            Check my house <ArrowRight className="h-4 w-4" />
          </button>
        </form>
        {nudge && <p className="mt-3 px-2 text-[14px] text-accent">{nudge}</p>}
        <p className="mt-3 px-2 text-[14px] text-muted-foreground">Free. No sign-up.</p>

        <p className="mt-10 rounded-2xl bg-secondary p-4 text-[15px] leading-[1.45]">
          Built before {EBB.before}, and no retrofit permit on file? That's the house the state's Brace + Bolt grant was made for. We'll tell you if your ZIP is on its list.
        </p>
      </section>
    </main>
  );
}
