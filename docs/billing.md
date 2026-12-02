# Billing: Stripe

Three things Haleo sells, all through Stripe Checkout. The browser never marks anything paid: Stripe tells the `stripe-webhook` edge function, which grants access on the server.

| Who | What | Price | Stripe lookup key | Grants |
|---|---|---|---|---|
| Homeowner | **Full Home Report** for one home, one-time | $19.00 | `home_report_v1` | `home_unlocks` row for (user, home) |
| Realtor | **Haleo for Realtors**, monthly | $49.00 / month | `realtor_monthly_v1` | `subscriptions` row; while active, every home's report |
| Contractor | **Remodel lead**, per lead | $99.00 | `contractor_lead_v1` | `contractor_payments` (paid) + `outreach_sends.unlocked_at` |

Free, no payment: **you (admin)** get everything; **pilot users** get a 100%-off promo code in Checkout, or an access code that skips Checkout.

## How it fits together

```
App (src/lib/billing.ts)                 Edge functions                          Stripe
startCheckout({kind,…}) ───────────────▶ billing-checkout ─── creates session ──▶ Checkout page
                                          · admin / access code → granted now        │ pays (4242…)
◀── { url } or { granted } ──────────────                                             ▼
                                          stripe-webhook ◀── signed event ─────── checkout.session.completed
hasHomeAccess(street, zip) ─ rpc ─▶ has_home_access()   verifies signature, skips repeats,
                                                        writes home_unlocks / subscriptions / unlocks the lead
openBillingPortal() ──────────────────▶ billing-portal ── realtor: card, invoices, cancel
```

- Prices are found by **lookup key**, so no price IDs live in config. Change a price in Stripe by creating a new price with the same lookup key ("Transfer lookup key"); the code doesn't change.
- Database: `supabase/migrations/20261202120000_billing.sql`. Only the server writes grants. A trigger ignores anyone else setting `outreach_sends.unlocked_at`. The old in-browser "simulated" lead payment is gone.
- Rules for each Stripe event: `supabase/functions/_shared/billing.ts` (`grantFor`). Signature check: `_shared/stripe.ts`. Both tested in `src/lib/billingServer.test.ts`.

## One-time setup (sandbox / test mode)

### 1. Products and prices (Stripe dashboard, test mode)

Product catalog → **Add product**, three times. Under **More pricing options**, set the **Lookup key** exactly:

| Product name | Pricing | Amount | Lookup key |
|---|---|---|---|
| Full Home Report | One-off | 19.00 USD | `home_report_v1` |
| Haleo for Realtors | Recurring, monthly | 49.00 USD | `realtor_monthly_v1` |
| Remodel lead | One-off | 99.00 USD | `contractor_lead_v1` |

### 2. Pilot promo code (optional)

Product catalog → Coupons → **Create coupon**: 100% off, Once. Then on the coupon, **Add promotion code**, e.g. `HALEOPILOT`. People type it on the Checkout page ("Add promotion code"); the unlock is recorded as `coupon`.

### 3. Customer portal (for realtors)

Settings → Billing → **Customer portal** → Activate. Allow: update payment method, view invoices, cancel subscription.

### 4. Webhook endpoint

Developers → Webhooks → **Add endpoint**:

- **URL:** `https://rpvetitrrdfycvoyxept.supabase.co/functions/v1/stripe-webhook`
- **Events:** `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`

Open the endpoint → **Signing secret** → Reveal. It starts `whsec_`.

### 5. Secrets (GitHub, never in code or chat)

Repo → Settings → Secrets and variables → Actions → **New repository secret**:

| Name | Value |
|---|---|
| `STRIPE_SECRET_KEY` | Developers → API keys → Secret key (`sk_test_…`) |
| `STRIPE_WEBHOOK_SECRET` | the endpoint's signing secret (`whsec_…`) |

Then run **Actions → Bootstrap backend → production** (or Promote → production). It sets both as Supabase function secrets and deploys `billing-checkout`, `stripe-webhook` and `billing-portal`. The publishable key (`pk_test_…`) isn't needed: Checkout is a hosted page.

## Test it

Stripe test cards (any future date, any CVC, any ZIP):

| Card | Result |
|---|---|
| `4242 4242 4242 4242` | Pays |
| `4000 0025 0000 3155` | Asks for 3-D Secure, then pays |
| `4000 0000 0000 9995` | Declined (insufficient funds) |

1. **A lead (contractor):** sign in to `/pro`, open a locked brief, **Pay $99 & unlock**, pay with 4242. You come back to the inbox; the brief opens within seconds (the webhook unlocked it).
2. **A promo code:** same, but type `HALEOPILOT` on the Checkout page. It completes at $0 and unlocks.
3. **An access code:** in Supabase's SQL editor, `insert into access_codes (code, kinds, uses_left, note) values ('PILOT-TEST', '{lead,home}', 3, 'testing');`, then use **Have a pilot code?** in the dialog. It unlocks without Stripe.
4. **Check the webhook:** Stripe → Webhooks → the endpoint → recent deliveries should be `200`. In Supabase, `select * from stripe_events order by received_at desc;` shows each event and what it did (`unlock_lead`, `unlock_home`, `sync_subscription`, or `ignored: …`).
5. **Signature check:** `curl -i -X POST https://rpvetitrrdfycvoyxept.supabase.co/functions/v1/stripe-webhook -d '{}'` → `400 Bad signature`.

### Locally, with the Stripe CLI

```bash
supabase start
supabase functions serve --env-file supabase/.env.local      # STRIPE_SECRET_KEY=sk_test_…, STRIPE_WEBHOOK_SECRET=<from the next line>
stripe listen --forward-to http://127.0.0.1:54321/functions/v1/stripe-webhook   # prints a whsec_ for local use
```

Run the app against the local Supabase and buy with 4242. `stripe events resend <evt_id>` replays an event: the webhook answers `duplicate: true` and grants nothing twice.

## Who gets what without paying

| Who | How | Recorded as |
|---|---|---|
| You | `user_roles` has `admin` for your account. `has_home_access` is always true; leads unlock straight away | `source = admin` |
| Pilot, with a promo code | 100% off in Checkout | `source = coupon`, `amount = 0` |
| Pilot, with an access code | `access_codes` row; single- or multi-use, per kind (`home`, `lead`), optional expiry | `source = code`, `access_code` |

## Going live

Repeat steps 1–5 in **live mode** (new products, live webhook endpoint, `sk_live_…` and its `whsec_…`), update the two GitHub secrets, run Bootstrap, and set the site variable `VITE_PAYMENTS_LIVE=true` to hide the "Test mode" note in the app.

## Still to build

The homeowner and realtor screens: the **Get the full report, $19** button and the paid sections on the house page, and a realtor plan page. The backend for both is here (`startCheckout({ kind: "home" | "realtor" })`, `hasHomeAccess`, `openBillingPortal`).
