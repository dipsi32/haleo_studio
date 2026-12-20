// The server's billing rules (supabase/functions/_shared): Stripe signatures,
// form encoding, and what each Stripe event grants.
import { describe, expect, it } from "vitest";
import { formEncode, signStripePayload, verifyStripeSignature } from "../../supabase/functions/_shared/stripe";
import { CATALOG, cardLabel, centsLabel, grantFor, homeKey, priceLabel, projectCredit, safeReturnPath, subscriptionRow, withParam } from "../../supabase/functions/_shared/billing";

const SECRET = "whsec_test_secret";
const body = JSON.stringify({ id: "evt_1", type: "checkout.session.completed" });

describe("verifyStripeSignature", () => {
  const now = 1_800_000_000_000;
  const t = Math.floor(now / 1000);

  it("accepts Stripe's real signature", async () => {
    const sig = await signStripePayload(body, SECRET, t);
    expect(await verifyStripeSignature(body, `t=${t},v1=${sig}`, SECRET, 300, now)).toBe(true);
  });
  it("accepts when one of several signatures matches (secret rotation)", async () => {
    const sig = await signStripePayload(body, SECRET, t);
    expect(await verifyStripeSignature(body, `t=${t},v1=deadbeef,v1=${sig}`, SECRET, 300, now)).toBe(true);
  });
  it("rejects a tampered body", async () => {
    const sig = await signStripePayload(body, SECRET, t);
    expect(await verifyStripeSignature(body.replace("evt_1", "evt_2"), `t=${t},v1=${sig}`, SECRET, 300, now)).toBe(false);
  });
  it("rejects the wrong secret", async () => {
    const sig = await signStripePayload(body, "whsec_other", t);
    expect(await verifyStripeSignature(body, `t=${t},v1=${sig}`, SECRET, 300, now)).toBe(false);
  });
  it("rejects an old signature (replay)", async () => {
    const old = t - 600;
    const sig = await signStripePayload(body, SECRET, old);
    expect(await verifyStripeSignature(body, `t=${old},v1=${sig}`, SECRET, 300, now)).toBe(false);
  });
  it("rejects a missing or malformed header", async () => {
    expect(await verifyStripeSignature(body, null, SECRET)).toBe(false);
    expect(await verifyStripeSignature(body, "garbage", SECRET)).toBe(false);
    expect(await verifyStripeSignature(body, `t=${t}`, SECRET, 300, now)).toBe(false);
  });
});

describe("formEncode", () => {
  it("writes Stripe's nested form fields", () => {
    expect(formEncode({ mode: "payment", line_items: [{ price: "price_1", quantity: 1 }], metadata: { kind: "home" }, skip: undefined })).toBe(
      "mode=payment&line_items%5B0%5D%5Bprice%5D=price_1&line_items%5B0%5D%5Bquantity%5D=1&metadata%5Bkind%5D=home",
    );
  });
});

describe("homeKey", () => {
  it("names a home the same however it's typed", () => {
    expect(homeKey("5343 Lenora Avenue", "95124")).toBe(homeKey("  5343 LENORA AVE. ", "95124 "));
    expect(homeKey("5343 Lenora Ave", "95124")).toBe("5343 lenora ave|95124");
    expect(homeKey("5343 Lenora Ave", "95124")).not.toBe(homeKey("5345 Lenora Ave", "95124"));
  });
});

describe("safeReturnPath", () => {
  it("only allows paths inside the app", () => {
    expect(safeReturnPath("/house?street=1", "/")).toBe("/house?street=1");
    expect(safeReturnPath("https://evil.example", "/")).toBe("/");
    expect(safeReturnPath("//evil.example", "/")).toBe("/");
    expect(safeReturnPath(42, "/x")).toBe("/x");
  });
  it("adds a param either way", () => {
    expect(withParam("/house?a=1", "paid", "1")).toBe("/house?a=1&paid=1");
    expect(withParam("/account", "paid", "1")).toBe("/account?paid=1");
  });
});

const session = (over: Record<string, unknown>) => ({ type: "checkout.session.completed", data: { object: { id: "cs_1", payment_status: "paid", amount_total: 1900, ...over } } });

describe("grantFor", () => {
  it("unlocks a paid home for the user who bought it", () => {
    const g = grantFor(session({ metadata: { role: "homeowner", user_id: "u1", property_id: "5343 lenora ave|95124", street: "5343 Lenora Ave", zip: "95124" }, customer_details: { email: "a@b.co" } }));
    expect(g).toMatchObject({ do: "unlock_home", userId: "u1", addressKey: "5343 lenora ave|95124", source: "stripe", amount: 1900, email: "a@b.co" });
  });
  it("marks a 100%-off promo code as a coupon unlock", () => {
    const g = grantFor(session({ payment_status: "no_payment_required", amount_total: 0, metadata: { role: "homeowner", user_id: "u1", property_id: "k" } }));
    expect(g).toMatchObject({ do: "unlock_home", source: "coupon", amount: 0 });
  });
  it("grants nothing while a payment hasn't cleared", () => {
    expect(grantFor(session({ payment_status: "unpaid", metadata: { role: "homeowner", user_id: "u1", property_id: "k" } })).do).toBe("nothing");
  });
  it("grants the async success that follows", () => {
    const g = grantFor({ type: "checkout.session.async_payment_succeeded", data: { object: { id: "cs_2", payment_status: "paid", amount_total: 1900, metadata: { role: "homeowner", user_id: "u1", property_id: "k" } } } });
    expect(g.do).toBe("unlock_home");
  });
  it("unlocks a paid lead for the contractor", () => {
    const g = grantFor(session({ amount_total: 19900, payment_intent: "pi_1", metadata: { role: "contractor", user_id: "u9", lead_id: "s1", contractor_id: "c1" } }));
    expect(g).toMatchObject({ do: "unlock_lead", sendId: "s1", contractorId: "c1", amount: 19900, paymentIntent: "pi_1" });
    // Without contractor_id the webhook looks the lead's contractor up itself.
    expect(grantFor(session({ metadata: { role: "contractor", user_id: "u9", lead_id: "s1" } }))).toMatchObject({ do: "unlock_lead", contractorId: null });
  });
  it("hires us for a paid /find request, with the home it's for", () => {
    const g = grantFor(session({ amount_total: 4900, metadata: { role: "homeowner", product: "project", user_id: "u1", batch_id: "b1", property_id: "12 willow st|95125", street: "12 Willow St", zip: "95125" }, customer_details: { email: "a@b.co" } }));
    expect(g).toMatchObject({ do: "hire_concierge", batchId: "b1", userId: "u1", addressKey: "12 willow st|95125", amount: 4900, email: "a@b.co", source: "stripe" });
    // Without the request it grants nothing, and never falls through to a bare home unlock.
    expect(grantFor(session({ metadata: { role: "homeowner", product: "project", user_id: "u1", property_id: "k" } })).do).toBe("nothing");
  });
  it("unlocks a paid permit check for the user who bought it, and never falls through to a home unlock", () => {
    const g = grantFor(session({ metadata: { role: "homeowner", product: "permit", user_id: "u1", permit: "2026-123611-RS", folder_rsn: "999" }, customer_details: { email: "a@b.co" } }));
    expect(g).toMatchObject({ do: "unlock_permit", userId: "u1", permit: "2026-123611-RS", folderRsn: "999", amount: 1900, source: "stripe" });
    expect(grantFor(session({ metadata: { role: "homeowner", product: "permit", user_id: "u1", property_id: "k" } })).do).toBe("nothing");
  });
  it("never unlocks without the ids it needs", () => {
    expect(grantFor(session({ metadata: { role: "homeowner", user_id: "u1" } })).do).toBe("nothing");
    expect(grantFor(session({ metadata: { role: "contractor", user_id: "u9" } })).do).toBe("nothing");
    expect(grantFor(session({ metadata: {} })).do).toBe("nothing");
  });
  it("syncs a realtor subscription from checkout and from subscription events", () => {
    expect(grantFor(session({ mode: "subscription", subscription: "sub_1", customer: "cus_1", metadata: { role: "realtor", user_id: "u1" } }))).toMatchObject({ do: "sync_subscription", subscriptionId: "sub_1", userId: "u1" });
    expect(grantFor({ type: "customer.subscription.deleted", data: { object: { id: "sub_1", customer: "cus_1", metadata: { user_id: "u1" } } } })).toMatchObject({ do: "sync_subscription", subscriptionId: "sub_1" });
  });
  it("refreshes a realtor's plan when a renewal invoice is paid, on old and new API shapes", () => {
    expect(grantFor({ type: "invoice.paid", data: { object: { subscription: "sub_1", customer: "cus_1" } } })).toMatchObject({ do: "sync_subscription", subscriptionId: "sub_1" });
    expect(
      grantFor({ type: "invoice.paid", data: { object: { customer: "cus_1", parent: { subscription_details: { subscription: "sub_2", metadata: { user_id: "u1" } } } } } }),
    ).toMatchObject({ do: "sync_subscription", subscriptionId: "sub_2", userId: "u1" });
    expect(grantFor({ type: "invoice.paid", data: { object: { customer: "cus_1" } } }).do).toBe("nothing");
  });
  it("ignores everything else", () => {
    expect(grantFor({ type: "invoice.created", data: { object: {} } }).do).toBe("nothing");
  });
});

describe("subscriptionRow", () => {
  it("reads the period end from the subscription or, on newer API versions, its item", () => {
    expect(subscriptionRow({ id: "sub_1", customer: "cus_1", status: "active", current_period_end: 1_800_000_000, items: { data: [{ price: { lookup_key: "haleo_realtor_sub_monthly_99" } }] } })).toMatchObject({
      status: "active",
      price_lookup_key: "haleo_realtor_sub_monthly_99",
      current_period_end: new Date(1_800_000_000_000).toISOString(),
    });
    expect(subscriptionRow({ id: "sub_1", status: "past_due", items: { data: [{ current_period_end: 1_800_000_000, price: {} }] } }).current_period_end).toBe(new Date(1_800_000_000_000).toISOString());
  });
});

describe("CATALOG", () => {
  it("uses the lookup keys and prices in docs/billing.md", () => {
    expect(CATALOG.home).toMatchObject({ lookupKey: "haleo_homeowner_home_history_499", role: "homeowner", mode: "payment", cents: 499 });
    expect(CATALOG.realtor).toMatchObject({ lookupKey: "haleo_realtor_sub_monthly_99", role: "realtor", mode: "subscription", cents: 9900 });
    expect(CATALOG.lead).toMatchObject({ lookupKey: "haleo_contractor_remodel_lead_199", role: "contractor", mode: "payment", cents: 19900 });
    expect(CATALOG.project).toMatchObject({ lookupKey: "haleo_homeowner_take_it_from_here_49", role: "homeowner", mode: "payment", cents: 4900 });
    expect(CATALOG.permit).toMatchObject({ lookupKey: "haleo_homeowner_permit_check_19", role: "homeowner", mode: "payment", cents: 1900 });
  });
  it("shows whole-dollar prices without cents", () => {
    expect(priceLabel("home")).toBe("$4.99");
    expect(priceLabel("realtor")).toBe("$99");
    expect(priceLabel("lead")).toBe("$199");
    expect(priceLabel("permit")).toBe("$19");
  });
  it("the database's realtor check matches the realtor key", () => {
    // has_realtor_plan(): price_lookup_key like '%realtor%'
    expect(CATALOG.realtor.lookupKey).toContain("realtor");
  });
});

describe("projectCredit", () => {
  it("takes what they paid for the history off 'we take it from here'", () => {
    expect(projectCredit({ source: "stripe", amount: 499 })).toBe(499);
    // Someone who paid the old $19 keeps their $19 toward the project.
    expect(projectCredit({ source: "stripe", amount: 1900 })).toBe(1900);
    expect(centsLabel(CATALOG.project.cents - projectCredit({ source: "stripe", amount: 499 }))).toBe("$44.01");
  });
  it("never credits a free unlock or more than the project", () => {
    expect(projectCredit({ source: "admin", amount: 0 })).toBe(0);
    expect(projectCredit({ source: "code", amount: 0 })).toBe(0);
    expect(projectCredit({ source: "coupon", amount: 0 })).toBe(0);
    expect(projectCredit({ source: "stripe", amount: 99999 })).toBe(CATALOG.project.cents);
    expect(projectCredit(null)).toBe(0);
  });
});

describe("cardLabel", () => {
  it("names the card by brand and last four only", () => {
    expect(cardLabel({ brand: "visa", last4: "4242" })).toBe("Visa •••• 4242");
    expect(cardLabel({ brand: "something_new", last4: "0005" })).toBe("Card •••• 0005");
  });
});
