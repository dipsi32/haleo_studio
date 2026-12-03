// /find, the last step: once the request is on its way, the home's own
// history. Its counts, a peek at real rows, what it takes to get it yourself,
// then the unlock (Homeowner Permit Unlock, one-time, Stripe Checkout).
// Checkout needs a real account, so a guest signs in first and comes back
// here with ?unlock=1, which starts the checkout. Shown nowhere earlier in the
// flow: the request comes first.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Check, Download, Loader2, Lock, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { useAuthProviders } from "@/lib/useAuthProviders";
import { HOME_PRICE, startCheckout } from "@/lib/billing";
import type { RecordRow } from "@/lib/homeRecord";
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

const DONE = new Set(["finaled"]);
const LOOSE = new Set(["expired", "open"]);

export default function HistoryUnlock({ street, zip, rows, reading, as = null, from = "find" }: Props) {
  const { user } = useAuth();
  const member = !!user && !user.is_anonymous;
  const providers = useAuthProviders();
  const [busy, setBusy] = useState(false);
  const [askSignIn, setAskSignIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Cancelled applications aren't work on the house: counted the way the takeaway card counts.
  const real = rows.filter((r) => r.state !== "cancelled");
  const permits = real.length;
  const inspections = rows.reduce((n, r) => n + (r.detail?.inspections?.length ?? 0), 0);
  const docs = rows.reduce((n, r) => n + r.docs.length, 0);
  const loose = real.filter((r) => LOOSE.has(r.state)).length;
  // The headline, in this home's numbers: "17 permits. 36 city documents. One click."
  const big = [
    permits ? `${permits} permit${permits === 1 ? "" : "s"}.` : null,
    inspections ? `${inspections} inspection note${inspections === 1 ? "" : "s"}.` : null,
    docs ? `${docs} city document${docs === 1 ? "" : "s"}.` : null,
  ]
    .filter(Boolean)
    .slice(0, 2)
    .join(" ");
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
        <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{as === "buyer" ? "This home's history" : "Your home's history"}</p>
        {reading ? (
          <p className="mt-3 flex items-center gap-2 text-[15px] text-background/70">
            <Loader2 className="h-4 w-4 animate-spin" /> Reading your home's record from the city…
          </p>
        ) : (
          <h2 id="history-title" className="mt-2 font-display text-[26px] font-semibold leading-[1.15] tracking-[-0.015em] md:text-[26px]">
            {big} <em className="not-italic text-muted-foreground">One click.</em>
          </h2>
        )}

        {/* Where it lives today, said kindly: the city keeps it well, permit by permit. One click here. */}
        {!reading && (
          <div className="mt-5">
            <p className="text-[15px] font-semibold text-background">Have you tried getting it from the city?</p>
            <p className="mt-1 text-[15px] leading-relaxed text-background/70">
              It's all public, and San José keeps careful records. They're filed permit by permit, so seeing everything means opening {permits === 1 ? "the permit" : `${permits} permits`}, reading
              each one's inspection notes{docs ? `, and downloading ${docs} scan${docs === 1 ? "" : "s"} one at a time` : ""}.
            </p>
            <p className="mt-3 flex items-start gap-2 text-[15px] font-semibold text-accent">
              <Download className="mt-0.5 h-4 w-4 shrink-0" /> Here, every permit, inspection note and city document comes down in one click.
            </p>
          </div>
        )}

        {/* A peek at the real record. */}
        {!reading && (
          <div className="mt-5 overflow-hidden rounded-2xl bg-background text-foreground">
            {real.slice(0, 3).map((r, i) => (
              <div key={`${r.permit}-${i}`} className={`flex items-center justify-between gap-3 border-b border-border px-4 py-3 text-[14px] last:border-b-0 ${i >= 2 ? "select-none blur-[3px]" : ""}`} aria-hidden={i >= 2}>
                <span className="min-w-0 truncate">
                  <span className="mr-2 font-semibold tabular-nums">{r.year ?? "—"}</span>
                  {r.what}
                </span>
                {DONE.has(r.state) ? (
                  <span className="inline-flex shrink-0 items-center gap-1 text-[14px] font-semibold text-sage">
                    <Check className="h-3.5 w-3.5" strokeWidth={2.5} /> Signed off
                  </span>
                ) : LOOSE.has(r.state) ? (
                  <span className="shrink-0 text-[14px] font-semibold text-[#b4532a]">No final sign-off</span>
                ) : (
                  <span className="shrink-0 text-[14px] text-muted-foreground">{r.stateLabel}</span>
                )}
              </div>
            ))}
            {(permits > 2 || loose > 0) && (
              <div className="flex items-center gap-2 bg-secondary/80 px-4 py-2.5 text-[14px] text-muted-foreground">
                <Lock className="h-3.5 w-3.5 shrink-0" />
                {[permits > 2 ? `${permits - 2} more` : null, loose ? `${loose} never signed off` : null].filter(Boolean).join(" · ")}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="border-t border-background/10 bg-background/[0.04] p-5 md:px-8">
        {!askSignIn ? (
          <>
            <button
              type="button"
              onClick={unlock}
              disabled={busy || reading}
              className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-accent px-6 text-[16px] font-semibold text-foreground transition-smooth hover:brightness-105 disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Get all of it in one PDF · {HOME_PRICE}
            </button>
            <p className="mt-2 text-center text-[12px] text-background/60">Every permit, inspection note and city document{extra}, in one download. One-time, yours to keep.</p>
          </>
        ) : (
          <div>
            <p className="text-[15px] font-semibold">First, save it to you.</p>
            <p className="mt-0.5 text-[14px] text-background/65">So the history is yours to come back to. Then the payment, one step.</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {providers.google && (
                <button type="button" onClick={google} disabled={busy} className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-background px-5 text-[15px] font-semibold text-foreground transition-smooth hover:bg-background/90">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Continue with Google
                </button>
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
