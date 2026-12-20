// Stripe → Haleo. The only place a payment turns into access.
// Verifies Stripe's signature on the raw body, records each event once
// (repeats are acknowledged and skipped), then applies the grant from
// _shared/billing.ts grantFor(): unlock a home, unlock a permit check, unlock a contractor's lead,
// hire us from /find (docs/concierge.md), or sync a realtor's subscription. No JWT (Stripe calls it): the signature is
// the authentication. Answers 2xx once handled, so Stripe stops retrying; 5xx
// on a failure, so Stripe retries later.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { stripe, verifyStripeSignature } from "../_shared/stripe.ts";
import { grantFor, subscriptionRow } from "../_shared/billing.ts";
import { hireConcierge } from "../_shared/conciergeHire.ts";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const secret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  if (!secret) return json({ error: "STRIPE_WEBHOOK_SECRET is not set" }, 500);

  const raw = await req.text();
  if (!(await verifyStripeSignature(raw, req.headers.get("stripe-signature"), secret))) {
    return json({ error: "Bad signature" }, 400);
  }
  const event = JSON.parse(raw) as { id: string; type: string; data: { object: Record<string, unknown> } };
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  // Once per event: Stripe retries and can deliver twice.
  const { error: seen } = await db.from("stripe_events").insert({ id: event.id, type: event.type });
  if (seen) {
    if (seen.code === "23505") return json({ ok: true, duplicate: true });
    return json({ error: seen.message }, 500);
  }

  const grant = grantFor(event);
  try {
    if (grant.do === "unlock_home") {
      const { error } = await db.from("home_unlocks").upsert(
        { user_id: grant.userId, address_key: grant.addressKey, street: grant.street, zip: grant.zip, email: grant.email, source: grant.source, amount: grant.amount, stripe_session_id: grant.sessionId },
        { onConflict: "user_id,address_key" },
      );
      if (error) throw error;
    } else if (grant.do === "unlock_permit") {
      const { error } = await db.from("permit_checks").upsert(
        { user_id: grant.userId, permit_number: grant.permit, folder_rsn: grant.folderRsn, email: grant.email, source: grant.source, amount: grant.amount, stripe_session_id: grant.sessionId },
        { onConflict: "user_id,permit_number" },
      );
      if (error) throw error;
    } else if (grant.do === "hire_concierge") {
      await hireConcierge(db, grant);
    } else if (grant.do === "unlock_lead") {
      const now = new Date().toISOString();
      // The lead's contractor, from the session or from the lead itself.
      let contractorId = grant.contractorId;
      if (!contractorId) {
        const { data } = await db.from("outreach_sends").select("contractor_id").eq("id", grant.sendId).maybeSingle();
        contractorId = data?.contractor_id ?? null;
      }
      if (!contractorId) throw new Error(`lead ${grant.sendId} not found`);
      const { error: payErr } = await db.from("contractor_payments").upsert(
        {
          contractor_id: contractorId,
          outreach_send_id: grant.sendId,
          amount: grant.amount,
          currency: "usd",
          status: "paid",
          stripe_status: grant.source === "coupon" ? "coupon" : "succeeded",
          stripe_payment_intent_id: grant.paymentIntent,
          stripe_session_id: grant.sessionId,
          paid_at: now,
        },
        { onConflict: "stripe_session_id" },
      );
      if (payErr) throw payErr;
      const { error: sendErr } = await db.from("outreach_sends").update({ unlocked_at: now }).eq("id", grant.sendId).is("unlocked_at", null);
      if (sendErr) throw sendErr;
    } else if (grant.do === "sync_subscription") {
      // Read the subscription fresh from Stripe: events can arrive out of order.
      const sub = await stripe(Deno.env.get("STRIPE_SECRET_KEY")!).call<Record<string, unknown>>("GET", `subscriptions/${grant.subscriptionId}`, { expand: ["items.data.price"] });
      let userId = grant.userId ?? ((sub.metadata as Record<string, string> | undefined)?.user_id ?? null);
      if (!userId && grant.customerId) {
        const { data } = await db.from("billing_customers").select("user_id").eq("stripe_customer_id", grant.customerId).maybeSingle();
        userId = data?.user_id ?? null;
      }
      const { error } = await db.from("subscriptions").upsert({ ...subscriptionRow(sub), user_id: userId, updated_at: new Date().toISOString() }, { onConflict: "stripe_subscription_id" });
      if (error) throw error;
    }
    await db.from("stripe_events").update({ outcome: grant.do === "nothing" ? `ignored: ${grant.why}` : grant.do }).eq("id", event.id);
    return json({ ok: true, did: grant.do });
  } catch (e) {
    // Let Stripe retry: forget we saw it, so the retry is processed.
    await db.from("stripe_events").delete().eq("id", event.id);
    console.error("stripe-webhook", event.type, e);
    return json({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
