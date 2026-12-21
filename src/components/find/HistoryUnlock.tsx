// /find, the last step: once the request is on its way, the home's own
// history. Its counts, a peek at real rows, what it takes to get it yourself,
// then the unlock (Homeowner Permit Unlock, one-time, Stripe Checkout).
// Checkout needs a real account, so a guest signs in first and comes back
// here with ?unlock=1, which starts the checkout. Shown nowhere earlier in the
// flow: the request comes first.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { AlertCircle, Check, Download, Loader2, Lock, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { useAuthProviders } from "@/lib/useAuthProviders";
import { GoogleSignIn } from "@/components/auth/GoogleButton";
import { HOME_PRICE, startCheckout } from "@/lib/billing";
import type { RecordRow } from "@/lib/homeRecord";
import { historyPeek, isLoose } from "@/lib/historyPeek";
import { shortName } from "@/lib/homeSummary";

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
import { track } from "@/lib/analytics";
import type { HouseAs } from "@/lib/homeIntent";

type Props = {
  street: string;
  zip: string;
  rows: RecordRow[];
  /** The record is still loading. */
  reading: boolean;
  /** A buyer or seller: what's waiting includes what to ask, or what to close out. */
  as?: HouseAs | null;
  /** Where the wall was met, for the funnel. */
  from?: "find" | "house" | "history";
};

export default function HistoryUnlock({ street, zip, rows, reading, as = null, from = "find" }: Props) {
  const { user } = useAuth();
  const member = !!user && !user.is_anonymous;
  const providers = useAuthProviders();
  const [busy, setBusy] = useState(false);
  const [askSignIn, setAskSignIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // This home's own counts and rows: the reason to want it, in its own numbers.
  const peek = historyPeek(rows);
  // On /house, under the summary: no second telling of what's unfinished, no long explainer.
  const compact = from === "house";
  const years = rows.filter((r) => r.state !== "cancelled" && r.year).map((r) => r.year as number);
  const since = years.length ? Math.min(...years) : null;
  const { permits, notes, scans: docs, loose } = peek;
  // Where the history lives once it's theirs; ?paid=1 waits for the payment to land.
  const back = `/house/history?${new URLSearchParams({ street, zip, ...(as ? { as } : {}), paid: "1" }).toString()}`;
  // What's in it, in their words.
  const extra = as === "buyer" ? ", plus what to ask the seller" : as === "seller" ? ", plus what to close out before you list" : "";
  // Come back here after signing in, and pick up where they left off.
  const here = () => {
    const u = new URL(window.location.href);
    u.searchParams.set("unlock", "1");
    return u.pathname + u.search;
  };

  const viewed = useRef(false);
  useEffect(() => {
    if (viewed.current || reading) return;
    viewed.current = true;
    track("find_history_offer_viewed", { permits, docs, loose, from, as });
  }, [reading, permits, docs, loose, from, as]);

  const checkout = async () => {
    setBusy(true);
    setError(null);
    const res = await startCheckout({ kind: "home", street, zip, returnPath: back });
    if ("granted" in res) window.location.assign(back);
    else if ("error" in res) {
      setError(res.error);
      setBusy(false);
    }
  };

  const unlock = () => {
    track("find_history_unlock_clicked", { member, permits, from, as });
    if (member) return checkout();
    setAskSignIn(true);
  };

  // Back from signing in: straight on to the payment.
  const resumed = useRef(false);
  useEffect(() => {
    if (resumed.current || !member) return;
    const u = new URL(window.location.href);
    if (u.searchParams.get("unlock") !== "1") return;
    resumed.current = true;
    u.searchParams.delete("unlock");
    window.history.replaceState(null, "", u.pathname + u.search);
    checkout();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [member]);

  const google = async () => {
    setBusy(true);
    track("find_history_signin", { via: "google" });
    const { error: e } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin + here() } });
    if (e) setBusy(false);
  };

  if (!reading && permits === 0) return null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.25 }}
      aria-labelledby="history-title"
      className="overflow-hidden rounded-3xl bg-foreground text-background shadow-lift"
    >
      <div className="p-6 md:p-8">
        <p className="truncate text-[12px] font-semibold uppercase tracking-[0.1em] text-accent">
          {as === "buyer" ? "This home's history" : "Your home's history"} · {street}
        </p>
        {reading ? (
          <p className="mt-3 flex items-center gap-2 text-[15px] text-background/70">
            <Loader2 className="h-4 w-4 animate-spin" /> Reading your home's record from the city…
          </p>
        ) : (
          <>
            {/* The counts, then the one fact that matters, in red: the city's own record, never "issues found".
                On /house the summary above already said what to deal with: here, just what's in the packet. */}
            <h2 id="history-title" className="mt-2 text-[26px] font-semibold leading-[1.15] tracking-[-0.02em]">
              {compact ? (
                <>
                  {since ? `Every permit since ${since},` : "Every permit on file,"} <span className="text-background/55">in one report.</span>
                </>
              ) : (
                <>
                  {peek.counts}
                  {peek.finding && <span className="mt-1 block text-[#F2876B]">{peek.finding}</span>}
                </>
              )}
            </h2>
            {!compact && (
            <p className="mt-4 max-w-[60ch] text-[15px] leading-[1.45] text-background/70">
              It's all public, but San José files it permit by permit. Seeing everything means{" "}
              {[
                permits === 1 ? "opening the permit" : `opening ${permits} permits`,
                notes ? `reading ${notes === 1 ? "its inspection note" : `${notes} inspection notes`}` : null,
                docs ? `downloading ${docs} scan${docs === 1 ? "" : "s"}` : null,
              ]
                .filter(Boolean)
                .join(", ")
                .replace(/, ([^,]*)$/, " and $1")}
              , one at a time. Here, it's one report.
            </p>
            )}

            {/* The real record, not a teaser: newest first, the unfinished ones always in view. */}
            <ul className="mt-5 border-t border-background/15">
              {peek.rows.map((r, i) => (
                <li key={`${r.permit}-${i}`} className="flex items-center justify-between gap-3 border-b border-background/15 py-3.5 text-[15px]">
                  <span className="min-w-0 truncate">
                    <span className="font-semibold tabular-nums">{r.year ?? "—"}</span>
                    <span className="text-background/50"> · </span>
                    {cap(shortName(r.what, r.detail?.type ?? null))}
                  </span>
                  {r.state === "finaled" ? (
                    <span className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-[#7CC79B]">
                      <Check className="h-4 w-4" strokeWidth={2.5} /> Signed off
                    </span>
                  ) : isLoose(r) ? (
                    <span className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-accent">
                      <AlertCircle className="h-4 w-4" strokeWidth={2.5} /> No final sign-off
                    </span>
                  ) : (
                    <span className="shrink-0 text-background/60">{r.stateLabel}</span>
                  )}
                </li>
              ))}
            </ul>
            {peek.rest && (
              <p className="mt-3 flex items-center gap-2 text-[14px] text-background/60">
                <Lock className="h-3.5 w-3.5 shrink-0" /> {peek.rest}, in the packet
              </p>
            )}
            {loose > 0 && !compact && (
              <p className="mt-4 text-[15px] leading-[1.45] text-background">
                For each one never signed off: who pulled it, which inspections it passed, and the city's own scans. What you'd want in hand before a buyer, an inspector or the next contractor asks.
              </p>
            )}
          </>
        )}
      </div>

      <div className="border-t border-background/10 bg-background/[0.04] p-5 md:px-8">
        {!askSignIn ? (
          <>
            <button
              type="button"
              onClick={unlock}
              disabled={busy || reading}
              className="flex min-h-[64px] w-full flex-col items-center justify-center rounded-2xl bg-accent px-6 py-3 text-foreground transition-smooth hover:brightness-105 disabled:opacity-60"
            >
              <span className="inline-flex items-center gap-2 text-[16px] font-semibold">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Get the full permit packet
              </span>
              <span className="mt-0.5 text-[14px]">One-time {HOME_PRICE} · PDF</span>
            </button>
            <p className="mt-2.5 text-center text-[14px] leading-[1.4] text-background/60">
              {reading ? "Every permit the city has on this home, in one download, once we've read it all." : null}
              {!reading && [permits ? `All ${permits} permit${permits === 1 ? "" : "s"}` : null, notes ? `${notes} inspection note${notes === 1 ? "" : "s"}` : null, docs ? `${docs} city scan${docs === 1 ? "" : "s"}` : null]
                .filter(Boolean)
                .join(", ")
                .replace(/, ([^,]*)$/, " and $1")}
              {!reading && `${extra} in one download. Yours to keep.`}
            </p>
            <p className="mt-1.5 text-center text-[12px] leading-snug text-background/50">Paid through Stripe, who keep your card on file, so if you'd like us to take it from here later, that's one tap.</p>
          </>
        ) : (
          <div>
            <p className="text-[15px] font-semibold">First, save it to you.</p>
            <p className="mt-0.5 text-[14px] text-background/65">So the history is yours to come back to. Then the payment, one step.</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {providers.google && (
                // Signed in on this page: straight on to the payment, no round trip.
                <GoogleSignIn
                  onRedirect={google}
                  onStart={() => track("find_history_signin", { via: "google_token" })}
                  onSignedIn={() => void checkout()}
                  fallback={
                    <button type="button" onClick={google} disabled={busy} className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-background px-5 text-[15px] font-semibold text-foreground transition-smooth hover:bg-background/90">
                      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Continue with Google
                    </button>
                  }
                />
              )}
              <Link
                to={`/login?mode=signup&next=${encodeURIComponent(here())}`}
                onClick={() => track("find_history_signin", { via: "email" })}
                className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl border border-background/25 px-5 text-[15px] font-semibold transition-smooth hover:border-background/60"
              >
                <Mail className="h-4 w-4" /> {providers.google ? "Use email instead" : "Continue with email"}
              </Link>
            </div>
          </div>
        )}
        {error && <p className="mt-3 text-center text-[14px] text-accent">{error}</p>}
      </div>
    </motion.section>
  );
}
