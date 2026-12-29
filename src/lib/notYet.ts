// "What held you back?": the one question we ask someone who looked up their home's
// history and didn't buy it. Asked once per device (then quiet for 30 days), never
// to someone who owns it, never over a partial record. Saved to app_feedback through
// leave_feedback, under spot "house_paywall" or "history_checkout_left", so it lands
// on /admin/feedback with every other answer. UI: components/house/NotYetAsk.tsx.

export type NotYetFrom = "house" | "history";
/** dwell: they sat with the offer. exit: their mouse left for the tab bar. checkout: they backed out of Stripe. */
export type NotYetTrigger = "dwell" | "exit" | "checkout";

/** Seconds with the offer on screen before we ask. Long enough to have read it. */
export const DWELL_MS = 35_000;
const QUIET_DAYS = 30;
const ASKED = "haleo:not-yet-asked";
const CHECKOUT = (street: string, zip: string) =>
  `haleo:checkout-started:${street.trim().toLowerCase()}|${zip}`;

export const NOT_YET = {
  offer: {
    title: "Can we ask what held you back?",
    body: "No sales pitch. We're a few people in San José building this, and we'd love to know what would have made it worth it for you.",
  },
  checkout: {
    title: "Changed your mind at the last step?",
    body: "That's completely fine. If you have a second, we'd love to know why.",
  },
  pick: "Tap any that fit",
  more: "What would have made it a yes?",
  own: "Or say it in your own words",
  placeholder:
    "e.g. I wanted to know if the addition was permitted before we make an offer",
  email: "Want a reply? Your email (optional)",
  send: "Send",
  skip: "Not now",
  thanks: "Thank you. A person on our team reads every one of these.",
  thanksBack:
    "Thank you. A person on our team reads every one of these, and the history will be here when you want it.",
} as const;

export const REASONS = {
  look: "I just wanted a quick look",
  price: "Not worth $4.99 to me yet",
  preview: "I wanted to see more first",
  wrong: "Not what I was looking for",
  trust: "Not sure I trust it yet",
  account: "Didn't want to make an account",
  later: "I'll come back to it",
  broke: "Something went wrong paying",
} as const;
export type Reason = keyof typeof REASONS;

/** The choices for this moment: the account one only if they hit sign-in, the payment one only after Stripe. */
export function reasonsFor(t: {
  trigger: NotYetTrigger;
  signInStep: boolean;
}): Reason[] {
  const base: Reason[] = ["look", "price", "preview", "wrong", "trust"];
  if (t.signInStep) base.push("account");
  if (t.trigger === "checkout") base.push("broke");
  base.push("later");
  return base;
}

/** Asked (answered or skipped) in the last 30 days on this device? Then stay quiet. */
export function quiet(lastAsked: number | null, now: number): boolean {
  return lastAsked !== null && now - lastAsked < QUIET_DAYS * 864e5;
}

const store = (): Storage | null => {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
};
const session = (): Storage | null => {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
};

export const askedAt = (): number | null => {
  const v = Number(store()?.getItem(ASKED));
  return Number.isFinite(v) && v > 0 ? v : null;
};
export const markAsked = (now = Date.now()) =>
  store()?.setItem(ASKED, String(now));

/** Called just before we send them to Stripe. */
export const markCheckoutStarted = (
  street: string,
  zip: string,
  now = Date.now(),
) => session()?.setItem(CHECKOUT(street, zip), String(now));

/** Back on the page without the history? If they left for Stripe in the last two hours, they backed out. Clears the mark. */
export function takeCheckoutLeft(
  street: string,
  zip: string,
  now = Date.now(),
): boolean {
  const s = session();
  const v = Number(s?.getItem(CHECKOUT(street, zip)));
  s?.removeItem(CHECKOUT(street, zip));
  return Number.isFinite(v) && v > 0 && now - v < 2 * 36e5;
}
export const clearCheckout = (street: string, zip: string) =>
  session()?.removeItem(CHECKOUT(street, zip));
