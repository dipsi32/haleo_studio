// A realtor's plan: change card, see invoices, cancel. Opens Stripe's hosted
// customer portal for the signed-in user. POST { returnPath? } → { url }.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { stripe } from "../_shared/stripe.ts";
import { safeReturnPath } from "../_shared/billing.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const auth = req.headers.get("Authorization");
  if (!auth) return reply({ error: "Sign in first." }, 401);
  const url = Deno.env.get("SUPABASE_URL")!;
  const asUser = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
  const {
    data: { user },
  } = await asUser.auth.getUser();
  if (!user) return reply({ error: "Sign in first." }, 401);

  const { data: cust } = await asUser.from("billing_customers").select("stripe_customer_id").eq("user_id", user.id).maybeSingle();
  if (!cust) return reply({ error: "No plan on this account yet." }, 404);

  let returnPath = "/account";
  try {
    returnPath = safeReturnPath((await req.json())?.returnPath, "/account");
  } catch {
    /* no body: default */
  }
  const base = (Deno.env.get("PUBLIC_APP_URL") ?? "https://haleo.studio").replace(/\/$/, "");
  try {
    const session = await stripe(Deno.env.get("STRIPE_SECRET_KEY")!).call<{ url: string }>("POST", "billing_portal/sessions", { customer: cust.stripe_customer_id, return_url: `${base}${returnPath}` });
    return reply({ url: session.url });
  } catch (e) {
    console.error("billing-portal", e);
    return reply({ error: e instanceof Error ? e.message : "Couldn't open billing." }, 500);
  }
});
