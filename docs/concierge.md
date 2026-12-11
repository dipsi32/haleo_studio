# Stage 1: Haleo takes it from here ($49)

The pilot's paid offer. A homeowner gets their best-fit 3 on `/find` for free, and the names stay free: tap one, call them yourself. Under them, one paid thing, **$49 up front**:

- **A brief that gets them real numbers.** Their photos and project, turned into one clear scope in seconds, so every contractor quotes the same job from what's actually there.
- **Haleo texts them and sets up site visits.** Each one gets the brief by text within one business day, with a one-tap reply, and visits are booked when the homeowner is free. Until SMS sending is wired up (`notify-contractor-brief` stubs it), the text goes out from the reach-out queue (`/admin/reach-out`), written there by `contractorScript`.
- **We line up their bids.** Side by side, in plain words.
- **Their home's full history.** Every permit on file, one download (the $19 Full Home Report, included).
- **We watch their permit.** Once it's filed, we tell them each time the city moves it.
- **The promise:** if none of them comes out to see it, they get their $49 back.

Why this shape: the names are the quick part; the weeks after them (voicemails, callbacks, bids that don't line up) are the pain. Paying before anything happens is the cleanest pull signal we can get (docs/pmf-pull.md). Doing it by hand first is how we learn what to automate (Stage 2).

## What the homeowner sees

- **The story** (`src/components/find/PremiumStory.tsx`), on `/find` under the offer (it left the homepage, where it was out of place before anyone had a shortlist). Two neighbors, same kitchen, on one clock. Five steps decide when work starts, and only those are on the line: Finding, Explaining, Comparing, Signing, Work starts ("Step N of 5"). Each card has a five-segment track and a time stamp for that step. Mike's are weeks (Week 1, 2, 4, 6, 14): in week 4 he still can't tell who's good, and in week 6 he signs because he's worn out. John's are seconds and days (8 seconds, Minutes, Day 3, Day 4, Week 10). Old permits and the permit moving happen "Along the way": they stay in the story, and the track dims and holds still. Mike's last segment is pink, "Waiting on the city". Then a small illustrated face that changes with the steps, one short line, and a small copy of the real thing. The ending puts both on one 20-week bar (Mike grey to signing, then pink while he waits): John starts week 10, Mike week 19. Lines are kept short on purpose:
  - Week 1. Mike asks the neighborhood: 40 replies, no answer. Haleo finds John 3 who fit, in seconds.
  - Week 2. Mike explains his kitchen 3 times and gets 3 quotes for different work. John has one scope from his photos; all 3 quote against it.
  - Week 3. Mike can't compare them. John has bids he can compare, line by line.
  - Week 4. Mike signs one and pays 30% up front. Haleo shows John where to push back ($1,000 max down, California law; no permit fees, Our read).
  - Week 6. Mike doesn't know an old permit was never closed. John has every permit on his home, ready to download.
  - Week 9. Mike keeps checking whether his permit is approved (loud, red: "Day 23. The city asked for changes weeks ago."). The city asked John for changes too, and Haleo emailed him that day: "The city asked for changes. Your contractor has the notes." That's the real permit-alert email (docs/permit-watch.md): we see the review turn "Waiting for resubmittal" and who has it; the notes themselves go to whoever filed.
  - Week 14. Mike is losing confidence: should he even remodel? John's cabinets are going in, on his terms.
  The ending runs the axis on to week 19 and marks the gap ("+9 weeks"): "Same kitchen. *Mike started 9 weeks later.*" Mike: "Unsure he still wants to remodel." John: "Building, on his terms." "John handed Haleo the rest, for $49." 6.5 seconds a week; tap a week to jump, pause any time. Mike and John are labelled as an illustration; no real people or businesses. Reduced motion gets the full timeline, week 14 and the story as a list. Events: `premium_story_started`, `premium_story_finished`, `premium_story_replayed`.
- **Permit alerts are part of the $49.** The free "Permit underway?" tile is off the homepage; `/watch` still works for anyone with the link.
- **Under the three** (`/find`, crews step): the offer card (`src/components/find/TakeItFromHere.tsx`) and one button, "Take it off my hands · $49". Under it: "Or tap a name to call them yourself. That part's free."
- **Already bought the home's history?** The $19 comes off: the card shows ~~$49~~ $30 and a three-line receipt ("Your home's history, already paid −$19"), and the checkout applies it (docs/billing.md, section 1). With the card Stripe kept from that $19, paying is one tap: "Pay $30 · Visa •••• 4242", no second checkout. The history page itself says so first, under "Find contractors for this home": "Your $19 already counts."
- **Two quick things, photos (optional), then the preview:** what each contractor will see, how to reach them, when a visit works (optional). The button: "Pay $49, we take it from here", with the promise under it.
- **Stripe Checkout**, then back to `/find` on the sent step: "Thank you. Haleo takes it from here.", the three names, when Haleo texts them, and their home's history, one tap away.
- **An email** once the payment lands: the same, in writing, with the history link and "Questions? Just reply."

Nothing goes to a contractor before they pay. The brief is saved without notifying anyone; you take it to them.

The words live once, in `supabase/functions/_shared/concierge.ts` (`CONCIERGE`: who, how fast, the price, the promise; `OFFER`: the five lines). Change them there and the screen and the email follow. To drop the refund promise, set `guarantee` to `""`.

**Never a person's name.** Homeowners and contractors hear from Haleo, always: "we", "I'm calling from Haleo". No first names on screens, in emails or in the scripts.

## What you get

- **An email for every paid request** to every admin account (and anyone in the optional `CONCIERGE_EMAIL` secret, comma-separated), with a link straight to it in the queue.
- **`/admin/reach-out`**, the queue (also linked from `/admin`):
  - the scorecard on top: at checkout, paid, reached, visit booked, bid in;
  - three views: **To work** (paid, open), **Didn't pay** (reached checkout and stopped), **All**;
  - each request: project, street, the homeowner's name, phone and email, when they're free, and how long since they paid (red while nobody's been contacted);
  - each contractor: phone, email, website, license (opens the state record), a stage (to contact, contacted, interested, visit booked, bid in, passed, no answer) and a note;
  - **First message**: copies a ready message for that contractor (the job, the street name, why they came up, when visits work, and their claim link);
  - **Update for homeowner**: copies a plain update from where each contractor stands;
  - **Close**. Refunds happen in Stripe (Payments → the payment → Refund); write it in the request's note.

Nothing on the page sends anything. You do, from your own phone and email. That's the point of Stage 1.

## Set up once

1. **Create the product in Stripe** (test mode first, then live): Products → Add product, "Haleo: we take it from here", one-time price **$49**, and under the price's advanced options set the **lookup key** to `haleo_homeowner_take_it_from_here_49`. That's all the code needs; no price IDs in config.
2. **Merge and promote.** The tables (`concierge_requests`, `concierge_contacts`) and the updated `billing-checkout` and `stripe-webhook` go out with the build: Actions → Promote → demo, then → production. The webhook already listens for `checkout.session.completed`.
3. **Email.** Same sender as permit alerts (`RESEND_API_KEY`, `RESEND_FROM`). If permit alerts arrive, this will too.
4. **Test it yourself.** Signed in as an admin, `/find` skips the payment and opens the request for free, so you can check both emails and the queue. Then test the real checkout on demo with Stripe's test card (4242 4242 4242 4242), or on production with a 100%-off promotion code.

## The daily routine (about 15 minutes a request)

1. Open the email or the queue. Anything red is waiting for its first call.
2. For each contractor: tap **First message**, then call (or text) and paste or say it. Set the stage and write a note ("call back Tue", "only does full remodels").
3. When one says yes: share the homeowner's address and preferred times, by phone. Set **Interested**, then **Visit booked** with the time in the note.
4. Send the homeowner **Update for homeowner** by text or email, at least every two business days, even when it's "still trying".
5. As bids arrive, set **Bid in**. When they're in, send the homeowner one plain side-by-side: price, what's included, what's not, timeline, who pulls the permit. Their numbers, labelled as theirs. Never "the best one".
6. Send them their history (the link in their email works on the device they paid on; if they're on another one, download the PDF from `/house/history` as an admin and email it).
7. Once their permit is filed, start a watch on `/watch`: their address usually finds it ("Is this the permit in review?"); if not, the permit number from their receipt. It works from the day it's filed: they hear the day a review asks for changes, and again when it's issued.
8. Close the request when they've hired someone, or after two weeks of nothing. Write who they hired in the note.

## Rules that keep their trust

- **Promise only what you keep.** "Within one business day" is a promise. If it's slipping, change `CONCIERGE.within`, don't break it.
- **No address, name or phone until the contractor says yes.** The first message gives the street name and ZIP only.
- **Never "vetted", "recommended" or "best".** They came up because the city's permit records show work like this nearby. Say that.
- **Tell the homeowner the truth**, including "they passed".
- **Keep the promise.** If none of the three (or the others you try) comes out to see it, refund the $49 without being asked.
- **Contractors pay nothing in the pilot.** After two good leads, ask: "Would you pay for the next one?"

## The scorecard, and when to move to Stage 2

Watch weekly: offer seen → tapped → at checkout → paid, then reached → visit booked → bid in, plus referrals (ask every paying homeowner who else is planning work). Target for the first six weeks: **10 paid**. In PostHog: `find_offer_viewed`, `find_offer_clicked`, `find_request_sent` (reached checkout), `find_concierge_paid` (back from Stripe, paid). The queue's "Paid" tile is the source of truth.

Move to Stage 2 (Haleo sends the first message itself, you handle exceptions) when:
- you've done about 20 requests and the first message barely changes any more;
- you know which channel contractors answer (text, call or email);
- you have 20 or more contractors in your launch ZIPs who've said "send me projects".

## Files

- `supabase/functions/_shared/concierge.ts`: the terms, the offer, stages, scripts, emails and scorecard (tested in `src/lib/concierge.test.ts`).
- `supabase/functions/_shared/conciergeHire.ts`: what happens when it's paid: marks it paid, unlocks the home's history, opens it in the queue, emails you and the homeowner. Once per request.
- `supabase/functions/billing-checkout` (kind `project`) and `supabase/functions/stripe-webhook` (grant `hire_concierge`, from `_shared/billing.ts`).
- `supabase/migrations/20261205120000_concierge.sql`: the two tables, admins only.
- `src/components/find/TakeItFromHere.tsx`: the offer. `src/pages/Find.tsx`: the flow. `src/pages/AdminReachOut.tsx`: the queue.
