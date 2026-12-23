# Haleo Billing & Stripe Integration

The billing catalog, lookup keys, webhook handling and secrets for **haleo.studio**, across **Stripe Sandbox** (test mode) and **Stripe Live**. Every payment goes through Stripe Checkout. The browser never marks anything paid: Stripe tells the `stripe-webhook` edge function, which grants access on the server.

## $4.99 for a home's history (December 2026)

The history dropped from $19 to $4.99 so anyone curious about their house will try it, project or not (the homepage hook: "Every house keeps a diary. Read yours for $4.99."). It has a **new lookup key**, `haleo_homeowner_home_history_499`, on purpose: until a $4.99 price with that key exists in Stripe (sandbox and live), checkout fails loudly rather than charging the old $19 while the app says $4.99. To ship it: in Stripe, add a one-time $4.99 USD price to the homeowner product with that lookup key, in both modes. Leave the old `_19` price alone: past payers' credit comes from what they actually paid.

**How it's shown: a $10.99 price, cut to $4.99 as a limited-time promo, per home.** Every address is its own purchase: someone who looks up three homes pays $4.99 three times. The app shows $10.99 struck through next to $4.99 (`HOME_LIST_PRICE` in `src/lib/billing.ts`, from `CATALOG.home.listCents`; `STORY_LIST_PRICE` in `landingCopy.ts`; `PAYWALL.was` in `blackBoxCopy.ts`). Stripe still charges $4.99, so nothing changes in Stripe. There's no end date in the copy; if the promo ends, change `cents` and the lookup key together and drop the struck price.

**Every home they pay for is kept in their account.** `/account` lists them under **Your homes** (`YourHomes.tsx`, `src/lib/myHomes.ts`), read through `my_homes()` (migration `20261223120000_my_homes.sql`): their own `home_unlocks` rows, plus homes paid as a guest with the same confirmed email (the `has_home_access` rule). Each opens `/house/history` again. Event: `account_home_opened`.

## 1. Product catalog and pricing

Create these five products and prices in the Stripe dashboard → **Product catalog** (sandbox now; recreate them in Live before taking real payments). Set the **lookup key** under "More pricing options", exactly as written:

| Role / flow | Product name | Billing type | Price | Lookup key |
| :--- | :--- | :--- | :--- | :--- |
| **Homeowner** | Your home's history | One-time | **$4.99 USD** | `haleo_homeowner_home_history_499` |
| **Realtor** | Realtor Pro Subscription | Recurring, monthly | **$99.00 USD / month** | `haleo_realtor_sub_monthly_99` |
| **Contractor** | Contractor Remodel Lead | One-time | **$199.00 USD** | `haleo_contractor_remodel_lead_199` |
| **Homeowner** (`/find`) | Haleo: we take it from here | One-time | **$49.00 USD** | `haleo_homeowner_take_it_from_here_49` |
| **Homeowner** (`/permit-check`) | Permit check | One-time | **$19.00 USD** | `haleo_homeowner_permit_check_19` |

The $49 (kind `project`, docs/concierge.md) carries `role: homeowner`, `product: project` and `batch_id` in its metadata. The webhook's grant is `hire_concierge`: it marks the request paid, unlocks the home's history, and emails the team and the homeowner. Guests can buy it (the request belongs to their guest session); an admin gets it free, for testing.

**Never a second checkout.** A tester paid for a home's history (then $19), then met a second, slower Stripe Checkout for the $49: "as a user I may not want to pay two times, it's very unusual for a site to do that". Now the history's Checkout runs with the account's Stripe customer and `setup_future_usage: off_session`, so Stripe keeps the card (Stripe says so on its page; the unlock card says it too: "Stripe keeps your card on file, so if you'd like us to take it from here later, that's one tap"). On `/find`, someone with a saved card sees "Pay $44.01 · Visa •••• 4242" and "No second checkout": `billing-checkout` (`kind: project, oneTap: true`) charges that card directly (a PaymentIntent, `off_session`, confirmed, idempotency key per request and amount) and opens the request at once (`hireConcierge`, `why: one_tap`). If their bank wants a check or the card is declined, it falls through to Checkout as before. Once charged, it never falls through: opening the request is retried, and a failure is logged with the payment id for us to finish. `kind: card` returns the saved card's brand and last four, nothing more. Prices are cached for ten minutes in the function, one less Stripe round trip per checkout.

**What they paid for the history counts toward the $49.** "We take it from here" includes the home's history, so someone who already paid for that home's history (a `home_unlocks` row with `source = stripe` and an amount) pays only the difference: $44.01 at $4.99. `billing-checkout` makes a one-time Stripe coupon for the amount they paid (what they actually paid, so someone who paid the old $19 keeps $19 off; never more than the $49; `projectCredit` in `_shared/billing.ts`) and applies it to the Checkout session; the session's metadata carries `credit`. Free unlocks (admin, codes, a 100%-off coupon) earn no credit. Stripe takes a discount or promotion codes, not both, so a credited Checkout has no promo-code box. The app shows the same number: a three-line receipt on the history page (`PlanWork`) and the struck-through $49 on `/find` (`TakeItFromHere`, `CreditReceipt`).

- The backend looks prices up by lookup key (`supabase/functions/_shared/billing.ts`, `CATALOG`); no `price_…` IDs live in code or config. Each active price in an environment needs a unique lookup key.
- To change a price later: create a new price on the product and use **Transfer lookup key** from the old one. The code doesn't change. Update `cents` in `CATALOG` so the app shows the new amount (it's display only; Stripe's price is what's charged).

What each unlocks:

| Product | Grants (server-side) |
| :--- | :--- |
| Homeowner Permit Unlock | A `home_unlocks` row for (user, home): that home's full permit history, inspections and documents |
| Realtor Pro Subscription | A `subscriptions` row; while `active` or `trialing`, every home |
| Contractor Remodel Lead | A paid `contractor_payments` row, and the lead's `outreach_sends.unlocked_at` |

Free, without Stripe: **you (admin)** have everything; **pilot users** use a promo code in Checkout or an access code (section 6).

## 2. Checkout and metadata conventions

`billing-checkout` creates the Checkout Session and attaches this metadata (on the session, and on its PaymentIntent or Subscription), so the webhook knows what to provision:

| Flow | Metadata |
| :--- | :--- |
| Homeowner Permit Unlock | `role: homeowner`, `user_id`, `property_id` (the home's key, e.g. `123 sample st\|95124`), plus `street`, `zip` |
| Realtor Pro Subscription | `role: realtor`, `user_id`, `org_or_team_id` (optional) |
| Contractor Remodel Lead | `role: contractor`, `user_id`, `lead_id` (the `outreach_sends` id), plus `contractor_id` |

- `property_id` is `homeKey(street, zip)`: the same home however the address is typed. The app and the server share that function.
- Checkout runs with `allow_promotion_codes: true`, `client_reference_id = user_id`, and returns to the page the buyer came from (`?paid=1`, or `?subscribed=1` for realtors).

## 3. Webhook endpoint and events

**Endpoint:** Developers → Webhooks → **Add endpoint**:

```
https://rpvetitrrdfycvoyxept.supabase.co/functions/v1/stripe-webhook
```

(The `/api/webhooks/stripe` path in generic Stripe guides is a placeholder. Haleo's backend is Supabase Edge Functions; the function above is the handler.)

**Events:**

| Event | What Haleo does |
| :--- | :--- |
| `checkout.session.completed` | Paid or $0 (promo): unlock the homeowner's property, or the contractor's lead; realtor: record the subscription |
| `checkout.session.async_payment_succeeded` | Same, for payments that clear later (bank debits). Recommended |
| `invoice.paid` | Realtor renewal: refresh the subscription and its period end |
| `customer.subscription.created` | Record a new realtor subscription |
| `customer.subscription.updated` | Status or plan changes (past_due, cancel at period end…) |
| `customer.subscription.deleted` | Ends access: status becomes `canceled` |

**How the handler is safe** (`supabase/functions/stripe-webhook`):

- Verifies the `stripe-signature` header against the raw body with `STRIPE_WEBHOOK_SECRET` (HMAC-SHA256, 5-minute window against replays). A bad signature gets `400`.
- **Idempotent:** each `event.id` is recorded once in `stripe_events`. A retry or `stripe events resend` answers `duplicate: true` and grants nothing twice. Lead payments are also unique per Checkout Session.
- Subscriptions are read fresh from Stripe on every event, since events can arrive out of order.
- On a failure it forgets the event and answers `500`, so Stripe retries.
- What each event grants is plain, tested code: `grantFor()` in `_shared/billing.ts`, tests in `src/lib/billingServer.test.ts`.

## 4. Environment variables and GitHub secrets

GitHub → Settings → Secrets and variables → Actions → **New repository secret**:

| Secret | Sandbox | Live |
| :--- | :--- | :--- |
| `STRIPE_SECRET_KEY` | `sk_test_…` | `sk_live_…` |
| `STRIPE_WEBHOOK_SECRET` | the sandbox endpoint's `whsec_…` | the live endpoint's `whsec_…` |

Then run **Actions → Bootstrap backend → production** (or Promote → production). It copies both into Supabase as function secrets and deploys `billing-checkout`, `stripe-webhook` and `billing-portal`.

- The secret key is used only inside edge functions. It is never in the site's code, the browser or Git.
- The publishable key (`pk_…`) isn't needed: Checkout is a hosted Stripe page.
- Never paste either secret into a chat, an issue or a commit.

## 5. Customer portal (realtors)

Stripe → Settings → Billing → **Customer portal** → Activate. Allow updating the payment method, viewing invoices, and canceling. The app opens it with `openBillingPortal()` (`billing-portal` function).

## 6. Free access: admin and pilots

| Who | How | Recorded as |
| :--- | :--- | :--- |
| You | `user_roles` has `admin` for your account. `has_home_access` is always true; leads unlock straight away | `source = admin` |
| Pilot, promo code | Stripe → Coupons: 100% off, Once → **Add promotion code** (e.g. `HALEOPILOT`). Typed on the Checkout page | `source = coupon`, amount 0 |
| Pilot, access code | `insert into access_codes (code, kinds, uses_left, note) values ('PILOT-ACME', '{lead}', 3, 'Acme Builders pilot');`. Kinds: `home`, `lead`; optional `expires_at`. Skips Checkout | `source = code` |

## 7. Database

`supabase/migrations/20261202120000_billing.sql`:

- `home_unlocks`, `subscriptions`, `billing_customers`, `stripe_events`, `access_codes`.
- `has_home_access(property_id)` and `has_realtor_plan()`, called from the app.
- Only the server writes grants; users can read their own rows.
- `20261209130000_home_access_by_email.sql`: a home paid for (Stripe or coupon) also opens for any signed-in user whose confirmed email (read from `auth.users`, never the token) matches the email it was paid with. A guest who pays $49 on `/find` can open their history anywhere by signing in with that email.
- Contractors can no longer write their own "paid" payment. A trigger ignores anyone but the server, an admin or the SQL editor setting `outreach_sends.unlocked_at`.

## 8. Test it (sandbox)

Stripe test cards (any future date, any CVC, any ZIP):

| Card | Result |
| :--- | :--- |
| `4242 4242 4242 4242` | Pays |
| `4000 0025 0000 3155` | 3-D Secure, then pays |
| `4000 0000 0000 9995` | Declined |

1. **Contractor lead:** sign in at `/pro`, open a locked brief → **Pay $199 & unlock** → pay with 4242. You land back in the inbox and the brief opens within seconds.
2. **Promo code:** the same flow, entering `HALEOPILOT` on the Checkout page. It completes at $0 and unlocks.
3. **Access code:** create one (section 6), then use **Have a pilot code?** in the dialog. It unlocks with no Stripe page.
4. **The webhook:** Stripe → Webhooks → the endpoint → recent deliveries are `200`. In Supabase, `select id, type, outcome from stripe_events order by received_at desc;` shows `unlock_lead`, `unlock_home`, `sync_subscription` or `ignored: …` for each.
5. **The signature check:** `curl -i -X POST https://rpvetitrrdfycvoyxept.supabase.co/functions/v1/stripe-webhook -d '{}'` returns `400 Bad signature`.
6. **Idempotency:** `stripe events resend <evt_…>` returns `duplicate: true`, and nothing is granted twice.

### Locally, with the Stripe CLI

```bash
supabase start
supabase functions serve --env-file supabase/.env.local   # STRIPE_SECRET_KEY=sk_test_…  STRIPE_WEBHOOK_SECRET=<printed below>
stripe listen --forward-to http://127.0.0.1:54321/functions/v1/stripe-webhook
```

`stripe listen` prints a local `whsec_…`; use that one locally. Point the app at the local Supabase and buy with 4242.

## 9. Going live

1. Recreate the five products and prices in **Live** mode, with the same lookup keys.
2. Add the live webhook endpoint with the same URL and events, and turn on the live customer portal.
3. Replace the two GitHub secrets with `sk_live_…` and the live `whsec_…`, then run Bootstrap.
4. Set the site variable `VITE_PAYMENTS_LIVE=true` to hide the "Test mode" note in the app.

## 10. Still to build

The homeowner and realtor screens: **Get the full report, $4.99** on the house page, and the realtor plan page. The backend for both is here: `startCheckout({ kind: "home" | "realtor" })`, `hasHomeAccess()`, `openBillingPortal()` in `src/lib/billing.ts`.
