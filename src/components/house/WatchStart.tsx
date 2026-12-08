// /watch with no email link: the front door to permit alerts. One address in;
// every permit underway there, each with "Email me when the city updates it".
// Same record as /house (useHomeData + houseReport); the address lives in the
// URL so a link reopens it. A permit still in plan review isn't in that
// record yet: we look the address up in our index of permits in review
// (review_permits_at) and ask "Is this the one?"; failing that, the number.
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Loader2 } from "lucide-react";
import KeepPosted from "@/components/house/KeepPosted";
import WatchByNumber, { type ReviewMatch } from "@/components/house/WatchByNumber";
import { supabase } from "@/integrations/supabase/client";
import { addressKey } from "../../../supabase/functions/_shared/reviewIndex";
import { useHomeData } from "@/lib/useHomeData";
import { houseReport } from "@/lib/houseReport";
import { houseAddress, houseUrl, isSanJoseZip, looksLikeStreet } from "@/lib/houseLookup";
import { track } from "@/lib/analytics";

export default function WatchStart() {
  const [params, setParams] = useSearchParams();
  const qStreet = params.get("street") ?? "";
  const qZip = params.get("zip") ?? "";
  const [street, setStreet] = useState(qStreet);
  const [zip, setZip] = useState(qZip);
  const [nudge, setNudge] = useState<string | null>(null);
  const ready = looksLikeStreet(qStreet) && isSanJoseZip(qZip);
  const address = useMemo(() => (ready ? houseAddress(qStreet, qZip) : undefined), [ready, qStreet, qZip]);
  const home = useHomeData(address);
  const done = ready && (home.settled || (!!home.parcel && home.cityDone));
  const open = useMemo(
    () => (done ? houseReport({ street: qStreet, zip: qZip, signal: home.signal, parcel: home.parcel, inspections: home.inspections, reader: "owner" }).rows.filter((r) => r.state === "in_progress" && r.permit) : []),
    [done, qStreet, qZip, home.signal, home.parcel, home.inspections],
  );
  // Permits still in plan review at this address: not in the record above until they're issued.
  const [review, setReview] = useState<ReviewMatch[] | null>(null);
  useEffect(() => {
    setReview(null);
    const key = ready ? addressKey(qStreet) : null;
    if (!key) return setReview([]);
    let live = true;
    supabase
      .rpc("review_permits_at" as never, { p_house: key.house, p_key: key.key, p_zip: qZip.trim() } as never)
      .then(({ data, error }) => live && setReview(error || !Array.isArray(data) ? [] : (data as ReviewMatch[])));
    return () => {
      live = false;
    };
  }, [ready, qStreet, qZip]);
  const looked = done && review !== null;
  const reviewing = review ?? [];
  useEffect(() => {
    if (looked) track("permit_watch_lookup", { zip: qZip, open: open.length, review: reviewing.length });
  }, [looked, qZip, open.length, reviewing.length]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!looksLikeStreet(street)) return setNudge("Add the house number and street, like 1553 Ilikai Ave.");
    if (!/^\d{5}$/.test(zip.trim())) return setNudge("Add the 5-digit ZIP.");
    if (!isSanJoseZip(zip)) return setNudge("Permit alerts work for San José addresses for now.");
    setNudge(null);
    setParams({ street: street.trim(), zip: zip.trim() });
  };
  const field = "h-[50px] min-w-0 rounded-xl border border-input bg-background px-4 text-[16px] outline-none transition-smooth focus:border-foreground";

  return (
    <>
      <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Permit alerts</p>
      <h1 className="mt-2 text-[26px] font-semibold leading-[1.15] tracking-[-0.02em]">
        Stop checking the city's site. <span className="text-muted-foreground">We'll tell you when your permit moves.</span>
      </h1>
      <p className="mt-3 text-[16px] leading-snug text-foreground/75">An email the day a review asks for changes, when it's issued, when an inspection is marked done, when it's finaled, or when it's close to expiring. Nothing else.</p>

      <form onSubmit={submit} className="mt-6 grid gap-2 sm:grid-cols-[1fr_7rem_auto]">
        <label className="sr-only" htmlFor="watch-street">Street address</label>
        <input id="watch-street" className={field} placeholder="Street address" autoComplete="address-line1" value={street} onChange={(e) => setStreet(e.target.value)} />
        <label className="sr-only" htmlFor="watch-zip">ZIP</label>
        <input id="watch-zip" className={field} placeholder="ZIP" inputMode="numeric" autoComplete="postal-code" maxLength={5} value={zip} onChange={(e) => setZip(e.target.value)} />
        <button type="submit" className="inline-flex h-[50px] items-center justify-center gap-2 rounded-xl bg-foreground px-5 text-[15px] font-semibold text-background transition-smooth hover:bg-foreground/90">
          Find my permit <ArrowRight className="h-4 w-4" />
        </button>
      </form>
      {nudge && <p className="mt-2 text-[14px] text-foreground/80">{nudge}</p>}

      {ready && (
        <div className="mt-8 space-y-3">
          {!looked ? (
            <p className="flex items-center gap-2 text-[15px] text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Reading the city's record for {qStreet}…
            </p>
          ) : open.length || reviewing.length ? (
            <>
              {reviewing.map((m) => (
                <WatchByNumber key={m.permit_number} found={m} street={qStreet} zip={qZip} />
              ))}
              {open.length > 0 && (
                <p className="text-[14px] text-muted-foreground">
                  {open.length === 1 ? "One permit is underway" : `${open.length} permits are underway`} at {qStreet}. From the City of San José's permit record.
                </p>
              )}
              {open.map((row, i) => (
                <KeepPosted key={row.permit} rows={open} row={row} street={qStreet} zip={qZip} startOpen={i === 0 && !reviewing.length} from="watch" />
              ))}
            </>
          ) : (
            <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
              <p className="text-[16px] font-semibold leading-tight">No permit is underway at {qStreet} right now</p>
              <p className="mt-1 text-[14px] leading-snug text-muted-foreground">
                If it was filed or issued in the last day or two, the city's record may not show it here yet. The permit number works from the day it's filed.
              </p>
              <Link to={houseUrl(qStreet, qZip)} className="hit mt-3 inline-flex items-center gap-1.5 text-[14px] font-semibold underline-offset-4 hover:underline">
                See everything on file for this house <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>
      )}

      <div className="mt-8">
        <WatchByNumber other={reviewing.length > 0} />
      </div>
    </>
  );
}
