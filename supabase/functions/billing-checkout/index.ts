// Starts a payment, or grants access without one when it's owed.
// POST { kind: "home", street, zip, returnPath?, code? }
//      { kind: "realtor", returnPath?, code?, teamId? }
//      { kind: "lead", sendId, code? }
//      { kind: "permit", permit, folderRsn?, returnPath? }  (a permit check, /permit-check)
//      { kind: "project", batchId, street?, zip?, returnPath?, oneTap? }  (we take it from here, /find)
//      { kind: "card" }  → { card: { brand, last4 } | null }: the card Stripe keeps for them
// → { url }      Stripe Checkout to send the browser to, or
// → { granted }  already theirs: admin, an access code, bought before, or
//                paid just now with one tap on their saved card (oneTap).
// Signed-in users only. Nothing is marked paid here: Stripe's webhook
// (stripe-webhook) does that once the payment clears. Prices come from Stripe
// by lookup key (_shared/billing.ts CATALOG), so no price IDs live in config.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { stripe, StripeError } from "../_shared/stripe.ts";
import { CATALOG, homeKey, projectCredit, safeReturnPath, withParam, type BillingKind } from "../_shared/billing.ts";
import { hireConcierge } from "../_shared/conciergeHire.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

/** Where Checkout returns to: the site they came from, if it's ours; else the configured app URL. */
function appBase(req: Request): string {
  const configured = (Deno.env.get("PUBLIC_APP_URL") ?? "https://haleo.studio").replace(/\/$/, "");
  const origin = req.headers.get("origin") ?? "";
  const ours = /^https:\/\/([a-z0-9-]+\.)*haleo\.studio$/.test(origin) || /^https:\/\/([a-z0-9-]+\.)?haleo(-dev|-demo)?\.pages\.dev$/.test(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  return ours ? origin : configured;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return reply({ error: "POST only" }, 405);

  const auth = req.headers.get("Authorization");
  if (!auth) return reply({ error: "Sign in first." }, 401);
  const url = Deno.env.get("SUPABASE_URL")!;
  const asUser = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const {
    data: { user },
  } = await asUser.auth.getUser();
  if (!user) return reply({ error: "Sign in first." }, 401);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return reply({ error: "Send JSON." }, 400);
  }
  // One Stripe customer per account: the portal shows their whole history, and a card
  // saved with the first payment makes the next one a tap, not a second checkout.
  const customerFor = async (s: ReturnType<typeof stripe>): Promise<string> => {
    const { data: cust } = await admin.from("billing_customers").select("stripe_customer_id").eq("user_id", user.id).maybeSingle();
    if (cust?.stripe_customer_id) return cust.stripe_customer_id;
    const created = await s.call<{ id: string }>("POST", "customers", { email: user.email ?? undefined, metadata: { user_id: user.id } }, `customer-${user.id}`);
    await admin.from("billing_customers").upsert({ user_id: user.id, stripe_customer_id: created.id });
    return created.id;
  };
  // The card Stripe keeps for them, if any (saved with an earlier payment).
  const savedCard = async (s: ReturnType<typeof stripe>) => {
    const { data: cust } = await admin.from("billing_customers").select("stripe_customer_id").eq("user_id", user.id).maybeSingle();
    if (!cust?.stripe_customer_id) return null;
    const list = await s.call<{ data: { id: string; card?: { brand?: string; last4?: string } }[] }>("GET", `customers/${cust.stripe_customer_id}/payment_methods`, { type: "card", limit: 1 });
    const pm = list.data[0];
    return pm?.card?.last4 ? { customer: cust.stripe_customer_id, id: pm.id, brand: pm.card.brand ?? "card", last4: pm.card.last4 } : null;
  };

  if (body.kind === "card") {
    if (user.is_anonymous) return reply({ card: null });
    try {
      const c = await savedCard(stripe(Deno.env.get("STRIPE_SECRET_KEY")!));
      return reply({ card: c ? { brand: c.brand, last4: c.last4 } : null });
    } catch {
      return reply({ card: null });
    }
  }

  const kind = body.kind as BillingKind;
  if (!(kind in CATALOG)) return reply({ error: "kind must be home, realtor, lead, project or permit." }, 400);
  // Homes and plans belong to a real account, so they open on any device.
  // A /find request belongs to the guest session that built it; Stripe takes their email.
  if ((kind === "home" || kind === "realtor" || kind === "permit") && user.is_anonymous) return reply({ error: "Sign in with Google or email first, so it's saved to you." }, 401);

  const { data: isAdmin } = await asUser.rpc("has_role", { _user_id: user.id, _role: "admin" });
  const code = typeof body.code === "string" && body.code.trim() ? body.code.trim() : null;
  const base = appBase(req);

  try {
    // ── A home's Full Home Report ──────────────────────────────────────────
    if (kind === "home") {
      const street = String(body.street ?? "").trim();
      const zip = String(body.zip ?? "").trim();
      if (!/^\d/.test(street) || !/^\d{5}$/.test(zip)) return reply({ error: "Send the street (with its number) and a 5-digit ZIP." }, 400);
      const key = homeKey(street, zip);

      const { data: has } = await asUser.rpc("has_home_access", { p_address_key: key });
      if (has) return reply({ granted: true, why: isAdmin ? "admin" : "owned" });

      if (isAdmin || code) {
        const ok = isAdmin || (await admin.rpc("redeem_access_code", { p_code: code, p_kind: "home" })).data === true;
        if (!ok) return reply({ error: "That code isn't valid or has been used up." }, 400);
        await admin.from("home_unlocks").upsert(
          { user_id: user.id, address_key: key, street, zip, email: user.email ?? null, source: isAdmin ? "admin" : "code", amount: 0, access_code: isAdmin ? null : code },
          { onConflict: "user_id,address_key" },
        );
        return reply({ granted: true, why: isAdmin ? "admin" : "code" });
      }

      const s = stripe(Deno.env.get("STRIPE_SECRET_KEY")!);
      const [price, customer] = await Promise.all([s.priceFor(CATALOG.home.lookupKey), customerFor(s)]);
      const back = safeReturnPath(body.returnPath, `/house?street=${encodeURIComponent(street)}&zip=${zip}`);
      const session = await s.call<{ url: string }>("POST", "checkout/sessions", {
        mode: "payment",
        line_items: [{ price: price.id, quantity: 1 }],
        client_reference_id: user.id,
        customer,
        allow_promotion_codes: true,
        // docs/billing.md section 2: role, user_id, property_id (the home's key). Street and ZIP for the record.
        metadata: { role: "homeowner", user_id: user.id, property_id: key, street, zip },
        // Stripe keeps the card (and says so on its page), so "we take it from here" later is one tap, not a second checkout.
        payment_intent_data: { setup_future_usage: "off_session", metadata: { role: "homeowner", user_id: user.id, property_id: key } },
        success_url: `${base}${withParam(back, "paid", "1")}`,
        cancel_url: `${base}${back}`,
      });
      return reply({ url: session.url });
    }

    // ── Haleo for Realtors (monthly) ───────────────────────────────────────
    if (kind === "realtor") {
      const { data: has } = await asUser.rpc("has_realtor_plan");
      if (has || isAdmin) return reply({ granted: true, why: isAdmin ? "admin" : "owned" });

      const s = stripe(Deno.env.get("STRIPE_SECRET_KEY")!);
      const cust = { stripe_customer_id: await customerFor(s) };
      const price = await s.priceFor(CATALOG.realtor.lookupKey);
      const team = typeof body.teamId === "string" && /^[\w-]{1,64}$/.test(body.teamId) ? body.teamId : null;
      const back = safeReturnPath(body.returnPath, "/account");
      const session = await s.call<{ url: string }>("POST", "checkout/sessions", {
        mode: "subscription",
        customer: cust.stripe_customer_id,
        line_items: [{ price: price.id, quantity: 1 }],
        client_reference_id: user.id,
        allow_promotion_codes: true,
        metadata: { role: "realtor", user_id: user.id, ...(team ? { org_or_team_id: team } : {}) },
        subscription_data: { metadata: { role: "realtor", user_id: user.id, ...(team ? { org_or_team_id: team } : {}) } },
        success_url: `${base}${withParam(back, "subscribed", "1")}`,
        cancel_url: `${base}${back}`,
      });
      return reply({ url: session.url });
    }

    // ── A permit check (/permit-check, docs/permit-check.md) ───────────────
    if (kind === "permit") {
      const permit = String(body.permit ?? "").trim().toUpperCase();
      if (!/^\d{4}-\d{3,7}-[A-Z]{2}$/.test(permit)) return reply({ error: "Send the permit number, like 2026-123456-RS." }, 400);
      const folderRsn = /^\d{1,12}$/.test(String(body.folderRsn ?? "")) ? String(body.folderRsn) : null;
      const back = safeReturnPath(body.returnPath, `/permit-check?permit=${encodeURIComponent(permit)}`);

      const { data: has } = await admin.from("permit_checks").select("id").eq("user_id", user.id).eq("permit_number", permit).maybeSingle();
      if (has) return reply({ granted: true, why: "owned" });
      if (isAdmin) {
        await admin.from("permit_checks").upsert({ user_id: user.id, permit_number: permit, folder_rsn: folderRsn, email: user.email ?? null, source: "admin", amount: 0 }, { onConflict: "user_id,permit_number" });
        return reply({ granted: true, why: "admin" });
      }

      const s = stripe(Deno.env.get("STRIPE_SECRET_KEY")!);
      const [price, customer] = await Promise.all([s.priceFor(CATALOG.permit.lookupKey), customerFor(s)]);
      const meta = { role: "homeowner", product: "permit", user_id: user.id, permit, ...(folderRsn ? { folder_rsn: folderRsn } : {}) };
      const session = await s.call<{ url: string }>("POST", "checkout/sessions", {
        mode: "payment",
        line_items: [{ price: price.id, quantity: 1 }],
        client_reference_id: user.id,
        customer,
        allow_promotion_codes: true,
        metadata: meta,
        payment_intent_data: { setup_future_usage: "off_session", metadata: meta },
        success_url: `${base}${withParam(back, "paid", "1")}`,
        cancel_url: `${base}${back}`,
      });
      return reply({ url: session.url });
    }

    // ── We take it from here (/find, docs/concierge.md) ────────────────────
    if (kind === "project") {
      const batchId = String(body.batchId ?? "");
      if (!/^[0-9a-f-]{36}$/i.test(batchId)) return reply({ error: "Send the request's id." }, 400);
      const { data: batch } = await admin.from("outreach_batches").select("id, homeowner_user_id, homeowner_email").eq("id", batchId).maybeSingle();
      if (!batch) return reply({ error: "That request doesn't exist." }, 404);
      if (batch.homeowner_user_id !== user.id && !isAdmin) return reply({ error: "This request belongs to someone else." }, 403);
      const street = String(body.street ?? "").trim().slice(0, 120);
      const zip = /^\d{5}$/.test(String(body.zip ?? "").trim()) ? String(body.zip).trim() : "";
      // The history needs a real house number; the request doesn't.
      const key = /^\d/.test(street) && zip ? homeKey(street, zip) : null;

      const { data: open } = await admin.from("concierge_requests").select("paid_at").eq("batch_id", batchId).maybeSingle();
      if (open?.paid_at) return reply({ granted: true, why: "owned" });
      // Opened at checkout, so the queue can count who got this far.
      if (!open) await admin.from("concierge_requests").insert({ batch_id: batchId, street: street || null, zip: zip || null });

      if (isAdmin) {
        await hireConcierge(admin, { batchId, userId: user.id, addressKey: key, street, zip, email: user.email ?? null, source: "admin", amount: 0, sessionId: null });
        return reply({ granted: true, why: "admin" });
      }

      const s = stripe(Deno.env.get("STRIPE_SECRET_KEY")!);
      const price = await s.priceFor(CATALOG.project.lookupKey);
      const back = safeReturnPath(body.returnPath, "/");
      // Already paid for this home's history? It's part of this, so it comes off (projectCredit).
      const { data: unlock } = key
        ? await admin.from("home_unlocks").select("source, amount").eq("user_id", user.id).eq("address_key", key).maybeSingle()
        : { data: null };
      const credit = projectCredit(unlock);
      const amount = (price.unit_amount ?? CATALOG.project.cents) - credit;

      // One tap: they already gave Stripe a card (with the history). Charge it here, no second checkout.
      // Anything unusual (their bank wants a check, a decline) falls through to Checkout below.
      if (body.oneTap === true && !user.is_anonymous && amount > 0) {
        const card = await savedCard(s).catch(() => null);
        if (card) {
          let paid: { id: string } | null = null;
          try {
            const pi = await s.call<{ id: string; status: string }>(
              "POST",
              "payment_intents",
              {
                amount,
                currency: "usd",
                customer: card.customer,
                payment_method: card.id,
                off_session: true,
                confirm: true,
                description: credit ? "Haleo: we take it from here (your home's history already paid)" : "Haleo: we take it from here",
                metadata: { role: "homeowner", product: "project", user_id: user.id, batch_id: batchId, one_tap: "1", ...(credit ? { credit: String(credit) } : {}) },
              },
              `onetap-${batchId}-${amount}`,
            );
            if (pi.status === "succeeded") paid = pi;
            // Needs their bank's check, which only Checkout can show: let it go and use Checkout.
            else await s.call("POST", `payment_intents/${pi.id}/cancel`).catch(() => undefined);
          } catch (e) {
            console.warn("one-tap charge fell back to Checkout", e instanceof StripeError ? e.code ?? e.message : e);
          }
          // Charged: never a second checkout from here, whatever happens next. Opening the request is retried once,
          // then it's ours to finish (the charge is in Stripe with the request's id), not theirs to pay again.
          if (paid) {
            const hire = { batchId, userId: user.id, addressKey: key, street, zip, email: user.email ?? batch.homeowner_email ?? null, source: "stripe" as const, amount, sessionId: paid.id };
            await hireConcierge(admin, hire).catch(() => hireConcierge(admin, hire)).catch((e) => console.error("one-tap paid, request not opened", batchId, paid?.id, e));
            return reply({ granted: true, why: "one_tap" });
          }
        }
      }
      const coupon = credit
        ? await s.call<{ id: string }>(
            "POST",
            "coupons",
            { amount_off: credit, currency: "usd", duration: "once", max_redemptions: 1, name: "Your home's history, already paid", metadata: { user_id: user.id, batch_id: batchId } },
            `home-credit-${batchId}-${credit}`,
          )
        : null;
      const meta = { role: "homeowner", product: "project", user_id: user.id, batch_id: batchId, ...(key ? { property_id: key } : {}), street, zip, ...(credit ? { credit: String(credit) } : {}) };
      const session = await s.call<{ url: string }>("POST", "checkout/sessions", {
        mode: "payment",
        line_items: [{ price: price.id, quantity: 1 }],
        client_reference_id: user.id,
        customer_email: user.email ?? batch.homeowner_email ?? undefined,
        // Stripe takes either a discount or promotion codes, not both.
        ...(coupon ? { discounts: [{ coupon: coupon.id }] } : { allow_promotion_codes: true }),
        metadata: meta,
        payment_intent_data: { metadata: { role: "homeowner", product: "project", user_id: user.id, batch_id: batchId } },
        success_url: `${base}${withParam(withParam(back, "step", "sent"), "paid", "1")}`,
        cancel_url: `${base}${withParam(back, "step", "preview")}`,
      });
      return reply({ url: session.url });
    }

    // ── A remodel lead (contractors) ───────────────────────────────────────
    const sendId = String(body.sendId ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(sendId)) return reply({ error: "Send the lead's id." }, 400);
    const { data: send } = await admin.from("outreach_sends").select("id, contractor_id, unlocked_at").eq("id", sendId).maybeSingle();
    if (!send) return reply({ error: "That lead doesn't exist." }, 404);
    // Only the contractor it was sent to (or an admin) can pay for it.
    const { data: account } = await admin.from("contractor_accounts").select("contractor_id").eq("user_id", user.id).eq("contractor_id", send.contractor_id).maybeSingle();
    if (!account && !isAdmin) return reply({ error: "This lead was sent to someone else." }, 403);
    if (send.unlocked_at) return reply({ granted: true, why: "owned" });

    if (isAdmin || code) {
      const ok = isAdmin || (await admin.rpc("redeem_access_code", { p_code: code, p_kind: "lead" })).data === true;
      if (!ok) return reply({ error: "That code isn't valid or has been used up." }, 400);
      const now = new Date().toISOString();
      await admin.from("contractor_payments").insert({ contractor_id: send.contractor_id, outreach_send_id: sendId, amount: 0, currency: "usd", status: "paid", stripe_status: isAdmin ? "admin" : `code:${code}`, paid_at: now });
      await admin.from("outreach_sends").update({ unlocked_at: now }).eq("id", sendId).is("unlocked_at", null);
      return reply({ granted: true, why: isAdmin ? "admin" : "code" });
    }

    const s = stripe(Deno.env.get("STRIPE_SECRET_KEY")!);
    const price = await s.priceFor(CATALOG.lead.lookupKey);
    const session = await s.call<{ url: string }>("POST", "checkout/sessions", {
      mode: "payment",
      line_items: [{ price: price.id, quantity: 1 }],
      client_reference_id: user.id,
      customer_email: user.email ?? undefined,
      allow_promotion_codes: true,
      // docs/billing.md section 2: role, user_id, lead_id. The contractor for the payment record.
      metadata: { role: "contractor", user_id: user.id, lead_id: sendId, contractor_id: send.contractor_id },
      payment_intent_data: { metadata: { role: "contractor", user_id: user.id, lead_id: sendId } },
      success_url: `${base}/pro/inbox?open=${sendId}&paid=1`,
      cancel_url: `${base}/pro/inbox?open=${sendId}`,
    });
    return reply({ url: session.url });
  } catch (e) {
    const status = e instanceof StripeError && e.status < 500 ? 400 : 500;
    console.error("billing-checkout", kind, e);
    // A person's own mistake (a bad code) is theirs to see. Anything on our side
    // (a missing Stripe price, Stripe down) stays in the log, never on their screen.
    const mine = status === 400 && e instanceof Error;
    return reply({ error: mine ? e.message : "Payments are taking a breather on our side. Your card wasn't charged. Try again in a few minutes.", code: mine ? undefined : "unavailable" }, status);
  }
});
