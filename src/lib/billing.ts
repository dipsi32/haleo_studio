// The app's side of billing. Every payment goes through Stripe Checkout,
// started by the billing-checkout edge function; access is granted on the
// server (stripe-webhook) and read back here. Nothing in the browser can mark
// anything paid. See docs/billing.md.
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/analytics";
import { CATALOG, cardLabel, centsLabel, homeKey, priceLabel, projectCredit } from "../../supabase/functions/_shared/billing";

export { cardLabel, centsLabel, homeKey };
export const PROJECT_CENTS = CATALOG.project.cents;
export const HOME_CENTS = CATALOG.home.cents;
/** Prices to show (Stripe's prices, found by lookup key, are what's charged). */
export const HOME_PRICE = priceLabel("home");
/** The regular price the $4.99 launch promo is cut from, shown struck through. Per home, like the promo. */
export const HOME_LIST_PRICE = centsLabel(CATALOG.home.listCents ?? CATALOG.home.cents);
/** How the promo is named, everywhere it shows. */
export const HOME_PROMO = "limited-time promo";
export const REALTOR_PRICE = `${priceLabel("realtor")}/month`;
export const LEAD_PRICE = priceLabel("lead");
export const LEAD_CENTS = CATALOG.lead.cents;
export const PROJECT_PRICE = priceLabel("project");
export const PERMIT_PRICE = priceLabel("permit");

export type CheckoutRequest =
  | { kind: "home"; street: string; zip: string; returnPath?: string; code?: string }
  | { kind: "realtor"; returnPath?: string; code?: string; teamId?: string }
  | { kind: "lead"; sendId: string; code?: string }
  | { kind: "permit"; permit: string; folderRsn?: string; returnPath?: string; code?: undefined }
  | { kind: "project"; batchId: string; street?: string; zip?: string; returnPath?: string; code?: undefined; oneTap?: boolean };

export type CheckoutResult = { granted: true; why: string } | { redirecting: true } | { error: string };

/** Start a purchase. Sends the browser to Stripe, or returns granted when it's already theirs (admin, code, bought before). */
export async function startCheckout(req: CheckoutRequest): Promise<CheckoutResult> {
  track("checkout_started", { kind: req.kind, with_code: !!req.code });
  const { data, error } = await supabase.functions.invoke("billing-checkout", { body: req });
  if (error || !data) {
    // The function's own message (e.g. "That code isn't valid") rides on the response.
    let message = "We couldn't start the payment. Try again in a moment.";
    try {
      const body = await (error as { context?: Response })?.context?.json?.();
      // Only a message meant for people: never a setup detail like a Stripe lookup key.
      if (body?.error && !/stripe|lookup key|docs\//i.test(body.error)) message = body.error;
    } catch {
      /* keep the default */
    }
    track("checkout_failed", { kind: req.kind });
    return { error: message };
  }
  if (data.url) {
    window.location.assign(data.url as string);
    return { redirecting: true };
  }
  if (data.granted) {
    track("checkout_granted", { kind: req.kind, why: data.why });
    return { granted: true, why: String(data.why) };
  }
  return { error: data.error ?? "We couldn't start the payment." };
}

/** Does the signed-in user have this home's Full Home Report? (Admins and realtor plans always do.) */
export async function hasHomeAccess(street: string, zip: string): Promise<boolean> {
  const { data } = await supabase.rpc("has_home_access", { p_address_key: homeKey(street, zip) });
  return data === true;
}

/** What this account already paid for this home's history, in cents: it comes off "we take it from here" (projectCredit). */
export async function homeCredit(street: string, zip: string): Promise<number> {
  if (!/^\d/.test(street.trim()) || !/^\d{5}$/.test(zip.trim())) return 0;
  const { data: auth } = await supabase.auth.getUser();
  const uid = auth.user && !auth.user.is_anonymous ? auth.user.id : null;
  if (!uid) return 0;
  // Their own row only, the same filter the checkout uses (billing-checkout). Row-level
  // security alone isn't enough: admins can read everyone's unlocks, so an admin starting
  // a project saw someone else's purchase of the home as their own credit.
  // home_unlocks isn't in the generated types.
  type Q = { eq: (k: string, v: string) => Q; maybeSingle: () => Promise<{ data: { source: string; amount: number } | null }> };
  const db = supabase as unknown as { from: (t: string) => { select: (c: string) => Q } };
  const { data } = await db.from("home_unlocks").select("source, amount").eq("user_id", uid).eq("address_key", homeKey(street, zip)).maybeSingle();
  return projectCredit(data);
}

export type SavedCard = { brand: string; last4: string };

/** The card Stripe keeps for them from an earlier payment: the next one is a tap, not a second checkout. */
export async function savedCard(): Promise<SavedCard | null> {
  const { data, error } = await supabase.functions.invoke("billing-checkout", { body: { kind: "card" } });
  if (error) return null;
  const c = (data as { card?: SavedCard | null } | null)?.card;
  return c?.last4 ? c : null;
}


/** Open Stripe's billing portal (realtors: card, invoices, cancel). */
export async function openBillingPortal(returnPath = "/account"): Promise<string | null> {
  const { data, error } = await supabase.functions.invoke("billing-portal", { body: { returnPath } });
  if (error || !data?.url) return "We couldn't open billing just now.";
  window.location.assign(data.url as string);
  return null;
}
