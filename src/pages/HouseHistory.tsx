// The home's full history, unlocked (Homeowner Permit Unlock): every permit,
// every inspection note, and a link to every document the city holds, on one
// page that downloads as one PDF in one click. Before the unlock, the same
// page shows what's waiting (HistoryUnlock). Access is the server's call
// (has_home_access); after Stripe, the webhook can take a few seconds, so a
// return with ?paid=1 checks again until it lands. Someone back from paying
// never sees the pay screen again: they see "confirming", then their history.
// The record shows once it's read, not row by row, and the download button
// works from the first second (it waits for the record, then opens).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Wordmark from "@/components/Wordmark";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Check, Download, Loader2 } from "lucide-react";
import HistoryUnlock from "@/components/find/HistoryUnlock";
import NotYetAsk from "@/components/house/NotYetAsk";
import { clearCheckout, takeCheckoutLeft } from "@/lib/notYet";
import { NextSteps } from "@/components/house/HouseLead";
import HistoryRows from "@/components/house/HistoryRows";
import { IntentAsk, useIntent } from "@/components/house/HomeTriage";
import HouseAge from "@/components/house/HouseAge";
import HistoryGlance, { type MapTile } from "@/components/house/HistoryGlance";
import PermitTimeline from "@/components/house/PermitTimeline";
import JobList from "@/components/house/JobList";
import { houseAge } from "@/lib/houseAge";
import { INTENTS, isLoose, triage, type Intent } from "@/lib/homeTriage";
import { startingList } from "@/lib/jobList";
import { useJobList } from "@/lib/useJobList";
import { ON_SCREEN } from "@/lib/historyFold";
import { shortlistUrl } from "@/lib/homeGateway";
import { projectAskUrl } from "@/lib/projectScope";
import { useAuth } from "@/context/AuthContext";
import { track } from "@/lib/analytics";
import { hasHomeAccess, homeKey } from "@/lib/billing";
import { cleanStreet, houseAddress, isSanJoseZip, looksLikeStreet } from "@/lib/houseLookup";
import { houseReport } from "@/lib/houseReport";
import { useHomeData } from "@/lib/useHomeData";
import { missNote } from "@/lib/cityRecord";
import { useHomeWatch } from "@/lib/useHomeWatch";
import { quietSince, WatchNews, WatchSwitch } from "@/components/house/SinceYouLooked";
import LeftOff from "@/components/house/LeftOff";
import { DeskContext, useHomeDesk } from "@/lib/useHomeDesk";
import { HomeUpdatesStop } from "@/components/house/HomeUpdatesStop";
import ThumbsFeedback from "@/components/feedback/ThumbsFeedback";
import { historyFileName } from "@/lib/historyFileName";


// "Stop these emails" from the weekly home-changes email lands here too (?stop=token).
export default function HouseHistoryPage() {
  const [params] = useSearchParams();
  const stop = params.get("stop");
  return stop ? <HomeUpdatesStop token={stop} /> : <HouseHistory />;
}

function HouseHistory() {
  const [params] = useSearchParams();
  // Just the street: a pasted "…San Jose CA 95124" would hide the city's full file.
  const street = cleanStreet(params.get("street") ?? "");
  const zip = params.get("zip") ?? "";
  const paid = params.get("paid") === "1";
  // Arrived from "we take it from here" (/find, after the $49): the history is part of what they bought.
  const withUs = params.get("with") === "us";
  // A buyer or seller: what to ask, or what to close out, leads their copy.
  const qAs = params.get("as");
  const as = qAs === "buyer" || qAs === "seller" ? qAs : null;
  const [intent, pickIntent, restoreIntent] = useIntent(as === "seller" ? "selling" : null);
  const navigate = useNavigate();
  const ok = looksLikeStreet(street) && isSanJoseZip(zip);
  const address = useMemo(() => (ok ? houseAddress(street, zip) : undefined), [ok, street, zip]);
  const data = useHomeData(address);
  const r = useMemo(
    () => (address ? houseReport({ street, zip, signal: data.signal, parcel: data.parcel, inspections: data.inspections, reader: as === "buyer" ? "deal" : "owner" }) : null),
    [address, street, zip, data.signal, data.parcel, data.inspections, as],
  );
  const rows = useMemo(() => r?.rows ?? [], [r]);
  const steps = (r?.steps ?? []).filter((x) => !(as === "seller" && x.action.kind === "project"));
  const ready = !!address && (data.settled || !!(data.parcel && data.cityDone));
  const { user, loading } = useAuth();
  const member = !!user && !user.is_anonymous;
  // Who, not the session object: a token refresh shouldn't re-check and flash the page.
  const uid = user?.id ?? null;
  const [access, setAccess] = useState<boolean | null>(null);
  // Back from Stripe without paying? Then the history isn't theirs, and we ask why (NotYetAsk).
  const [leftCheckout, setLeftCheckout] = useState(false);
  useEffect(() => {
    if (access === false) setLeftCheckout(takeCheckoutLeft(street, zip));
    else if (access) clearCheckout(street, zip);
  }, [access, street, zip]);
  // Back from Stripe and confirmed: said once, at the top.
  const [justPaid, setJustPaid] = useState(false);
  // Back from Stripe, and the confirmation is slower than usual.
  const [slow, setSlow] = useState(false);
  const [round, setRound] = useState(0);

  // Theirs? Back from paying, the webhook may still be on its way: ask again for a minute.
  useEffect(() => {
    if (loading) return;
    if (!ok) return setAccess(false);
    // Any session is asked, a guest's too: a guest who paid $49 on /find has this history on their guest session.
    // No session and not back from paying: the pay screen. Back from paying: keep confirming, never the pay screen.
    if (!uid && !paid) return setAccess(false);
    let alive = true;
    let tries = 0;
    setAccess(null);
    setSlow(false);
    const check = async () => {
      const yes = uid ? await hasHomeAccess(street, zip) : false;
      if (!alive) return;
      if (yes) {
        if (paid) {
          setJustPaid(true);
          // A refresh shouldn't confirm the payment all over again.
          const u = new URL(window.location.href);
          u.searchParams.delete("paid");
          window.history.replaceState(window.history.state, "", u.pathname + u.search);
        }
        return setAccess(true);
      }
      if (!paid) return setAccess(false);
      if (++tries >= 24) return setSlow(true);
      setTimeout(check, 2500);
    };
    check();
    return () => {
      alive = false;
    };
  }, [loading, uid, ok, street, zip, paid, round]);

  useEffect(() => {
    if (access) track("house_history_opened", { from: justPaid ? "paid" : params.get("from") === "changes" ? "changes" : "return", permits: rows.length });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [access]);

  // The record shows when it's read. If a slow source is still out after 20 seconds, what's in hand is the record.
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    if (!access) return;
    const t = setTimeout(() => setWaited(true), 20000);
    return () => clearTimeout(t);
  }, [access]);
  const shown = ready || (waited && rows.length > 0);
  // The city's own file didn't answer: what we have is a few recent permits, not the history.
  // Never print it or count it as the whole thing.
  const partial = shown && !!r?.partial;
  // Why the full file isn't shown, said truthfully: didn't answer, no such property, or more than one.
  const miss = missNote(data.city);

  // The job list: starts once, on the city's full file, with what's due and the open permits
  // the same crew can close; after that it's theirs (lib/useJobList.ts).
  const full = shown && !partial && !!data.city && rows.length > 0;
  // What changed since their last visit, and the weekly email (docs/home-history-updates.md). Only on the city's full file.
  const { watch, setNotify } = useHomeWatch({ on: !!access && full, street, zip, permits: full ? (data.city?.permits ?? null) : null });
  const start = useMemo(() => {
    if (!full) return null;
    const t = triage(rows);
    return startingList(houseAge(rows).parts, [...t.watch, ...t.older.filter(isLoose)]);
  }, [full, rows]);
  // Everything they do here, kept with their account: the job list, who they asked, the notes
  // they sent, the download, why they're here (lib/useHomeDesk.ts, docs/home-desk.md).
  const desk = useHomeDesk({ on: !!access, home: homeKey(street, zip), street, zip });
  const jobs = useJobList(desk, start);
  const choose = (k: Intent) => {
    pickIntent(k);
    desk.setIntent(k);
  };
  // Why they're here, as they said last time, unless this link says otherwise.
  const savedIntent = desk.opened?.intent ?? null;
  useEffect(() => {
    if (savedIntent && !intent && INTENTS.some((i) => i.key === savedIntent)) restoreIntent(savedIntent as Intent);
  }, [savedIntent]); // eslint-disable-line react-hooks/exhaustive-deps

  // The map at the top: each section, its count, and its one-line news, in page order.
  const tiles = useMemo<MapTile[]>(() => {
    if (!full) return [];
    const loose = rows.filter(isLoose).length;
    const { parts } = houseAge(rows);
    const past = parts.filter((a) => a.status === "past").length;
    const due = parts.filter((a) => a.status === "due").length;
    const n = jobs.items.length;
    return [
      { id: "permits", n: String(rows.length), label: "Permits", news: loose
          ? `${loose} never signed off`
          : rows.every((x) => x.state === "finaled" || x.state === "cancelled")
            ? "All signed off"
            : `${rows.filter((x) => x.state === "finaled").length} of ${rows.filter((x) => x.state !== "cancelled").length} signed off`,
        tone: loose ? "hmm" : "ok",
      },
      ...(parts.length
        ? [
            {
              id: "ages",
              n: String(parts.length),
              label: "Parts dated",
              news: past ? `${past} past ${past === 1 ? "its" : "their"} typical life` : due ? `${due} in ${due === 1 ? "its" : "their"} last stretch` : "Each with its next service",
              tone: (past || due ? "hmm" : "ok") as MapTile["tone"],
            },
          ]
        : []),
      { id: "job-list", n: String(n), label: "Job list", news: n ? "Yours to review" : "Add as you go", tone: "quiet" },
    ];
  }, [full, rows, jobs.items.length]);

  // The download is the browser's print-to-PDF, which names the file after the page title:
  // "Your home history - <address>". Set while the history is open, so Cmd+P gets it too.
  useEffect(() => {
    if (!access) return;
    const was = document.title;
    document.title = historyFileName(street, zip);
    return () => {
      document.title = was;
    };
  }, [access, street, zip]);

  // Download works from the first tap: before the record is read, it waits, then opens.
  const [wantPrint, setWantPrint] = useState(false);
  const printed = useRef(false);
  const print = useCallback(() => {
    track("house_history_downloaded", { permits: rows.length, docs: rows.reduce((n, x) => n + x.docs.length, 0), waited: !shown });
    desk.log({ kind: "pdf" });
    window.print();
  }, [rows, shown, desk.log]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!wantPrint || !shown || printed.current) return;
    printed.current = true;
    setWantPrint(false);
    // One frame for the rows to paint before the print dialog takes the page.
    requestAnimationFrame(() => {
      print();
      printed.current = false;
    });
  }, [wantPrint, shown, print]);

  if (!ok)
    return (
      <main className="mx-auto max-w-xl px-6 py-24 text-center">
        <p className="font-display text-[26px] font-normal">Look up a San José address first.</p>
        <Link to="/house" className="mt-4 inline-block underline underline-offset-4">
          Look up a house
        </Link>
      </main>
    );

  const place = street.trim().replace(/\s+/g, " ").toLowerCase().replace(/\b([a-z])/g, (c) => c.toUpperCase());
  const download = () => (partial ? undefined : shown ? print() : setWantPrint(true));

  return (
    <DeskContext.Provider value={desk}>
    <div className="hl print:bg-white">
      {/* The PDF is Haleo's: no browser URL or date in the margins (page margin 0), and Haleo's own
          header and footer on every page, repeated by the print frame below. */}
      <style>{`@page { size: letter; margin: 0; } @media print { html, body { background: #fff; } }`}</style>
      <header className="mini-head print:hidden">
        <div className="mini-in">
          <Wordmark />
          {member ? (
            <Link className="mini-tag" to="/account#homes">
              your homes →
            </Link>
          ) : (
            <p className="mini-tag">your home history</p>
          )}
        </div>
      </header>
      <table className="print-frame">
        <thead>
          <tr>
            <td>
              <div className="print-head">
                <Wordmark to={null} />
                <span>Your home history · {place}</span>
              </div>
            </td>
          </tr>
        </thead>
        <tfoot>
          <tr>
            <td>
              <div className="print-foot">
                <span>Made by Haleo · haleo.studio</span>
                <span>From the City of San José's permit records</span>
              </div>
            </td>
          </tr>
        </tfoot>
        <tbody>
          <tr>
            <td>
      <main className="mx-auto max-w-3xl px-5 pb-24 pt-8 sm:px-6 print:max-w-none print:px-0">
        {access === null ? (
          <div className="mt-10 max-w-xl">
            <p className="flex items-center gap-2 text-[16px] font-semibold">
              <Loader2 className="h-4 w-4 animate-spin" /> {paid ? "Payment received. Opening your home's history…" : "Opening your home's history…"}
            </p>
            {paid && !slow && <p className="mt-2 text-[14px] text-muted-foreground">Stripe is confirming it with us. This usually takes a few seconds; you don't need to do anything.</p>}
            {paid && slow && (
              <div className="mt-4 rounded-2xl border border-border bg-card p-4 text-[15px] leading-relaxed">
                Stripe sent you back, so the payment went through. Their confirmation is taking longer than usual to reach us. You won't be charged twice.
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <button type="button" onClick={() => setRound((n) => n + 1)} className="min-h-[44px] rounded-xl bg-foreground px-4 text-[15px] font-semibold text-background">
                    Check again
                  </button>
                  {!user && (
                    <Link to={`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`} className="text-[14px] font-semibold underline underline-offset-4">
                      Sign in with the account you paid with
                    </Link>
                  )}
                  <a href="mailto:hello@haleo.studio?subject=My%20home%20history" className="text-[14px] underline underline-offset-4">
                    Or write to hello@haleo.studio
                  </a>
                </div>
              </div>
            )}
          </div>
        ) : !access ? (
          <div className="mt-4">
            <HistoryUnlock street={street} zip={zip} rows={rows} reading={!ready || !!r?.partial} as={as} from="history" />
            <NotYetAsk from="history" armed={ready && !r?.partial} leftCheckout={leftCheckout} />
          </div>
        ) : (
          <>
            {justPaid && (
              <p className="mb-5 flex items-start gap-2.5 rounded-2xl border border-border bg-card px-4 py-3 text-[15px] leading-snug shadow-soft print:hidden">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" strokeWidth={2.5} />
                <span>
                  {withUs ? (
                    <>
                      <span className="font-semibold">Part of your $49, and yours for good.</span>
                    </>
                  ) : (
                    <>
                      <span className="font-semibold">Paid. This history is yours for good.</span>
                    </>
                  )}{" "}
                  {member
                    ? "It's kept in your Haleo account, under Your homes, to open or download again anytime."
                    : "Saved in this browser. To open it anywhere, sign in with the email you paid with."}
                </span>
              </p>
            )}
            <p className="eyebrow">Your home's history</p>
            <h1 className="mt-2 text-[clamp(2rem,5.6vw,3rem)]">{place}</h1>
            {partial ? (
              <div className="mt-3 rounded-2xl border border-border bg-card p-4 text-[15px] leading-relaxed print:hidden">
                <p className="font-semibold">{miss.title}</p>
                <p className="mt-1 text-foreground/75">
                  {miss.retry ? "" : `${miss.body} `}What's below is only the handful of recent permits in the city's open data, not this home's whole history, so we're not
                  letting you save it yet.{miss.retry ? " Give it a minute and try again." : ""} Your purchase stays put.
                </p>
                {miss.retry && (
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="mt-3 min-h-[44px] rounded-xl bg-foreground px-4 text-[15px] font-semibold text-background"
                  >
                    Try again
                  </button>
                )}
              </div>
            ) : (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
                <p className="text-[15px] text-[color:var(--muted)]">
                  San José {zip} · {shown ? "Read" : "Reading every permit the city has on this home…"}{" "}
                  {new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  {quietSince(watch) && <span className="print:hidden"> · {quietSince(watch)}</span>}
                </p>
                <button type="button" onClick={download} aria-busy={wantPrint} className="tg-btn quiet print:hidden" style={{ minHeight: 44 }}>
                  {wantPrint ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} {wantPrint ? "Getting every page ready…" : "Download everything (PDF)"}
                </button>
              </div>
            )}
            {watch && !partial && <WatchSwitch watch={watch} onNotify={setNotify} />}
            {!partial && desk.opened && <LeftOff desk={desk.opened} />}

            {as === "buyer" && shown && steps.length > 0 && (
              <div className="mt-8 print:break-inside-avoid">
                <NextSteps
                  title={as === "buyer" ? "What to ask before you offer" : "Before you list"}
                  sub={as === "buyer" ? "From this home's record, each written for you to send to the seller or their agent." : "Close these out on your schedule, so they don't come up for the first time in escrow."}
                  steps={steps}
                  onProject={() => navigate(projectAskUrl(street, zip))}
                  onCheck={(name) => navigate(shortlistUrl({ name, project: null, zip }))}
                />
              </div>
            )}

            {shown ? (
              <>
                {/* The city's portal hasn't answered (yet): say so, rather than pass the feed's few recent permits off as the history.
                    useHomeData keeps listening, so the full record replaces this when it lands. */}
                {!data.city && (
                  <div className="mt-6 rounded-2xl border border-accent/50 bg-accent/[0.08] px-4 py-3.5 text-[15px] leading-snug">
                    <p className="font-semibold">The city's permit portal is slow right now.</p>
                    <p className="mt-1 text-foreground/80">
                      This shows {rows.length === 1 ? "the 1 permit" : `the ${rows.length} permits`} from the city's open-data feed, which carries only recent ones. Your full history, with every document, usually follows in a moment.
                    </p>
                    <button type="button" onClick={() => window.location.reload()} className="mt-2 min-h-[44px] text-[14px] font-semibold underline underline-offset-4 print:hidden">
                      Try again
                    </button>
                  </div>
                )}
                {partial ? (
                  <HistoryRows rows={rows} onScreen={ON_SCREEN} onDownload={download} />
                ) : (
                  <>
                    {/* At a glance: the house in small true facts, then a map of everything below. */}
                    {watch && <WatchNews watch={watch} />}
                    <HistoryGlance rows={rows} facts={data.city?.property?.facts} ground={r?.ground} tiles={tiles} />
                    {/* What they came for, first: the permit history, with what to do about the open ones right on them. */}
                    <PermitTimeline rows={rows} place={`${place}, San José ${zip}`} jobs={data.city ? jobs : undefined} />
                    {/* Only on the city's full file: the open-data feed carries only open or expired permits, so a newer signed-off replacement could be missing and age a part wrongly. */}
                    {data.city && <HouseAge rows={rows} jobs={jobs} />}
                    {/* Everything they gathered above, as one job for one crew, through the usual quote request. */}
                    {data.city && <JobList jobs={jobs} street={street} zip={zip} onSharpen={() => navigate(projectAskUrl(street, zip))} />}
                    <ThumbsFeedback spot="house_history" prompt="Was your home's history useful?" className="mt-6 print:hidden" />
                    {/* Last, after everything they paid for: what's next for them and this house. */}
                    <IntentAsk
                      rows={rows}
                      place={`${place}, San José ${zip}`}
                      intent={intent}
                      choose={choose}
                      onDownload={download}
                      onFind={() => navigate(projectAskUrl(street, zip))}
                    />
                  </>
                )}
              </>
            ) : (
              // One calm placeholder while the city's record is read, instead of rows arriving one by one.
              <div className="mt-8 space-y-3" aria-hidden>
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-[92px] animate-pulse rounded-2xl border border-border bg-card/60" />
                ))}
              </div>
            )}
            <p className="mt-8 text-[12px] text-muted-foreground">From the City of San José's permit records, read by Haleo. Haleo doesn't vet, endorse or rate anyone. haleo.studio</p>
          </>
        )}
      </main>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    </DeskContext.Provider>
  );
}
