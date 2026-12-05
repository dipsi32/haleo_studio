# Stage 1: we reach the contractors for them

The pilot's paid offer. A homeowner gets their best-fit 3 on `/find` for free. When they tap **Request quotes now**, a person at Haleo (Deepa) contacts each contractor on their behalf, tells them who's interested, and sets up visits. The fee is **$49, only if a visit gets booked**; otherwise nothing.

Why this shape: it lands at the moment of most pain ("I have three names, now what?"), the homeowner takes no risk, and paying after a booked visit is the cleanest pull signal we can get (docs/pmf-pull.md). Doing it by hand first is how we learn what to automate (Stage 2).

## What the homeowner sees

- **Before sending** (`/find`, preview step):
  - an optional "When could they come see it?" row (weekday mornings, afternoons, evenings, weekends), which goes into the brief and into the call script;
  - one plain line of terms: "Free to send. Deepa from Haleo contacts each of them for you within one business day. If a visit gets booked, our fee is $49. If not, you pay nothing."
- **After sending** (sent step), three numbered steps: we contact each of them, we tell you who wants to see it and set up visits, $49 only if a visit gets booked. Then "We'll keep you posted at …".
- **An email** (when they gave one), the same promise in writing, with "Questions? Just reply."

The words live once, in `supabase/functions/_shared/concierge.ts` (`CONCIERGE`: who, how fast, the price). Change them there and every screen and email follows.

## What you get

- **An email for every request** to every admin account (and anyone in the optional `CONCIERGE_EMAIL` secret, comma-separated), with a link straight to it in the queue.
- **`/admin/reach-out`**, the queue (also linked from `/admin`):
  - the scorecard on top: requests, reached, interested, visit booked, paid;
  - each request: project, street, the homeowner's name, phone and email, when they're free, and how long it has waited for its first call (red while nobody's been contacted);
  - each contractor: phone, email, website, license (opens the state record), a stage (to contact, contacted, interested, visit booked, passed, no answer) and a note;
  - **First message**: copies a ready message for that contractor (the job, the street name, why they came up, when visits work, and their claim link);
  - **Update for homeowner**: copies a plain update from where each contractor stands;
  - **Payment message**: appears once a visit is booked, with your payment link;
  - **Paid $49** and **Close**.

Nothing on the page sends anything. You do, from your own phone and email. That's the point of Stage 1.

## Set up once

1. **Merge and promote.** The new tables (`concierge_requests`, `concierge_contacts`) and the `concierge-notify` function go out with the build: Actions → Promote → demo, then → production.
2. **Email.** It uses the same email sender as permit alerts (`RESEND_API_KEY`, `RESEND_FROM`). If permit alerts arrive, this will too.
3. **Your payment link.** In Stripe: Payment Links → New → a $49 one-time price called "Haleo: contractor outreach". Paste the link into the box at the top of `/admin/reach-out`. It's remembered in that browser.
4. **Test it yourself.** On production, run `/find` for your own address, send to three, and check you get both emails and the request shows up in the queue. Then close it.

## The daily routine (about 15 minutes a request)

1. Open the email or the queue. Anything red is waiting for its first call.
2. For each contractor: tap **First message**, then call (or text, if they're text people) and paste or say it. Set the stage, and write a note ("call back Tue", "only does full remodels").
3. When one says yes: share the homeowner's address and preferred times, by phone. Set **Interested**, then **Visit booked** with the time in the note.
4. Send the homeowner **Update for homeowner** by text or email. Do this at least every two business days, even when the update is "still trying".
5. Once a visit is booked: send the **Payment message**. Tick **Paid** when Stripe shows it.
6. Close the request when they've hired someone, or after two weeks of nothing. Write who they hired in the note.

## Rules that keep their trust

- **Promise only what you keep.** "Within one business day" is a promise. If it's slipping, change `CONCIERGE.within`, don't break it.
- **No address, name or phone until the contractor says yes.** The first message gives the street name and ZIP only.
- **Never "vetted", "recommended" or "best".** They came up because the city's permit records show work like this nearby. Say that.
- **Tell the homeowner the truth**, including "they passed".
- **No charge without a booked visit.** If a contractor no-shows, refund it.
- **Contractors pay nothing in the pilot.** After two good leads, ask: "Would you pay for the next one?"

## The scorecard, and when to move to Stage 2

Watch weekly: requests → reached → interested → visit booked → paid, plus referrals (ask every paying homeowner who else is planning work). Target for the first six weeks: **10 paid**. In PostHog, `find_request_sent` counts requests (with `visit_times`, how many slots they picked).

Move to Stage 2 (Haleo sends the first message itself, you handle exceptions) when:
- you've done about 20 requests and the first message barely changes any more;
- you know which channel contractors answer (text, call or email);
- you have 20 or more contractors in your launch ZIPs who've said "send me projects".

## Files

- `supabase/functions/_shared/concierge.ts`: the terms, stages, scripts, emails and scorecard (tested in `src/lib/concierge.test.ts`).
- `supabase/functions/concierge-notify`: opens the request, emails the team and the homeowner, once per brief, only within 30 minutes of sending.
- `supabase/migrations/20261205120000_concierge.sql`: the two tables, admins only.
- `src/pages/AdminReachOut.tsx`: the queue.
- `src/lib/sendBrief.ts` calls `concierge-notify` after every brief, from `/find` and `/contractors`.
