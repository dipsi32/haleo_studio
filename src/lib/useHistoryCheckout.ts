// Paying for a home's history: sign in first (so it's theirs to come back to), then
// Stripe ($4.99, lookup key haleo_homeowner_home_history_499), then /house/history?paid=1.
// Shared by the /house paywall (BlackBoxPeek) and the /find one (HistoryUnlock).
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { useAuthProviders } from "@/lib/useAuthProviders";
import { startCheckout } from "@/lib/billing";
import { track } from "@/lib/analytics";
import { markCheckoutStarted } from "@/lib/notYet";
import type { HouseAs } from "@/lib/homeIntent";

export function useHistoryCheckout({ street, zip, as = null, from, permits = 0 }: { street: string; zip: string; as?: HouseAs | null; from: string; permits?: number }) {
  const { user } = useAuth();
  const member = !!user && !user.is_anonymous;
  const providers = useAuthProviders();
  const [busy, setBusy] = useState(false);
  const [askSignIn, setAskSignIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Where the history lives once it's theirs. The server adds ?paid=1 to Stripe's success
  // link only (that waits for the payment to land); backing out of Stripe returns here
  // without it, so nobody is told "Payment received" when they didn't pay.
  const back = `/house/history?${new URLSearchParams({ street, zip, ...(as ? { as } : {}) }).toString()}`;
  // Come back here after signing in, and pick up where they left off.
  const here = () => {
    const u = new URL(window.location.href);
    u.searchParams.set("unlock", "1");
    return u.pathname + u.search;
  };

  const checkout = async () => {
    setBusy(true);
    setError(null);
    markCheckoutStarted(street, zip);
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

  return { member, providers, busy, askSignIn, error, checkout, unlock, google, here };
}
