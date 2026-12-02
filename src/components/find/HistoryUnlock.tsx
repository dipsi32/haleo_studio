// /find, the last step: once the request is on its way, the home's own
// history. Its counts, a peek at real rows, what it takes to get it yourself,
// then the unlock (Homeowner Permit Unlock, one-time, Stripe Checkout).
// Checkout needs a real account, so a guest signs in first and comes back
// here with ?unlock=1, which starts the checkout. Shown nowhere earlier in the
// flow: the request comes first.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Check, Download, FileText, Loader2, Lock, Mail, ScrollText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { useAuthProviders } from "@/lib/useAuthProviders";
import { HOME_PRICE, startCheckout } from "@/lib/billing";
import { historyCounts } from "@/lib/findFlow";
import type { RecordRow } from "@/lib/homeRecord";
import { track } from "@/lib/analytics";

type Props = {
  street: string;
  zip: string;
  rows: RecordRow[];
  /** The record is still loading. */
  reading: boolean;
};

const DONE = new Set(["finaled"]);
const LOOSE = new Set(["expired", "open"]);

export default function HistoryUnlock({ street, zip, rows, reading }: Props) {
  const { user } = useAuth();
  const member = !!user && !user.is_anonymous;
  const providers = useAuthProviders();
  const [busy, setBusy] = useState(false);
  const [askSignIn, setAskSignIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const permits = rows.length;
  const inspections = rows.reduce((n, r) => n + (r.detail?.inspections?.length ?? 0), 0);
  const docs = rows.reduce((n, r) => n + r.docs.length, 0);
  const since = rows.reduce<number | null>((m, r) => (r.year && (!m || r.year < m) ? r.year : m), null);
  const loose = rows.filter((r) => LOOSE.has(r.state)).length;
  const counts = historyCounts({ permits, inspections, docs, since });
  const back = `/house?${new URLSearchParams({ street, zip, for: "owner" }).toString()}`;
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
    track("find_history_offer_viewed", { permits, docs, loose });
  }, [reading, permits, docs, loose]);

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
    track("find_history_unlock_clicked", { member, permits });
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
      className="overflow-hidden rounded-[28px] bg-foreground text-background shadow-lift"
    >
      <div className="p-6 md:p-8">
        <p className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-accent">While they quote · your home's history</p>
        <h2 id="history-title" className="mt-2 font-display text-[27px] font-medium leading-[1.1] tracking-[-0.015em] md:text-[34px]">
          Every permit on your home, <em className="italic text-accent">finally in one place.</em>
        </h2>
        {reading ? (
          <p className="mt-3 flex items-center gap-2 text-[14.5px] text-background/70">
            <Loader2 className="h-4 w-4 animate-spin" /> Reading your home's record from the city…
          </p>
        ) : (
          <p className="mt-3 text-[16px] text-background/80">{counts}.</p>
        )}

        {/* A peek at the real record: the first few rows, the rest behind the unlock. */}
        {!reading && (
          <div className="relative mt-5 overflow-hidden rounded-2xl bg-background text-foreground">
            {rows.slice(0, 4).map((r, i) => (
              <div key={`${r.permit}-${i}`} className={`flex items-center justify-between gap-3 border-b border-border px-4 py-3 text-[14.5px] last:border-b-0 ${i >= 2 ? "select-none blur-[3px]" : ""}`} aria-hidden={i >= 2}>
                <span className="min-w-0 truncate">
                  <span className="mr-2 font-semibold tabular-nums">{r.year ?? "—"}</span>
                  {r.what}
                </span>
                {DONE.has(r.state) ? (
                  <span className="inline-flex shrink-0 items-center gap-1 text-[13px] font-medium text-sage">
                    <Check className="h-3.5 w-3.5" strokeWidth={2.5} /> Signed off
                  </span>
                ) : LOOSE.has(r.state) ? (
                  <span className="shrink-0 text-[13px] font-medium text-[#b4532a]">No final sign-off</span>
                ) : (
                  <span className="shrink-0 text-[13px] text-muted-foreground">{r.stateLabel}</span>
                )}
              </div>
            ))}
            {permits > 4 && (
              <div className="flex items-center gap-2 bg-secondary/80 px-4 py-2.5 text-[13px] text-muted-foreground">
                <Lock className="h-3.5 w-3.5" /> {permits - 2} more permits{docs ? `, ${docs} documents` : ""}
              </div>
            )}
          </div>
        )}

        {!reading && loose > 0 && (
          <p className="mt-4 text-[14.5px] leading-snug text-background/85">
            <span className="font-medium text-background">{loose === 1 ? "One permit here never got" : `${loose} permits here never got`} a final sign-off.</span> Worth knowing before a new permit is pulled on the same house.
          </p>
        )}

        <p className="mt-4 text-[14.5px] leading-relaxed text-background/70">
          Getting this yourself means searching the city's site permit by permit and opening each scanned document one at a time.
        </p>

        <ul className="mt-5 grid gap-2.5 text-[14.5px] sm:grid-cols-2">
          {[
            { Icon: ScrollText, t: "Every permit and inspection note" },
            { Icon: Download, t: docs ? `All ${docs} city documents, to download` : "Every city document, to download" },
            { Icon: FileText, t: "What never got signed off, and how to close it" },
            { Icon: Check, t: "Yours to keep, and to hand a buyer one day" },
          ].map(({ Icon, t }) => (
            <li key={t} className="flex items-start gap-2.5">
              <Icon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <span>{t}</span>
            </li>
          ))}
        </ul>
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
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Unlock my home's history · {HOME_PRICE} <ArrowRight className="h-4 w-4" />
            </button>
            <p className="mt-2 text-center text-[12.5px] text-background/60">One-time. Not a subscription. From the City of San José's records.</p>
          </>
        ) : (
          <div>
            <p className="text-[15px] font-medium">First, save it to you.</p>
            <p className="mt-0.5 text-[13.5px] text-background/65">So the history is yours to come back to. Then the payment, one step.</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {providers.google && (
                <button type="button" onClick={google} disabled={busy} className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-background px-5 text-[15px] font-medium text-foreground transition-smooth hover:bg-background/90">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Continue with Google
                </button>
              )}
              <Link
                to={`/login?mode=signup&next=${encodeURIComponent(here())}`}
                onClick={() => track("find_history_signin", { via: "email" })}
                className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl border border-background/25 px-5 text-[15px] font-medium transition-smooth hover:border-background/60"
              >
                <Mail className="h-4 w-4" /> {providers.google ? "Use email instead" : "Continue with email"}
              </Link>
            </div>
          </div>
        )}
        {error && <p className="mt-3 text-center text-[13.5px] text-accent">{error}</p>}
      </div>
    </motion.section>
  );
}
