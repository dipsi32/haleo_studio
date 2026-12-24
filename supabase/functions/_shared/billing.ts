// What Haleo sells, and what each Stripe event grants. Pure: no database, no
// network. The webhook (stripe-webhook) turns these plans into writes; the
// checkout (billing-checkout) uses the same catalog. Shared with the app
// (src/lib/billing.ts) so both sides name a home the same way.

export type BillingKind = "home" | "realtor" | "lead" | "project" | "permit";
/** The `role` written into Stripe metadata (docs/billing.md, section 2). */
export type BillingRole = "homeowner" | "realtor" | "contractor";

/**
 * Stripe prices are found by lookup key, set once in the dashboard (docs/billing.md).
 * `cents` is for showing the price in the app; Stripe's price is what's charged.
 */
export const CATALOG: Record<BillingKind, { lookupKey: string; role: BillingRole; mode: "payment" | "subscription"; label: string; cents: number; listCents?: number }> = {
  // $4.99: a new lookup key on purpose, so checkout fails loudly until the $4.99 price exists in Stripe,
  // rather than charging the old $19 while the app says $4.99 (docs/billing.md).
  // Per home: each address looked up is its own $4.99. listCents is the regular price the promo is cut from, shown struck through.
  home: { lookupKey: "haleo_homeowner_home_history_499", role: "homeowner", mode: "payment", label: "Your home's history", cents: 499, listCents: 1099 },
  realtor: { lookupKey: "haleo_realtor_sub_monthly_99", role: "realtor", mode: "subscription", label: "Realtor Pro Subscription", cents: 9900 },
  lead: { lookupKey: "haleo_contractor_remodel_lead_199", role: "contractor", mode: "payment", label: "Contractor Remodel Lead", cents: 19900 },
  // /find: we reach the contractors, line up their bids, unlock the home's history (docs/concierge.md).
  project: { lookupKey: "haleo_homeowner_take_it_from_here_49", role: "homeowner", mode: "payment", label: "Haleo: we take it from here", cents: 4900 },
  // /permit-check: where one permit stands, who has it, what to do next (docs/permit-check.md).
  permit: { lookupKey: "haleo_homeowner_permit_check_19", role: "homeowner", mode: "payment", label: "Permit check", cents: 1900 },
};

/** "$199" for the app's buttons. */
export const priceLabel = (kind: BillingKind) => centsLabel(CATALOG[kind].cents);

const BRANDS: Record<string, string> = { visa: "Visa", mastercard: "Mastercard", amex: "Amex", discover: "Discover", jcb: "JCB", diners: "Diners", unionpay: "UnionPay" };
/** "Visa •••• 4242", for the one-tap button. Never more of the card than Stripe's last four. */
export const cardLabel = (c: { brand: string; last4: string }) => `${BRANDS[c.brand.toLowerCase()] ?? "Card"} •••• ${c.last4}`;

/** "$30" from cents. */
export function centsLabel(cents: number): string {
  return `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;
}

/**
 * "We take it from here" includes the home's history. Someone who already paid
 * for that history pays only the difference: what they paid for it comes off
 * (someone who paid the old $19 keeps their $19), never more than the project.
 * Free unlocks (admin, a code, a 100%-off
 * coupon) earn no credit. The checkout applies it (billing-checkout); the app
 * shows it (TakeItFromHere, the history page's PlanWork).
 */
export function projectCredit(unlock: { source?: string | null; amount?: number | null } | null | undefined): number {
  if (!unlock || unlock.source !== "stripe") return 0;
  return Math.max(0, Math.min(unlock.amount ?? 0, CATALOG.project.cents));
}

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
  | { do: "hire_concierge"; batchId: string; userId: string; addressKey: string | null; street: string; zip: string; email: string | null; source: "stripe" | "coupon"; amount: number; sessionId: string }
  | { do: "unlock_permit"; userId: string; permit: string; folderRsn: string | null; email: string | null; source: "stripe" | "coupon"; amount: number; sessionId: string }
  | { do: "unlock_lead"; sendId: string; contractorId: string | null; amount: number; sessionId: string; paymentIntent: string | null; source: "stripe" | "coupon" }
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
    // "We take it from here" (kind project): the request is the brief they built on /find.
    if (meta.role === "homeowner" && meta.product === "project") {
      const userId = str(meta.user_id) ?? str(o.client_reference_id);
      if (!userId || !str(meta.batch_id)) return { do: "nothing", why: "project session without a user or request" };
      const details = (o.customer_details ?? {}) as Obj;
      return { do: "hire_concierge", batchId: String(meta.batch_id), userId, addressKey: str(meta.property_id), street: String(meta.street ?? ""), zip: String(meta.zip ?? ""), email: str(details.email) ?? str(o.customer_email), source, amount, sessionId };
    }
    // A permit check (/permit-check): one permit, by its number.
    if (meta.role === "homeowner" && meta.product === "permit") {
      const userId = str(meta.user_id) ?? str(o.client_reference_id);
      if (!userId || !str(meta.permit)) return { do: "nothing", why: "permit session without a user or permit" };
      const details = (o.customer_details ?? {}) as Obj;
      return { do: "unlock_permit", userId, permit: String(meta.permit), folderRsn: str(meta.folder_rsn), email: str(details.email) ?? str(o.customer_email), source, amount, sessionId };
    }
    if (meta.role === "homeowner") {
      const userId = str(meta.user_id) ?? str(o.client_reference_id);
      if (!userId || !str(meta.property_id)) return { do: "nothing", why: "homeowner session without a user or property" };
      const details = (o.customer_details ?? {}) as Obj;
      return { do: "unlock_home", userId, addressKey: String(meta.property_id), street: String(meta.street ?? ""), zip: String(meta.zip ?? ""), email: str(details.email) ?? str(o.customer_email), source, amount, sessionId };
    }
    if (meta.role === "contractor") {
      if (!str(meta.lead_id)) return { do: "nothing", why: "contractor session without a lead" };
      return { do: "unlock_lead", sendId: String(meta.lead_id), contractorId: str(meta.contractor_id), amount, sessionId, paymentIntent: str(o.payment_intent), source };
    }
    if (meta.role === "realtor" && str(o.subscription)) {
      return { do: "sync_subscription", subscriptionId: String(o.subscription), userId: str(meta.user_id) ?? str(o.client_reference_id), customerId: str(o.customer) };
    }
    return { do: "nothing", why: `checkout for role "${String(meta.role)}"` };
  }
  // A renewal paid: refresh the subscription (its period end moves on). The
  // subscription id is on the invoice, or under parent on newer API versions.
  if (event.type === "invoice.paid") {
    const parent = (o.parent ?? {}) as Obj;
    const details = (parent.subscription_details ?? {}) as Obj;
    const sub = str(o.subscription) ?? str(details.subscription);
    if (!sub) return { do: "nothing", why: "invoice without a subscription" };
    const meta = (details.metadata ?? {}) as Obj;
    return { do: "sync_subscription", subscriptionId: sub, userId: str(meta.user_id), customerId: str(o.customer) };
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
