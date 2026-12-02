// What Haleo sells, and what each Stripe event grants. Pure: no database, no
// network. The webhook (stripe-webhook) turns these plans into writes; the
// checkout (billing-checkout) uses the same catalog. Shared with the app
// (src/lib/billing.ts) so both sides name a home the same way.

export type BillingKind = "home" | "realtor" | "lead";

/** Stripe prices are found by lookup key, set once in the dashboard (docs/billing.md). */
export const CATALOG: Record<BillingKind, { lookupKey: string; mode: "payment" | "subscription"; label: string }> = {
  home: { lookupKey: "home_report_v1", mode: "payment", label: "Full Home Report" },
  realtor: { lookupKey: "realtor_monthly_v1", mode: "subscription", label: "Haleo for Realtors" },
  lead: { lookupKey: "contractor_lead_v1", mode: "payment", label: "Remodel lead" },
};

const SUFFIX: Record<string, string> = { avenue: "ave", av: "ave", street: "st", drive: "dr", road: "rd", court: "ct", lane: "ln", boulevard: "blvd", place: "pl", circle: "cir", terrace: "ter", parkway: "pkwy" };

/** One key per home however it's typed: "5343 Lenora Avenue", "5343 LENORA AVE." → "5343 lenora ave|95124". */
export function homeKey(street: string, zip: string): string {
  const s = street
    .toLowerCase()
    .replace(/[.,#]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => SUFFIX[w] ?? w)
    .join(" ");
  return `${s}|${zip.trim().slice(0, 5)}`;
}

/** A path inside the app to come back to after Checkout ("/house?…"). Anything else falls back. */
export function safeReturnPath(path: unknown, fallback: string): string {
  return typeof path === "string" && /^\/(?!\/)[^\s]*$/.test(path) && path.length < 600 ? path : fallback;
}

/** Add a query param to an in-app path. */
export function withParam(path: string, key: string, value: string): string {
  return `${path}${path.includes("?") ? "&" : "?"}${encodeURIComponent(key)}=${encodeURIComponent(value)}`;
}

// ── What a Stripe event grants ─────────────────────────────────────────────

export type Grant =
  | { do: "unlock_home"; userId: string; addressKey: string; street: string; zip: string; email: string | null; source: "stripe" | "coupon"; amount: number; sessionId: string }
  | { do: "unlock_lead"; sendId: string; contractorId: string; amount: number; sessionId: string; paymentIntent: string | null; source: "stripe" | "coupon" }
  | { do: "sync_subscription"; subscriptionId: string; userId: string | null; customerId: string | null }
  | { do: "nothing"; why: string };

type Obj = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" && v ? v : null);
const num = (v: unknown) => (typeof v === "number" ? v : 0);

/** The grant for one verified Stripe event. Unknown or unpaid events grant nothing. */
export function grantFor(event: { type: string; data: { object: Obj } }): Grant {
  const o = event.data.object;
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const paid = o.payment_status === "paid" || o.payment_status === "no_payment_required";
    if (!paid) return { do: "nothing", why: `payment ${String(o.payment_status)}; waiting for it to clear` };
    const meta = (o.metadata ?? {}) as Obj;
    const amount = num(o.amount_total);
    const source = amount === 0 ? "coupon" : "stripe";
    const sessionId = String(o.id);
    if (meta.kind === "home") {
      const userId = str(meta.user_id) ?? str(o.client_reference_id);
      if (!userId || !str(meta.address_key)) return { do: "nothing", why: "home session without a user or address" };
      const details = (o.customer_details ?? {}) as Obj;
      return { do: "unlock_home", userId, addressKey: String(meta.address_key), street: String(meta.street ?? ""), zip: String(meta.zip ?? ""), email: str(details.email) ?? str(o.customer_email), source, amount, sessionId };
    }
    if (meta.kind === "lead") {
      if (!str(meta.send_id) || !str(meta.contractor_id)) return { do: "nothing", why: "lead session without a send or contractor" };
      return { do: "unlock_lead", sendId: String(meta.send_id), contractorId: String(meta.contractor_id), amount, sessionId, paymentIntent: str(o.payment_intent), source };
    }
    if (meta.kind === "realtor" && str(o.subscription)) {
      return { do: "sync_subscription", subscriptionId: String(o.subscription), userId: str(meta.user_id) ?? str(o.client_reference_id), customerId: str(o.customer) };
    }
    return { do: "nothing", why: `checkout for "${String(meta.kind)}"` };
  }
  if (event.type.startsWith("customer.subscription.")) {
    const meta = (o.metadata ?? {}) as Obj;
    return { do: "sync_subscription", subscriptionId: String(o.id), userId: str(meta.user_id), customerId: str(o.customer) };
  }
  return { do: "nothing", why: `not handled: ${event.type}` };
}

/** A subscription's fields for the database, across Stripe API versions (period end moved onto items in 2025). */
export function subscriptionRow(sub: Obj) {
  const items = ((sub.items as Obj | undefined)?.data as Obj[] | undefined) ?? [];
  const item = items[0] ?? {};
  const price = (item.price ?? {}) as Obj;
  const end = num(sub.current_period_end) || num(item.current_period_end);
  return {
    stripe_subscription_id: String(sub.id),
    stripe_customer_id: str(sub.customer),
    status: String(sub.status ?? "incomplete"),
    price_lookup_key: str(price.lookup_key),
    cancel_at_period_end: sub.cancel_at_period_end === true,
    current_period_end: end ? new Date(end * 1000).toISOString() : null,
  };
}

/** Statuses that keep a realtor's access on. */
export const ACTIVE_SUBSCRIPTION = ["active", "trialing"];
