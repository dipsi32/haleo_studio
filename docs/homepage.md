# The homepage (`/`)

## What it's for

Haleo is **your permit sidekick in San José**: everything a homeowner needs from what the city knows about their house, from "I wonder what's been done to this place" to the final sign-off. The hook is the one thing anyone with a home can try in a minute, project or not: **"Every house keeps a diary. Read yours for $4.99."** Peeking is free; $4.99 once opens the full history with every city document.

In five seconds a visitor should know three things: **what Haleo does** (reads your home's permit history, then helps with whatever comes next), **what it costs** ($4.99 for the history, $49 for a whole project, nothing else), and **that it's for them even without a project** ("No project needed. Curious counts.").

**Voice.** A friend who cares, telling you something that matters. Haleo is always the one doing the digging. Nobody should think they're hiring a person, and nobody should read "automated" either: the word is banned on this page.

## Tenth pass: permit sidekick, $4.99, two clear steps (Dec 2026)

Inspired by how Honey Homes fits a lot on a page without it feeling wordy, made our own. After founder review, the offer is two steps, each with everything about it in one place, so nobody has to assemble it from pieces:

1. **Hero:** "Every house keeps a diary. Read yours for $4.99." An inline address box (street, ZIP, one button) goes straight to `/house?street=…&zip=…`. Beside it, a photo of a made-up house with three record notes pinned on, labelled *Made-up example*. The $49 is one quiet link: "Planning a project? Start with my project".
2. **Step 1 · Your home's history** (`HistoryStep`): what it tells you (every permit in plain words, what never got its final inspection, fire/flood/earthquake maps free with the lookup, a PDF that's yours), a made-up preview drawn like the real page (three permits, "9 more … are in your PDF"), the button with the price, and "See a full sample".
3. **Step 2 · When you're ready for work** (`ProjectStep`): the founder's headline over the four-step made-up kitchen (swipe cards on a phone, a storyboard from md up), then the $49 in one line and one button, with what it includes folded under "What's in the $49", and two free side doors (check a quote, check names).
4. **Remodeling used to run on guesswork** (`OldWay`): *Guessing*, crossed out, beside *Knowing*, then the line to tell a friend. No other product is named anywhere on the page.
5. **We're the new kid on the block** (`NewKid`): the one dark band, a "Made in San José" sticker, four promises in plain words (no sponsors; every fact shows where it came from; one city, done properly; built by a homeowner), and a mailto.
6. **Fair questions**, including "Why is my home's history so cheap?".

Cut after review: the five-stage swimlane and the photo bento (they mixed the $4.99 and the $49 into one grid), "No project needed. Curious counts." (cliché), "Receipts, not ratings." (unclear), and ChatGPT in the friend line. Phone page: 8,860px → 6,590px.

Name: "Permit Sidekick". PermitPal is taken by an existing product; "sidekick" says on your side and helpful, without claiming to be an expert. It lives in one place (`BRAND` in `homeCopy.ts`).

Events: `home_history_started {from: hero | sticky | history, has_address}`, `home_sample_opened`, `home_door_chosen {door}`, `home_start_project {from: hero | how}`, `home_faq_opened`. The metric this should move: homepage → `/house` lookups, then lookups → $4.99 checkouts (`checkout_started`/`checkout_granted`, kind home), then → `/find` starts.

## Eighth pass: a picture for every step (Dec 2026)

The examples used to float beside the steps, so a visitor had to work out which picture went with which step. Now each step sits beside its own picture, all from one made-up kitchen ("Follow one made-up kitchen, start to finish"):

1. **Tell us the job** → "Your scope": three photos and the scope lines Haleo writes from them (`SCOPE_EXAMPLE`).
2. **See who's done it nearby** → "Your shortlist": Contractors A, B and C (`EXAMPLE`).
3. **Add every bid you get** → "Contractor B's bid": the real verdict on `BID_EXAMPLE`, its four parts and the biggest finding.
4. **Sign with confidence** → "To Contractor B": the message that finding produces (`biggest.ask`), ready to copy.

Card titles name the step's thing in two or three words. Contractor B carries through from the shortlist to the bid to the message, and a test keeps the four in step. The hero still shows the full verdict card, so the idea is shown once, then followed through.

## Seventh pass: the design system, applied (Dec 2026)

The page read cluttered and text heavy. Same order, cleaner build (docs/design-values.md):

- **Space does the separating.** Sections sit 96–144px apart, with no boxes around them. Hairlines, not cards, carry the steps and the FAQ.
- **One frame for "what you get".** Both made-up examples (the verdict in the hero, the shortlist beside How it works) sit on the same grey panel, like screenshots of the product.
- **The hero has one button.** Under it: the price, then whose side we're on, both at 14px. The free ways in are quiet underlined links under a hairline, not chips.
- **Fewer words.** The step lines are one short sentence each. In Why Haleo a plain "No" is a dash, so your eye lands on what Haleo has.
- **The price is the card that floats.** It has a hairline border and `shadow-lift` instead of a 2px charcoal frame, with the number and button on the left and what's included on the right. The checks are charcoal; amber is kept for the Haleo column and the biggest finding.
- **The FAQ** puts its heading on the left and the questions on the right on a laptop, like an editorial index.

## Sixth pass: hierarchy (Dec 2026)

The page was saying a lot and none of it led. Following a hierarchy lesson (decide what they notice first, then next, then how they leave, and cut the rest), the page now reads in one order:

1. **First:** the headline beside a made-up quote run through the real verdict ("Price looks fair. The terms don't." and the biggest finding). The promise and the proof sit side by side, so the visitor sees what Haleo does without reading about it. On a phone the card sits right under the hero.
2. **Next:** one sentence on what Haleo does, the button, the price line, "Contractors can't pay to be on your list, or to change what Haleo tells you.", and "Holding a quote already? Check it free" for the visitor who is mid-decision right now.
3. **Free doors** in one line: check a quote, check names from neighbors, look up a home's permits.
4. **How it works:** four cards. Step 2 holds the made-up shortlist inline, so the example sits where it explains something.
5. **Why Haleo:** the table (Haleo, a chatbot, lead sites) and the line to tell a friend.
6. **Fair questions.**
7. **Exit:** the $49 box.

**Cut, and where it went.** The standalone shortlist example now sits inside step 2. The bid example section and "What Haleo checks" are gone because the hero card shows the same thing. "Why not a chatbot" moved into the Why Haleo table and the first FAQ. The buying and selling doors live in the nav ("Your home"), not on the homepage. The page is about a third shorter on a phone (4,888px at 375 wide, down from about 7,100).

## Fifth pass: the four-part verdict on the page (Dec 2026)

The bid section now leads with "A fair price can still cost you thousands." Beside it is a made-up quote run through the real verdict code (`BID_EXAMPLE` into `quoteVerdict`, shown by `VerdictCard`): "Price looks fair. The terms don't.", four tiles, and the biggest finding. Under it, "What Haleo checks" boxes six things the quote check does today (`CHECKS`). Under the hero button, in bold: "Contractors can't pay to be on your list, or to change what Haleo tells you."

**Not on the page, on purpose:** "Not paid by contractors" and "no lead selling". Contractors can pay $199 to unlock a homeowner's remodel lead (`billing.ts`, the `lead` product), so that line would be false today. A test keeps it off the page until that changes.

## Why not a chatbot (Dec 2026)

A section after "Every bid, taken apart" (`CHATBOT`) and the first FAQ answer the question every smart homeowner asks: why not paste the bid into a chat app? The answer is what Haleo holds that a pasted page doesn't: your home's permits, the contractor's license and city record, permit values in your ZIP, and the watch after signing. All four run today. The line to tell a friend: "a chatbot reads your quote. Haleo knows your house, the contractor, and what jobs like yours cost nearby." What comes next, and the rule that nothing goes on the page before it runs: `docs/owner-copilot-roadmap.md`.

## Fourth pass: easy to take in (Dec 2026)

**Headline (founder's):** "The contractor knows the job. Now you can too." It names the imbalance a homeowner feels without saying "trust" or "scam". **Bids are taken apart, not "read":** reading is nothing; Haleo pulls a bid apart and says what to do about each thing it finds. A test keeps "reads every bid" off the page.

From the founder, after a concept round in another tool: keep what reads in one glance, in our voice and with our facts. Top to bottom now:

1. **The promise**, beside `ShortlistExample`, which is now only the shortlist (no bid advice in it; a test keeps `ask` out of `EXAMPLE`).
2. **How it works**: four cards, two by two, each a small amber number, a title and one line (tell us the job, see who's done it nearby, add every bid you get, sign with confidence). The pain line is gone; the cards say it.
3. **Every bid, taken apart.** `BID_EXAMPLE`: a made-up verdict on one bid, laid out like the real one on `/proposal` ("Fair.", where the price lands against the local range, what to do before you sign). Flat bands, not the gradient card `/roast` still has. A link tries it free (`home_door_chosen`, `door: "quote_example"`).
4. **Why Haleo**: a table beside lead sites and the city portal, Haleo's column first and tinted amber at 8%. Under it: "No contractor pays to be featured here." Subtitle: built by a homeowner who lived through a big remodel.
5. **The price**: a charcoal-bordered box, $49 large, one button, amber checks, the refund line.
6. Fair questions and the free doors, as before. The footer now says what Haleo is and isn't (`DISCLAIMER`): it reads public records, doesn't rate contractor quality, and permit alerts follow the city's data updates.

Changed from the concept on purpose: "Negotiates for you" and "price and payment terms negotiated" became "drafts what to ask" (Haleo drafts, the homeowner sends; a test bans "negotiat"). "Permit-proofed" and "in a similar home" became "pulled city permits for your kind of job, near you": the ranking matches job type and ZIP, not the house, and a permit shows the work was filed, not that it was good. "Land a safe contract" became what the bid read actually does. The pricing line names its sources (local cost guides, permit values in your ZIP), which is what `analyze-pricing` uses.

## Third pass: what Haleo reads (Dec 2026)

Built from the founder's concept and copy. The page, top to bottom:

1. **The promise.** Headline, one sentence, one button, the price line. Beside it, `ShortlistExample`: three made-up contractors in order of recent, similar work nearby (Public record), and "One thing to ask Contractor B" (Our read). It used to show "City signed off" for one of them. The shortlist never shows that, and the city publishes no finished permits for a contractor (docs/contractor-city-record.md), so it went, and a test keeps it out.
2. **The pain** in one line ("A dozen calls. Bids that don't match. A gut feeling."), then **how it goes** in four steps: describe it once, see who's done it nearby, add every bid you get, push back with confidence.
3. **The price**: $49 once, what it includes (`PRICE.includes`) and the refund promise (`CONCIERGE.guarantee`).
4. **Fair questions**, closed until tapped (`home_faq_opened`), then one trust line: public records, not ads or ratings; nobody pays to be on your list; you make the final call.
5. **The free doors**, with one line on the free city record: jobs under inspection now, and any permit that expired before the city signed off (`NAMES_LINE`, docs/contractor-city-record.md).

The words live in `src/lib/homeCopy.ts`. `homeCopy.test.ts` keeps them honest: none of the banned words (including "automated", "best", "rated", "compare" and "line by line"); nothing that sounds like hiring a person; the price matches the checkout; the refund question only shows while the offer makes that promise; the decision stays with the homeowner; the example is labelled made up and names no real business.

**What's real, line by line** (checked in the code, Dec 2026):

| On the page | Where it runs |
|---|---|
| A clear scope from photos and notes | `ProjectAsk`, `SharperQuotes`, `analyze-space`, the brief preview on `/find` |
| Shortlist in order of recent, similar work nearby | `crewsForJob` (`src/lib/projectCrews.ts`): your street, then current, then most permits for this job, then most recent. "Nearby" is the same ZIP. |
| Every bid read in minutes: what's missing, a deposit over the legal limit, payment terms, price against permits nearby | `/proposal` and `/roast` (one bid at a time; free, no sign-in) |
| Questions drafted, ready to send by text or email | `QuoteDetails` (`questionMessage`): copy, or open a filled text or email |
| Full permit history and inspection notes, saved as a PDF | `/house/history` (paid; included in the $49) |
| Permit alerts whenever the city updates | `/watch`, `check-permit-watches` every 3 hours |

**Left off on purpose:** comparing several bids side by side (backlogged: uploaded bids don't reach `/account/proposals/compare` yet, and the "Compare with other bids" link points to `/proposal/compare`), "line by line", "we negotiate", a promised saving, and real-sounding business names.

**Still to line up:** what the $49 checkout on `/find` sells (`OFFER` in `_shared/concierge.ts`, the receipt email) still describes the calls a person makes. Until that changes, the homepage's list is true but not the whole of it.

Design values held: white canvas, charcoal type, hairline cards, one typeface, colour only on facts (green for signed off, amber for the thing to ask). Two exceptions on purpose, written into `docs/design-values.md`: the headline (30–40px) and the $49 (40px). The concept's dark band, cream wash and amber italic headline are left out; they're decoration, and our trust comes from looking like a reference, not an ad.

On a phone, a "Start with my project" bar appears at the bottom once the hero button scrolls off. It steps aside at the price box, which has its own button (`from: "price"`). It's measured on scroll, so a fast fling to the bottom can't leave it stuck up.

## Why it changed (tester, Dec 2026)

A homeowner in her 50s, remodeling, couldn't tell what the old page was for. What she said, and what we did:

| She said | Now |
|---|---|
| "I don't see what I want immediately, am I in the right place?" | The headline names the job (hiring, not finding) and the button says what happens next. |
| "Day 41, I don't understand it." The race read as clutter and as a younger person's page. | The "Day 41" story (`TwoWays`) is gone. No animation to decode. |
| "Find kar lenge. Hire nahi karenge." (People can find 20 names online. Hiring is the problem.) | The page leads with the $49 work: scope, bids, reading every bid, the home's history, the permit watch (`OFFER`). |
| "Before paying, I want to see an example. Like a picture on a menu." | Every step in "What we do for you" has a small picture of what it looks like, labelled as a made-up kitchen (`WhatWeDo`, since replaced by one shortlist example beside the promise). |
| "Your best fit 3, what is that? How do you know my best fit?" | "Who we call, and why them": the three things the ranking actually uses (`crewsForJob`), in plain words, and "Nobody pays to be on your list." |
| "Isn't this going to push big, pricey contractors on me?" | Same section: picked from permit records, not who paid for a spot. |
| The amber number on the bell pulled her eye away from the page. | The unread count is charcoal now. Amber stays for the mark and the one fact that matters. |

## Second pass: fewer words

The founder's read after it shipped: "much better, a bit too wordy and cluttered." So every block is now one line or a picture:

- The hero is the headline, one sentence, the button, and one line on price.
- "What $49 gets you" shows the step titles and their pictures, without the paragraph under each.
- "Who we call" is one sentence instead of three cards.
- The free doors are one row of buttons, without the hints.
- "Your three names are free" read as blurry to a first-time visitor: which names? The hero now says what Haleo does in one sentence (find three who've done work like yours nearby, get their bids, say what's fair and what's wrong in each), and the price line names what's free and what the $49 buys.

## The order

1. The promise, the button, and the price said up front: the three names are free; $49, once, if they want us to take it from there; the refund if nobody comes out.
2. What we do for you (`WhatWeDo`), sticky beside the promise on a laptop. (Replaced in the third pass.)
3. Who we call, and why them.
4. Already have something in hand? Start there, free: a quote, names from neighbors, buying, selling, a home's permits.

## Honesty

- The examples are made up and say so. The 30% deposit flag uses California's home-improvement deposit cap ($1,000 or 10%, whichever is less), which `PremiumStory` already states.
- "Who we call" describes `crewsForJob` exactly: their street first, then anyone still doing the work (a permit in the last three years), then the most permits for this kind of job. Licenses and sign-offs aren't part of the ranking, so the page doesn't say they are.

## Events

`home_start_project {from: "hero" | "who"}`, `home_door_chosen {door}`. The metric to watch: homepage → `/find` starts, and starts → `find_concierge_paid`.

## Navigation, checked

A browser walkthrough (phone and laptop, signed in and out, 166 checks) covers every button on the page, both menus, the logo, links people may have saved (`/?for=look|project|buy|sell`, `/?for=project&street=…&zip=…`, `/find` with no address, a nonsense `for`), and Back, both the browser's and each step's own back pill. What it found and fixed:

- The project step's back pill still said "Fixing up or building out", the old homepage tile nobody can tap any more. It now says "Back". The buying and selling pills use the same words as the buttons they came from ("Buying a home", "Selling a home"): both read `INTENT_COPY.*.answer`.
- A step's back pill now does what the browser's Back does when they came from the homepage. It used to push a new homepage entry, so a browser Back afterwards bounced them into the step again.
- Back to the homepage lands exactly where they tapped, not wherever the browser guesses.

## On a phone, checked

Checked at 320, 375, 390 and 430px wide, with no sideways scroll at any width.

- **One action stays in reach.** Once the hero's "Start with my project" scrolls off, the same button waits at the bottom of the screen. It steps aside when the free doors come into view, so it never competes with them or covers the footer. It is phones only (`lg:hidden`) and is tracked as `home_start_project` with `from: "sticky"`.
- **Examples get the full width.** On a phone, "What $49 gets you" is a flat list, not a card inside a card. Each example sits under its step title instead of beside an indent.
- **No gradients.** The bid's price bar is three flat bands with a marker.
- **Headlines balance** (`text-balance`), so no line ends on a single word.
- **Footer links wrap whole**, never mid-phrase.

## Ninth pass: say each thing once

- **No picture beside the hero.** The made-up verdict sat next to the button and again as step 3 of How it works. It now lives only in How it works, where it's part of the story. The hero is the promise, one button, the price and whose side we're on.
- **Why Haleo, shown rather than claimed.** The comparison table (Haleo / a chatbot / lead sites) became the same made-up bid in two cards: what ChatGPT or Claude can tell you from the pages you paste, and what Haleo adds from the public records behind them (the license board's workers' comp date, the contractor's expired permits, your home's permits), each with its source. Then the line to tell a friend.
- **No "chatbot".** We name the LLMs people already use: ChatGPT and Claude.
- **The FAQ only answers what the page hasn't.** Gone: "Can't I just ask a chatbot?" (Why Haleo), "Do contractors pay to be on my list?" (the hero's side line), "Can I see the shortlist before I pay?" (the hero's price line), and the trust line under the heading.

## Eleventh pass: say what it is, then one thing to do

The page showed a lot and still didn't say what Haleo is. Now it tells you first, gives you one thing to do, and lets the rest wait until you want it.

1. **What it is, then the address box.** "Know what's true about your house. Before you fix, buy or hire." One line under it says what Haleo actually does: it reads the city's permit records on your home and on anyone you'd hire. Then "Start with your address" and the box, which is the only action on the first screen. The price is said once, in small print: "Free to look. The full history is $4.99." The "Planning a project?" link next to the box is gone, so there's no second offer beside the first.
2. **What you'll see.** Three plain lines and a made-up history: three rows, then "11 more permits, back to 1958, are in your PDF." That matches the hero house's 14 permits. "Try it with your address" goes back up to the box and focuses it. There's no second form.
3. **Guessing vs knowing.** Unchanged.
4. **"And when there's work to do. Open the one you need."** One list with four rows: hiring for a project ($49), a quote you're not sure about, names from a neighbor, and a permit in progress (all free). The free rows are links. The $49 row opens in place and shows the kitchen story and the $49 card, so nobody reads about $49 until they ask. Opening it is logged as `home_door_chosen` (door `project`).
5. **The new kid, then fair questions.** Unchanged.

The phone's sticky "Read my home's story" bar now steps aside when the list comes into view, so it never sits on top of the $49 card's own button. The phone page at 375px went from 6,592px to 5,717px.

Metric this should move: `home_history_started` from the hero (from `hero` or `history`) per homepage visit. `home_start_project` now fires only with `from: "later"`.

## Twelfth pass: the founder's copy, organized

The page now uses the founder's own words, in this order (`homeCopy.ts`: HERO, STORY, PLACE, DECIDE, CLOSE; sections in `HomeSections.tsx`):

1. **Hero.**
   - Headline: "Know what's true about your house. Before you fix, buy or hire."
   - Two short paragraphs:
     - The records exist.
     - Haleo reads them for your home and your contractors, in plain English.
   - One bold line: "Less digging through city websites. More clarity before making big decisions."
   - Then the address box, with the button "Explore your home's records". It's still the only action on the first screen.
2. **"Your house has a history. Know what it says."**
   - The three questions they're holding, why it's hard, and "That's where Haleo comes in."
   - Beside it, the made-up history preview and the full sample.
3. **"One place to understand what the records say."** Three cards: your home, your contractors, plain-English explanations.
4. **"Before the next big decision, get the facts."** Three doors:
   - Buying opens the buyer's address step (`/?for=buy`).
   - Fixing goes to `/house`.
   - Hiring goes to `/shortlist`.
   - Event: `home_door_chosen`.
5. **The close, a dark band.**
   - "A little more clarity can go a long way." then "Know before you commit."
   - The same button, back to the address box.
   - The phone's sticky bar steps aside here.

Gone from the homepage, still in git history and in `homeCopy.ts` where other tests read them:
- Guessing vs knowing
- The "work to do" list with the $49 project story
- The new-kid promises
- The FAQ

The $49 project is still at `/?for=project` and from "Hire a contractor" in the header.

### The next step (pricing, from the founder's mocks)

Between "Before the next big decision" and the close: "And when there's work to do". One card for hiring ($49 once, seven things it covers, "Help me hire" with the refund line), then "Not hiring yet?" with two single pieces: checking a permit (Free, /watch) and the home's full history (the catalog price, /house). Under it: "No sponsors. Contractors can't pay to be on your list." Prices come from the catalog only; the mock's $19 for a permit check isn't a product, so the row says Free. Copy: `NEXT` in `src/lib/homeCopy.ts`. Events: `home_door_chosen` with door `hire`, `watch` or `history`. Metric: homepage → `/?for=project` starts.

## Thirteenth pass: come for your home's history, stay for the decisions

The strategy: lead with curiosity about the house, earn trust with a free briefing that stands on its own, then ask what they're up to and show only what fits. Five stages, across the whole app:

1. **Discover** (homepage hero): "There's more to your home than meets the eye." One address box.
2. **Understand** (`/house` briefing): what stands out, what it means, what to do next, what's on record.
   - Each layer is labelled: Public record or Our read.
   - The full history ($4.99) is the supporting evidence, under the briefing.
3. **Identify intent** (`/house`, after the briefing): "What brings you here today?" The choices are just curious, repairs or a remodel, choosing a contractor, and buying or selling. The record suggests; the person confirms. Skipped when they already said (buyer or seller from the homepage).
4. **Act:** each answer opens the page made for it.
   - Project flow
   - `/shortlist`
   - `/house?as=buyer` or `as=seller`
   - The house card
5. **Return and share** (`/house`): "Who else should see this?" shares the briefing as text with its link. A neighbor gets the lookup for their own house. The link carries the address and the public record, nothing about the person.

The homepage, eight sections, one job each:
1. Hero: curiosity, and the address box.
2. Your house has been keeping notes: what a home's history usually holds.
3. A sample briefing: a made-up house in the real format.
4. What you can find out: your house, the people you hire, in words you'd use.
5. Whatever you're up to: buying, fixing, hiring, just curious.
6. The price, below the demo: $49 to hire, then the $19 permit check and the $4.99 history.
7. Fair questions: free, sources, incomplete records, no ratings, no paid placement.
8. Come for your home's history, and the address box again.

Voice: a friend who happens to know permits. Specific, warm, honest about limits.
- "Worth a closer look", never "to deal with".
- "Doesn't mean the work was bad. It means the record doesn't show the last inspection."

Events:
- `house_intent_chosen` (curious, fix, hire, buyer, seller)
- `house_briefing_shared`
- `house_shared` (the neighbor link)
- `home_faq_opened`
- `home_door_chosen` (now includes curious)

Funnel to watch, from the strategy:
- landing → lookup (`home_history_started`)
- lookup → intent (`house_intent_chosen`)
- intent → feature
- shares → new lookups

The one to test first: share to new lookup.

## Fourteenth pass: the contractor side

The page told the house's story and skipped the other half: the same permits tell you about the people you hire. Section 4 (`Place`, three icon cards) is replaced by `Hire` (`HIRE` in `homeCopy.ts`):

- **The claim:** "Anyone can collect five stars. A permit record is harder to fake." Every permit names who did the work, so the records about your house are also records about whoever's bidding on it.
- **The picture:** one permit the way the city files it (made-up names, labelled), with the contractor line lit: "The line most people skip. We read it on every permit, and follow it across the city."
- **Three things we do with that line today, each with a mock in the real format:**
  - Find who's done your job nearby (the project flow into Discovery).
  - Check the names you already have (`/shortlist`, the contractor's city record).
  - Read their bid against the record (`/roast`: whether permits are mentioned, the contractor's San José permits, a price range from permit values).
- **One quiet line for contractors:** "Are you a contractor? Know the job before you make the trip." It links to `/pro`.

Other changes:
- `DECIDE` drops its hiring door, since `Hire` now carries it, and becomes "Whatever else you're up to," with three doors.
- The hero's bold line is now just "Straight from the city's own records." "No guesses, no ratings" didn't belong there.
- Events: `home_door_chosen` with `find`, `hire`, `bid` or `pro`. These measure how many visitors go from the homepage into hiring.

## Fifteenth pass: KISS

The founder's call: the page said the same thing several times ("What you get back", "When you're hiring") and asked for too many decisions. Now it has two screens and one action on each.

1. **Hero.** "Meet your permit pal. We read the city's files so you don't have to." Below that: every permit and inspection on your house, in plain words. Then the address box ("Show me my house"), and the fine line "Free to look. The full history is $4.99." with "Peek at a sample", which opens the sample history in a new tab. The house photo with its pinned notes stays as the picture.
2. **The next step.** This is the founder's Perplexity pricing mock as built:
   - $49 for all of it;
   - seven things it covers;
   - "Help me hire";
   - the refund line;
   - "Not hiring yet?" with the $19 permit check and the $4.99 history;
   - the no-sponsors promise.
3. **Fair questions,** folded away.

Removed from the page:
- Reveals, the sample Briefing, Hire, Decide and the closing band. Their copy objects stay in `homeCopy.ts` for the tests and for /house; the components are gone.
- The mobile sticky button now steps aside once the project section scrolls in, so each screen has one action.

The brand line is now "Permit Pal" (`BRAND.role`), short, alliterative and friendly. "Sidekick" is retired.

Voice pass on the project card:
- "All the digging that eats your evenings, done for you in minutes."
- "Snap what you want done."
- "The clauses that bite, flagged, with the words to push back."

## Sixteenth pass: the black box

The page now follows a reference build the founder liked for its voice and craft, ported with honesty fixes. Code: `src/components/home/Landing.tsx` (with `landing.css`, scoped under `.hl`), words in `src/lib/landingCopy.ts` (tested by `landingCopy.test.ts`), the sample at `/sample-briefing` (`src/pages/SampleBriefing.tsx`).

Sections, top to bottom: header (anchors and Sign in), hero (address box), marquee, how it works (one card, three steps, each with its action: the address box in step 1, the sample link in step 2), the $4.99 offer (sage band and receipt), the $49 kit (plus the $19 permit check and the $4.99 history on the side), fair questions, the closing ask, footer. On a phone a dock ("Get it — $4.99") rises once the hero is gone and steps aside while the offer or the closing ask is on screen.

Three calls to action: **Read my house** (the address box, top and bottom), **Get it — $4.99** (dock; the offer's own button is "Get my home's story · $4.99" and takes you back to the address box), **Help me hire** (the project flow, `?for=project`).

What we changed from the reference, and why:
- No in-page demo under the hero. People tap out to the sample; showing it twice is noise.
- No "Meet your Permit Pilot" band. The pilot is already in every eyebrow.
- No money-back lines anywhere ($4.99 or $49).
- "Nobody but you pays us" and "Who's paying you? No. You are" are gone: contractors can pay to unlock leads. What they can't buy is a place on your list, and that's what we say.
- "Licenses, lawsuits, the works" became "License, bond, workers' comp, the works": we don't check lawsuits.
- "Line by line" became "Checked against the record".
- "No records? A clean bill of health" became "that's the story, and it's worth knowing": no record isn't a clean house.
- The sample is labelled as a made-up house, its reroof line makes no code claim, and the receipt and marquee agree with it (reroof 2011, two flags).
- Nothing is called free.

Events: `home_history_started` (from hero, how, closing, offer, dock), `home_sample_opened` (from how, hero, closing), `home_door_chosen` (hire, permit, history), `home_faq_opened`. The metric this should move: homepage visits that start a home history, and of those, paid black boxes.
