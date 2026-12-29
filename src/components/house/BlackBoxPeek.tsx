/**
 * /house, once the address is in: the permit pilot's first read of the home (two real
 * rows from the city's file, the count, one honest line), then one ask: the whole
 * history as a PDF for $4.99. Signed out, the ask becomes "save it to you" first.
 * Already bought: one tap to it. A partial record (the city's file didn't answer) shows
 * no counts and sells nothing. Styles: home/landing.css (.hl). Words: lib/blackBoxCopy.ts.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { GoogleSignIn } from "@/components/auth/GoogleButton";
import { track } from "@/lib/analytics";
import { hasHomeAccess } from "@/lib/billing";
import type { RecordRow } from "@/lib/homeRecord";
import { missNote, type CityRecord } from "@/lib/cityRecord";
import { historyPeek } from "@/lib/historyPeek";
import { tidyName } from "@/lib/houseReport";
import { HOUSE_PAGE, PAYWALL, pilotRead } from "@/lib/blackBoxCopy";
import { SAMPLE_PATH } from "@/lib/landingCopy";
import { useHistoryCheckout } from "@/lib/useHistoryCheckout";
import NotYetAsk from "@/components/house/NotYetAsk";

type Props = {
  street: string;
  zip: string;
  rows: RecordRow[];
  /** The city's file has been read (or we stopped waiting). */
  ready: boolean;
  /** Only part of it answered: say so, count nothing, sell nothing. */
  partial: boolean;
  /** The city's answer, to say truthfully why the history isn't shown (missNote). */
  city?: CityRecord | null;
};

const statusClass = (r: RecordRow) => (r.state === "finaled" ? "ok" : r.state === "expired" || r.state === "open" ? "hmm" : "mid");

export default function BlackBoxPeek({ street, zip, rows, ready, partial, city }: Props) {
  const peek = useMemo(() => historyPeek(rows, 2), [rows]);
  const since = useMemo(() => {
    const years = rows.filter((r) => r.state !== "cancelled" && r.year).map((r) => r.year as number);
    return years.length ? Math.min(...years) : null;
  }, [rows]);
  const read = pilotRead(peek, since);
  const miss = missNote(city);
  const pay = useHistoryCheckout({ street, zip, from: "house", permits: peek.permits });
  const historyUrl = `/house/history?${new URLSearchParams({ street, zip }).toString()}`;

  // Already theirs? One tap to it, never a second payment.
  const [owned, setOwned] = useState(false);
  useEffect(() => {
    if (!pay.member) return;
    let alive = true;
    hasHomeAccess(street, zip).then((yes) => alive && setOwned(yes));
    return () => {
      alive = false;
    };
  }, [pay.member, street, zip]);

  // Counted once, when the first read is on screen: the top of the $4.99 funnel.
  const viewed = useRef(false);
  useEffect(() => {
    if (!ready || viewed.current) return;
    viewed.current = true;
    track("find_history_offer_viewed", { permits: peek.permits, loose: peek.loose, partial, from: "house" });
  }, [ready, partial, peek.permits, peek.loose]);

  if (!ready)
    return (
      <div className="reading-lines" aria-live="polite">
        {HOUSE_PAGE.reading.map((l, i) => (
          <span key={l} style={{ animationDelay: `${i * 420}ms` }}>
            {l}
          </span>
        ))}
      </div>
    );

  if (partial)
    return (
      <div className="brief partial-note" role="status">
        <b>{miss.title}</b>
        <p>{miss.body}</p>
        {miss.retry && (
          <div className="paywall">
            <button type="button" className="btn" onClick={() => window.location.reload()}>
              Try again
            </button>
          </div>
        )}
      </div>
    );

  return (
    <div className="brief">
      <p className="peek-h">{read.headline}</p>
      {peek.rows.length > 0 && (
        <ul className="brief-list">
          {peek.rows.map((r, i) => (
            <li key={`${r.permit ?? r.what}-${i}`}>
              <span className="yr">{r.year ?? "—"}</span>
              <span className="txt">
                <b>{r.what}</b>
                {r.contractor ? ` · ${tidyName(r.contractor)}` : ""}
              </span>
              <span className={statusClass(r)}>{r.stateLabel.toLowerCase()}</span>
            </li>
          ))}
        </ul>
      )}
      {read.rest && <p className="peek-rest">{read.rest}</p>}
      <p className="peek-note">{read.note}</p>

      {read.sell && (
        <div className="paywall">
          {owned ? (
            <>
              <Link className="btn" to={historyUrl} onClick={() => track("house_history_opened", { from: "house_owned" })}>
                {PAYWALL.owned} <span className="arr">→</span>
              </Link>
              <p className="terms">{PAYWALL.ownedSub}</p>
            </>
          ) : !pay.askSignIn ? (
            <>
              <button type="button" className="btn" onClick={pay.unlock} disabled={pay.busy} aria-busy={pay.busy}>
                <span>
                  {PAYWALL.button} <span className="arr">→</span>
                </span>
                <small>
                  <s>{PAYWALL.was}</s> {PAYWALL.price} · {PAYWALL.terms}
                </small>
              </button>
              <p className="terms">
                <a href={SAMPLE_PATH} target="_blank" rel="noopener" onClick={() => track("home_sample_opened", { from: "house" })}>
                  {PAYWALL.sample} →
                </a>
              </p>
            </>
          ) : (
            <div className="signin">
              <h3>{PAYWALL.signInTitle}</h3>
              <p>{PAYWALL.signInSub}</p>
              <div className="signin-row">
                {pay.providers.google && (
                  <GoogleSignIn
                    onRedirect={pay.google}
                    onStart={() => track("find_history_signin", { via: "google_token" })}
                    onSignedIn={() => void pay.checkout()}
                    fallback={
                      <button type="button" className="btn" onClick={pay.google} disabled={pay.busy}>
                        {PAYWALL.google}
                      </button>
                    }
                  />
                )}
                <Link
                  className="btn-quiet"
                  to={`/login?mode=signup&next=${encodeURIComponent(pay.here())}`}
                  onClick={() => track("find_history_signin", { via: "email" })}
                >
                  {pay.providers.google ? PAYWALL.email : PAYWALL.emailOnly}
                </Link>
              </div>
            </div>
          )}
          {pay.error && <p className="err">{pay.error}</p>}
        </div>
      )}
      <NotYetAsk from="house" armed={read.sell && !owned && !pay.busy} signInStep={pay.askSignIn} />
    </div>
  );
}
