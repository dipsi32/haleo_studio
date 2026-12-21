// /house — "What's on file for your house?" The free lookup: every permit
// pulled on a San Jose home, who did the work, and what the city signed off
// (or never did). The hook is curiosity about your own home; the next step
// is "planning a project? here's who has done this near you".
// Shareable: /house?street=…&zip=… reopens a lookup; sharing sends the tool.
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Check } from "lucide-react";
import { useStreetSuggest } from "@/hooks/useStreetSuggest";
import OutsideSanJose from "@/components/house/OutsideSanJose";
import AddressStep from "@/components/home/AddressStep";
import { areaForZip } from "../../supabase/functions/_shared/serviceArea";
import SiteHeader from "@/components/SiteHeader";
import { Input } from "@/components/ui/input";
import { jobOf, type JobKey } from "@/lib/projectCrews";
import type { HouseAs } from "@/lib/homeIntent";
import HouseReport from "@/components/house/HouseReport";
import BlackBoxHouse from "@/components/house/BlackBoxHouse";
import type { JobStart } from "@/components/house/HouseDetails";
import { useHomeData } from "@/lib/useHomeData";
import type { Reader } from "@/lib/houseReport";
import { shortlistUrl } from "@/lib/homeGateway";
import { track } from "@/lib/analytics";
import { cleanStreet, houseAddress, houseUrl, isSanJoseZip, looksLikeStreet } from "@/lib/houseLookup";
import { startOwnSearch } from "@/lib/homeStart";
import { saveIntakeStart } from "@/lib/intake";
import { readTeaser } from "@/lib/cardArrival";

export default function House() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  // Just the street: "5343 Lenora ave san jose" would hide the city's full file (cleanStreet).
  const qStreet = cleanStreet(params.get("street") ?? "");
  const qZip = params.get("zip") ?? "";
  const [street, setStreet] = useState(qStreet);
  const [zip, setZip] = useState(qZip);
  const [nudge, setNudge] = useState<string | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const ready = looksLikeStreet(qStreet) && /^\d{5}$/.test(qZip.trim());
  // A ZIP that's never San José: say so here, and read nothing. Split ZIPs wait for the address (HouseReport).
  const zipArea = useMemo(() => areaForZip(qZip), [qZip]);
  const outside = ready && zipArea.inSanJose === false ? zipArea : null;
  const address = useMemo(() => (ready && !outside ? houseAddress(qStreet, qZip) : undefined), [ready, outside, qStreet, qZip]);
  const home = useHomeData(address);
  const qFor = params.get("for");
  // Arrived from a friend's house card: what they found on that home leads, and the address box waits for theirs.
  const fromCard = useMemo(() => (params.get("ref") === "card" ? readTeaser(params) ?? "plain" : null), [params]);
  useEffect(() => {
    if (fromCard && !ready) track("house_card_arrived", { teaser: fromCard !== "plain", permits: fromCard === "plain" ? null : fromCard.permits });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Arrived from someone's House Wrapped (/wrapped): the story plays once it's read.
  const wrap = params.get("wrap") === "1";
  // Who they are, from the homepage: a buyer (not their home yet: "this home") or a seller.
  const qAs = params.get("as");
  const as: HouseAs | null = qAs === "buyer" || qAs === "seller" ? qAs : null;
  // A project's job (?job=kitchen): who has built it nearby leads the page.
  const job = jobOf(params.get("job"))?.key ?? null;
  const setJob = (key: JobKey) => {
    const next = new URLSearchParams(params);
    next.set("job", key);
    setParams(next, { replace: true });
  };
  const [reader, setReaderState] = useState<Reader>(qFor === "project" || qFor === "deal" ? qFor : "owner");
  const streetRef = useRef<HTMLInputElement>(null);
  // With a result on screen, the lookup folds into one line so the answer leads.
  const [formOpen, setFormOpen] = useState(false);
  const showForm = !address || formOpen;

  // Keep "who's reading" in the link, so a shared report opens the same way.
  const setReader = (r: Reader) => {
    setReaderState(r);
    const next = new URLSearchParams(params);
    next.set("for", r);
    setParams(next, { replace: true });
  };

  useEffect(() => {
    if (!address) return;
    track("house_lookup", { zip: address.zip });
    setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
  }, [address]);

  const lookUp = (at = { street, zip }) => {
    const { street: st, zip: z } = at;
    if (!looksLikeStreet(st)) return setNudge("Add the house number and street, like 123 Sample St.");
    if (!/^\d{5}$/.test(z.trim())) return setNudge("Add your 5-digit ZIP.");
    // Outside San José: no dead end. The page says so and saves their spot (OutsideSanJose).
    if (!isSanJoseZip(z)) track("house_lookup", { zip: z.trim(), outside: true });
    setNudge(null);
    setFormOpen(false);
    navigate(`${houseUrl(st, z)}&for=${reader}${as ? `&as=${as}` : ""}${job ? `&job=${job}` : ""}${wrap ? "&wrap=1" : ""}`);
  };

  // Picked from the city's list: exact, so straight to the house. No ZIP on file: they add it.
  const zipRef = useRef<HTMLInputElement>(null);
  const suggest = useStreetSuggest(
    street,
    (a) => {
      setStreet(a.street);
      setNudge(null);
      if (a.zip) {
        setZip(a.zip);
        lookUp({ street: a.street, zip: a.zip });
      } else zipRef.current?.focus();
    },
    "house",
  );

  // Their address is already known: the brief starts with it filled in.
  const planProject = (job?: JobStart) => {
    if (!address) return;
    track("house_next", { to: "project" });
    startOwnSearch(undefined, address.zip);
    saveIntakeStart({ address, ...(job?.rooms ? { rooms: job.rooms, room: job.rooms[0] } : {}), ...(job?.goals ? { goals: job.goals } : {}) });
    navigate("/brief");
  };

  // A contractor who worked on this house: their own record, read the same way.
  const checkContractor = (name: string) => {
    track("house_next", { to: "contractor" });
    startOwnSearch(undefined, address?.zip);
    navigate(shortlistUrl({ name, project: null, zip: address?.zip ?? "" }));
  };

  // The house they're touring, or the one next door.
  const another = () => {
    track("house_next", { to: "another" });
    setStreet("");
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => streetRef.current?.focus(), 450);
  };

  // The page, simply: one address box, the permit pilot's first read, one ask (docs/house-report.md).
  // Links from before keep their own pages: House Wrapped (?wrap=1), a project's crews (?job=),
  // a panel opened by name (?focus=), and a friend's house card before an address is in (?ref=card).
  const legacy = wrap || !!job || !!params.get("focus") || (!!fromCard && !ready);
  if (!legacy)
    return (
      <BlackBoxHouse
        street={qStreet}
        zip={qZip.trim()}
        address={address}
        home={home}
        outside={outside && "city" in outside ? { city: outside.city, county: outside.county } : null}
        as={as}
      />
    );

  // Before an address is in: the same step the homepage uses, so looking a home up feels the same wherever they start.
  // A buyer or seller who lands here keeps their view; "Your house, wrapped" keeps its own words below.
  if (!ready && !wrap)
    return (
      <main className="min-h-screen bg-cream">
        <SiteHeader floating={false} />
        <AddressStep intent={as === "buyer" ? "buy" : as === "seller" ? "sell" : "look"} onGo={navigate} arrival={fromCard} />
      </main>
    );

  return (
    <main className="min-h-screen bg-background">
      <SiteHeader />
      <div className={`container mx-auto px-4 pb-28 sm:px-6 ${address ? "max-w-6xl pt-24 md:pt-28" : "max-w-3xl pt-28 md:pt-32"}`}>
        {address && !formOpen && (
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setFormOpen(true);
                setTimeout(() => streetRef.current?.focus(), 50);
              }}
              className="shrink-0 rounded-full border border-border px-3.5 py-2 text-[14px] font-semibold transition-smooth hover:bg-secondary"
            >
              Look up another
            </button>
          </div>
        )}
        {showForm && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className={`max-w-3xl ${address ? "mb-8" : ""}`}>
          {!address && (
            <h1 className="font-display text-[26px] font-semibold leading-[1.15] tracking-tight md:text-[26px]">
              {wrap ? (
                <>
                  Your house, <span className="italic">wrapped.</span>
                </>
              ) : (
                <>
                  What's on file <span className="italic">for your house?</span>
                </>
              )}
            </h1>
          )}
          <p className={`mt-5 max-w-xl text-[16px] leading-relaxed text-muted-foreground ${address ? "hidden" : ""}`}>
            {wrap
              ? "Every permit the city has on file for your home, told as a story in 30 seconds: the big moments, the busiest decade, and what kind of house it is. Then share it."
              : "The permits the city has on file for your home, who did the work, and whether the city signed it off. Unfinished permits follow a house to the next job and to the sale. Better to know now."}
          </p>

          <div className="mt-8 rounded-3xl border border-border bg-card p-4 shadow-soft md:p-5">
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <div className="relative min-w-0 flex-1">
                <Input
                  ref={streetRef}
                  aria-label="Street address"
                  autoComplete="off"
                  placeholder="Street address, like 123 Sample St"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  {...suggest.inputProps}
                  onKeyDown={(e) => {
                    suggest.inputProps.onKeyDown(e);
                    if (!e.defaultPrevented && e.key === "Enter") lookUp();
                  }}
                  className="h-12 w-full rounded-full px-5 text-[16px]"
                />
                {suggest.list}
              </div>
              <Input
                ref={zipRef}
                aria-label="ZIP"
                inputMode="numeric"
                autoComplete="postal-code"
                maxLength={5}
                placeholder="ZIP"
                value={zip}
                onChange={(e) => setZip(e.target.value.replace(/\D/g, "").slice(0, 5))}
                onKeyDown={(e) => e.key === "Enter" && lookUp()}
                className="h-12 rounded-full px-5 text-[16px] sm:w-28"
              />
              <button
                type="button"
                onClick={() => lookUp()}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-foreground px-6 text-[15px] font-semibold text-background transition-smooth hover:opacity-90"
              >
                Look it up <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            {nudge && <p className="mt-3 px-2 text-[14px] text-accent">{nudge}</p>}
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 px-2 text-[12px] text-muted-foreground">
              {["No sign-up", "City records, read for you", "We don't share your address"].map((t) => (
                <li key={t} className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-sage" strokeWidth={2.5} /> {t}
                </li>
              ))}
            </ul>
          </div>
        </motion.div>
        )}

        {outside && "city" in outside && (
          <div className="mt-6">
            <OutsideSanJose street={qStreet} zip={qZip} city={outside.city} county={outside.county} why="zip" onRetry={() => {
              window.scrollTo({ top: 0, behavior: "smooth" });
              setTimeout(() => streetRef.current?.focus(), 450);
            }} />
          </div>
        )}

        {address && (
          <div ref={resultRef} className="mt-4 scroll-mt-20 md:mt-6">
            <HouseReport
              key={`${address.street}|${address.zip}`}
              street={address.street}
              zip={address.zip}
              data={home}
              reader={reader}
              as={as}
              job={job}
              onJob={setJob}
              onReader={setReader}
              onProject={planProject}
              onCheck={checkContractor}
              onAnother={another}
              autoWrap={wrap}
              focus={params.get("focus")}
            />
          </div>
        )}
      </div>
    </main>
  );
}
