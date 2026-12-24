// One address, then the page made for it. The homepage's second step for a
// buyer or a seller (/?for=buy|sell), and the house page itself before an
// address is in (/house, "Just curious"): one look, wherever they start.
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Download, FileText, Lock } from "lucide-react";
import { track } from "@/lib/analytics";
import { isSanJoseZip, looksLikeStreet } from "@/lib/houseLookup";
import { INTENT_COPY, intentDestination, type Intent } from "@/lib/homeIntent";
import { HOME_LIST_PRICE, HOME_PRICE, HOME_PROMO } from "@/lib/billing";
import { teaserHeadline, type CardTeaser } from "@/lib/cardArrival";
import { useStreetSuggest } from "@/hooks/useStreetSuggest";

// The kinds of documents a home's history holds, from the made-up sample home (src/lib/sampleHistory.ts).
const HISTORY_SAMPLE = [
  { kind: "Permit · 2025", what: "Addition and remodel" },
  { kind: "Inspection notice · 2025", what: "Final inspection, signed off" },
  { kind: "Permit · 2016", what: "New roof, no final sign-off" },
];


/** Step two: written for their answer. One address, then the page made for it. */
export default function AddressStep({
  intent,
  onBack,
  onGo,
  arrival,
}: {
  intent: Intent;
  onBack?: () => void;
  onGo: (to: string) => void;
  /** Opened from a friend's house card: what was found on that home ("plain" for an old link without it). */
  arrival?: CardTeaser | "plain" | null;
}) {
  const c = INTENT_COPY[intent];
  const teaser = arrival && arrival !== "plain" ? teaserHeadline(arrival) : null;
  const [street, setStreet] = useState("");
  const [zip, setZip] = useState("");
  const [nudge, setNudge] = useState<string | null>(null);
  const streetRef = useRef<HTMLInputElement>(null);
  const zipRef = useRef<HTMLInputElement>(null);

  // On a computer, the cursor waits in the address box. On a phone, no surprise keyboard.
  useEffect(() => {
    if (window.matchMedia?.("(pointer: fine)").matches) streetRef.current?.focus({ preventScroll: true });
  }, [intent]);

  const read = (s: string, z: string, via: "form" | "example") => {
    if (!looksLikeStreet(s)) return setNudge("Add the house number and street, like 123 Sample St.");
    if (!/^\d{5}$/.test(z.trim())) return setNudge("Add the 5-digit ZIP.");
    track("home_door_clicked", { door: "house", where: arrival ? "card" : via === "example" ? `${intent}_example` : intent });
    // Outside San José: no dead end, a vote for their city.
    if (!isSanJoseZip(z)) return onGo(`/next?${new URLSearchParams({ zip: z.trim(), from: "home" }).toString()}`);
    onGo(intentDestination(intent, s.trim(), z.trim()));
  };

  // Picked from the city's list: the street and ZIP are exact, so straight on. No ZIP on file: they add it.
  const suggest = useStreetSuggest(
    street,
    (a) => {
      setStreet(a.street);
      setNudge(null);
      if (a.zip) {
        setZip(a.zip);
        read(a.street, a.zip, "form");
      } else zipRef.current?.focus();
    },
    arrival ? "card" : intent,
  );

  const field =
    "h-[52px] min-w-0 rounded-xl border border-[#d9dcd5] bg-white px-4 text-[16px] outline-none transition-smooth placeholder:text-[#8b9089] focus:border-foreground focus:ring-2 focus:ring-foreground/10 sm:h-14";

  return (
    <motion.section
      key={intent}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className={`mx-auto grid gap-8 px-5 pb-16 pt-5 sm:px-6 md:pt-12 lg:items-center lg:gap-14 lg:pb-24 ${arrival ? "max-w-3xl" : "max-w-6xl lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]"}`}
    >
      <div>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label={`${c.answer}. Back to the homepage`}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-border bg-secondary/60 py-1.5 pl-3 pr-4 text-[14px] text-foreground/80 transition-smooth hover:border-foreground/40"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> {c.answer}
          </button>
        )}
        {arrival && <p className="mb-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-accent-soft-foreground">From a house card someone shared</p>}
        <h1 className={`${onBack ? "mt-5" : ""} font-display text-[26px] font-semibold leading-[1.15] tracking-[-0.02em] min-[390px]:text-[26px] md:text-[26px]`}>
          {teaser ? (
            <>
              {teaser.lead} <em className="not-italic text-muted-foreground">{teaser.turn}</em>
            </>
          ) : arrival ? (
            <>
              Someone shared a home's city record with you. <em className="not-italic text-muted-foreground">What's on file for yours?</em>
            </>
          ) : (
            c.headline
          )}
        </h1>
        <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-[#4b5049] md:mt-4 md:text-[16px]">
          {arrival ? "Every permit on your home, what the city signed off, who did the work, and its fire, flood and quake maps. Type your address and it's yours in about a minute." : c.sub}
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            read(street, zip, "form");
          }}
          className={`mt-6 max-w-xl rounded-[18px] border border-border bg-white p-3 shadow-[0_1px_2px_rgba(20,24,20,0.05),0_20px_50px_-26px_rgba(20,24,20,0.3)]`}
        >
          <div className="grid grid-cols-[minmax(0,1fr)_96px] gap-2 sm:grid-cols-[minmax(0,1fr)_104px_auto]">
            <div className="relative min-w-0">
              <input
                ref={streetRef}
                value={street}
                onChange={(e) => {
                  setStreet(e.target.value);
                  setNudge(null);
                }}
                placeholder={c.placeholder}
                aria-label="House number and street"
                autoComplete="off"
                {...suggest.inputProps}
                className={`${field} w-full`}
              />
              {suggest.list}
            </div>
            <input
              ref={zipRef}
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
              {arrival ? "Show me mine" : c.cta} <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          {nudge && <p className="px-1 pt-2.5 text-[14px] text-destructive">{nudge}</p>}
        </form>
        <p className="mt-3 max-w-xl text-[14px] text-muted-foreground">Free. Straight from San José's records. No ads, no ratings.</p>
      </div>

      {/* Quietly, beside the main task: what a home's history holds, and that it's theirs for a small, one-time price. */}
      {/* From a friend's card, the one thing on the page is their own address. */}
      {!arrival && (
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
        <p className="mt-3 text-[14px] leading-snug text-muted-foreground">Or all of them in one PDF, for your home: <s>{HOME_LIST_PRICE}</s> {HOME_PRICE} per home, a {HOME_PROMO}.</p>
        <button
          type="button"
          onClick={() => {
            track("home_door_clicked", { door: "house", where: `${intent}_history_sample` });
            onGo(`/house/history/sample${intent === "buy" ? "?as=buyer" : intent === "sell" ? "?as=seller" : ""}`);
          }}
          className="group mt-2 inline-flex min-h-[40px] items-center gap-1 text-[14px] font-semibold text-accent-soft-foreground underline-offset-4 hover:underline"
        >
          See a sample home's history <ArrowRight className="h-3.5 w-3.5 transition-smooth group-hover:translate-x-0.5" />
        </button>
      </aside>
      )}
    </motion.section>
  );
}
