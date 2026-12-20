# Permit check ($19, `/permit-check`)

"Check on a permit you applied for: where it stands, and what's next." The homepage's "Not hiring yet?" row links here.

## Who it's for

Someone who filed a permit, or had a contractor file one, and doesn't know where it stands. The city's portal has the facts, but it's a table of step names and statuses ("RS Building Review · Waiting for Resubmittal"). The check turns that into whose move it is and what to do about it.

## Free, then paid

- **Free, no sign-in:** type the permit number. One line on where it stands, and whose move it is (the city's, your side's, or nobody's).
- **$19, one time, per permit:**
  - every step on the city's record, in plain words, with dates and days open;
  - the reviewer the city lists, when a review is waiting on changes;
  - what to do next, in order;
  - a message to whoever filed it, already written (Copy, or Text it on a phone).
- **Permit alerts stay free** (`/watch`). The paid offer links to them, so nobody pays $19 when all they wanted was an email.

## How it reads the permit

- `permit-check` (edge function, no JWT required) finds the permit by number on the city's portal (`findPermit`), so a permit still in plan review works from the day it's filed.
- It reads the folder and its steps (`permitRecord`), the same snapshot permit alerts compare.
- It returns the preview to anyone. It returns the full read only to an account with a `permit_checks` row for that permit, or an admin.
- The words come from `supabase/functions/_shared/permitCheck.ts`, tested in `src/lib/permitCheck.test.ts`.
- Same honesty rules as the alerts:
  - a step the city calls "Closed" is "Done", never "passed";
  - the corrections themselves aren't public, so we never guess at them;
  - the expiry date is said only as the city lists it;
  - no code rules, and no time estimates.

## Paying

- `billing-checkout` takes `kind: "permit"`.
  - A guest signs in first: `/login?next=…&buy=1` returns to the page, and the page starts checkout.
  - Stripe returns with `?paid=1`. The page re-reads for about 20 seconds while `stripe-webhook` writes the `permit_checks` row (`unlock_permit`).
- Stripe price: one-time $19.00 USD, lookup key `haleo_homeowner_permit_check_19`, in sandbox and live (docs/billing.md). Until that price exists, checkout fails loudly.

## Events and the metric

- Events: `permit_check_opened`, `permit_check_looked` (stage, who, paid), `permit_check_buy` (member), `permit_check_read`, `permit_check_copied`.
- The metric: `permit_check_read` ÷ `permit_check_looked`, the share who pay after seeing the free line.
- Pull signal: `permit_check_copied`. They sent the message.
