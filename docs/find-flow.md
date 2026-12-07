# Find the three who fit (`/find`)

The homeowner's main path. The goal is fast, real value: contractor names and a sent quote request. After that, they uncover the deeper value, their home's history, and that's where the payment wall sits. One decision per screen. Nothing on any screen that pulls focus from the next step.

## The flow

### 1. The ask (`/?for=project`)
The homepage answer step for a project. It reads like Haleo talking: "Got a project in mind?"

- **Primary, highlighted: "Find me contractors who fit".** Their vision, written as they answer. A sentence sits at the top of the card and writes itself as they answer, one question at a time:
  1. "Which part of your home?" Six tiles, biggest scope first (Whole home, Kitchen, Bathroom, ADU or addition, Garage conversion, Roof). Under them, quieter: "Or just one part of it", a row of trade chips (Flooring, Cabinets & counters, Painting, Plumbing, Electrical, Heating & cooling, Windows & doors, Landscaping, Fence or deck, Something else).
  2. The job's own question ("How do you want it to feel?", "What should it become?"). They tap any chips that fit, up to three ("brighter and easier to cook in", `&vibe=bright,cook`), then Next. Or they answer "In my own words", which types straight into the sentence ("I'd love my kitchen to feel like the heart of the house"). It can be skipped.
  3. "Where's home?" Street and ZIP, written into the sentence as they type ("It's at 5343 Lenora Ave, 95124").
  - **More than one room.** Right under a room's feelings (before the address, never after) sits "Doing more rooms too? + Bathroom + Living room + Bedroom". One tap adds a room and asks just "And the bathroom?", with the room before's goal as the first chip ("brighter, too"). The sentence grows without repeating itself: "I'd love my kitchen to feel more open, my bathroom like a spa, and my bedroom too." Each added room has an ×. Up to three rooms; then "More than that? Make it the whole home".
  - **A whole home**: "I'd love my whole home redone, [down to the studs / with a new layout / room by room / ready to sell]".
  - **One trade**: "I just need [new flooring] in [the living areas]", "I just need [a plumber] for [a leak]". Trades, ADUs, garages and roofs don't combine with rooms.
  - The vocabulary for all of it lives in `src/lib/projectScope.ts` (`PARTS`): each part's sentence, the permit kinds that show who does it, and how it lands in the brief. Extra rooms travel as `&also=bathroom:spa` (or `&also=bedroom:~their words`); a single job's link is unchanged.
  - The waiting blank shows real answers coming and going in light grey, with a blinking amber caret ("I'd love my kitchen|", then "bathroom", then "whole home"; on the next step that room's own goals). The sentence reads whole from the first second and it's plain a word of theirs goes there: no separate "fill the blank" note to find. Once they answer, their word turns charcoal with an amber underline (theirs, tap to change). Reduced motion holds the first example.
  - Any word in the sentence can be tapped to change it. On a computer, hovering an answer previews it in the sentence. Three small dots show where they are.
  - CTA: **"Show me contractors who best fit my project"**.
  - Their own words travel as `?words=` (tidied, at most 80 characters, `ownWords`). They go into the brief's vision line and the "said" line on the results.
- **Secondary: "I already have someone in mind".** This opens the older menu:
  - paste a WhatsApp, Nextdoor or Reddit thread (`/shortlist`);
  - or look up one contractor by name (`/shortlist?name=…`).
- No sample home on this step.

### 2. The three (`/find?street&zip&job&vibe`)
- Ranked by `crewsForJob`, explained by `crewFit`. This is the same smart matching as the house page: their street, then crews doing this job lately, then the most permits for it, with city sign-offs.
- No house card, story or history block, and no job chips. The job was picked in the sentence.
- The headline names the project: "The three who fit *your whole-home remodel.*", "your kitchen and bathroom remodel", "your plumbing job", "your new roof" (`scopeLabel`). The brief and the request use the same name.
- **Under the list, two things we found reading the records.** The names come first and keep the focus; these follow, each leading with its label.
  - **How long permits take here** (`PermitTimeline variant="card"`, `timelineLine` in `permitTimeline.ts`), a card labelled **Our read**, "Before you call any of them": "In 95124, 6 in 10 kitchen permits were approved the day they were applied for. The ones that went through plan review took about 8 weeks." Then what to do with it, like a friend would say it ("Ask each contractor which kind yours will be. If it needs plan review, ask when they'd file, because the wait starts then."), and how we know ("We counted this ourselves, from the city's application and approval dates on 41 recent permits…"). Logs `find_timeline_shown`.
  - **What your own home's record means for this job** (`RecordFinding optIn`, `headsUps` and `recordHook` in `crewFit.ts`), one closed row that shows the digging: "We dug through all 14 permits on your home, back to 1978. *One of them matters for your kitchen remodel.*" "Read what we found" opens up to two findings, each line led by its badge: **Public record** for the fact, **Our read** for why it matters. Nothing about their request here: contractors only hear from us once they've paid. Logs `find_record_opened`. The house page keeps the open card (with "We'll put this in your request").
- **Every card asks the same five questions**, the shortlist's own (`FIT_QUESTION` in `jobFit.ts`, `crewChecks` in `crewFit.ts`): Have they done this kind of job? Do they work near you? Are they active lately? Does their work pass inspection? Is their license active? Each answer is a count or a date from the city, marked ✓ (lines up), a dot (neutral), amber (worth asking), or ? (not checked). Sign-offs are asked for the top three. The license comes from the state board's list, by the contractor's own number or a business-name match ("Active, for general building and plumbing. #1041837, matched by business name."); see `docs/cslb-licenses.md`. A crew that worked on this very home gets a highlight above the list. No score.
- **"How we ranked them"** (closed until tapped, `rankSteps`): the real order (your street; for several rooms, who has done more of them; still doing this work; most permits for it in your ZIP), then what's left to them: check the city's sign-offs and ask for a license number and proof of insurance. "We count permits; we don't review or endorse anyone." Logs `how_ranked_opened`.
- A few rooms or a whole home rank across every kind of work named (`Job.kinds`): crews who've done all of them first, and the card counts each ("2 kitchen and 1 bathroom permit in 95124").
- A trade ranks by its own permits (plumbing and water heater, electrical and EV/panel, heating and cooling, windows and doors).
- **Trades the city rarely permits** (`permitNote`). Flooring, cabinets and painting: "Three remodelers near you, for your flooring", with the plain note that no record shows who specializes in it, and "ask each one whether they'd take on just the flooring". Landscaping and fences: no list at all ("We'd rather show you no one than guess"), and one way forward: paste the names you have and we read each one's city record (`/shortlist`).
- **The story, then the offer.** `PremiumStory` (Mike asks around; John hands Haleo the rest; every stage is a small copy of the real screen), then **We take it from here** (`TakeItFromHere`): "$49 · San José homes", "We found your three in seconds. *Let us take the weeks that come next.*", what eats the weeks, then five numbered lines in the order they happen (we write your scope, we get the bids in, we read every bid as it lands, your home's full history in this home's own numbers, we watch your permit), why it's San José only (`ONLY_HERE`: it runs on the city's own records), "$49 once, for all of it. The history alone is $19.", the refund promise and "You still choose who to hire." Words from `OFFER`, `ONLY_HERE` and `CONCIERGE` in `_shared/concierge.ts`; docs/concierge.md. Logs `find_offer_viewed`.
- Sticky: **"Take it off my hands · $49"** (logs `find_offer_clicked`). Under it: "Or tap a name to call them yourself. That part's free." The names never cost anything.

### 3. Two quick things (a slideout over the three)
- "How big is the space?": size chips, one row per room (a whole home or painting asks the house's size). A plumber, cabinets or windows skip it, and the sheet says "One quick thing". Each room's size goes into the brief ("Kitchen: Medium, 100–200 sq ft · Bathroom: Small, under 40 sq ft").
- "When do you want to start?": timing chips.
- Every option is one tap and "Not sure" is always there. Continue.

### 4. Sharper quotes (one screen, everything in place)
- "Add a few photos, get sharper quotes." Optional.
- A project that spans rooms gets one photo area per room ("Add photos of the kitchen", "Add photos of the bathroom"). Each photo keeps its room (`MediaAsset.room`), and the brief says which is which ("Photos: 2 of the kitchen, 1 of the bathroom", `photoRooms.ts`).
- Haleo's read appears in place as soon as the photos land: a headline, what it noticed, and one-tap questions.
- "Anything you'd like fixed?": chips for the room, plus their own words. Optional.
- No scope, budget or timing questions here; step 3 already covered them.

The button reads **Continue**, whether or not they added anything.

### 5. Your request (preview)
- No re-matching. The contractors are the three they picked.
- The project brief preview, exactly as each contractor will receive it.
- The line from the home's city record stands out in the email under "Good to know before you quote", with "From the city's permit record for this home." under it.
- "We take this to …". "Open your full brief" is a quiet secondary link.
- The size reads in the terms they picked: a roof is "Medium home, 1,200–2,000 sq ft" (`sizeLine`).
- If Haleo doesn't know how to reach them: "Where should we reach you?", a name and a phone or email.
- "When could they come see it?" (optional): weekday mornings, afternoons, evenings, weekends. Goes into the brief and the call script.
- CTA: **"Pay $49, we take it from here"**, with "Secure checkout by Stripe." and the promise under it. It saves the request (`sendBrief` with `notify: false`, so nothing reaches a contractor yet; logs `find_request_sent`), then opens Stripe Checkout (`billing-checkout`, kind `project`). Backing out of Stripe returns here, and trying again reuses the same request.

### 6. Back from paying
- "Thank you. *We've got it from here.*", the three names, "We call each of them within one business day and set up site visits. You'll hear from us as visits get booked and bids come in, at …".
- "Your home's history is ready": one tap to `/house/history`, unlocked by the payment.
- The webhook opens the request in `/admin/reach-out`, emails the team and the homeowner (docs/concierge.md). The page logs `find_concierge_paid`.

### 7. Then, the home's history (the payment wall)
- "Have you tried getting it from the city?" says plainly that the records are public and well kept, just filed permit by permit (this home's counts), and that here every permit, inspection note and city document comes down in one click. Never knocks the city.
- On `/find` the history now comes with the $49; this wall stays on `/house` and `/house/history`.
- It is built from this home's own counts, e.g. "17 permits · 4 inspections · 36 city documents, back to 1960", with a peek at a few rows.
- It leads with the home's own numbers ("17 permits. 4 inspection notes. *One click.*") and crosses out doing it yourself: searching the portal permit by permit, opening each permit for its inspection notes, downloading each scan.
- One button: "Get all of it in one PDF · $19". Signing in comes first, because checkout needs a real account.
- What they get is `/house/history`: every permit and inspection note, with a link to each city document, downloadable as one PDF. It is locked behind `has_home_access`.
- The house page's project view shows only the contractors.

## The house page (`/house`) for owners, buyers and sellers
Two things, in one column:
1. The takeaway card (`HouseCard`), free: the verdict, four permits and the ground. Sharing is one small link under it.
2. The same wall (`HistoryUnlock`, `from: "house"`). A buyer's copy adds "what to ask the seller"; a seller's adds "what to close out before you list". Those steps appear on `/house/history?as=…` once it's paid. If they already own it, the wall becomes "It's yours. Open it."

The certificate, the story tiles, the permit and lot sheets and the project chips are gone from this page. The whole history lives in one place, `/house/history`. The loops (another house, a neighbor) are one quiet line at the bottom.

## Honesty rules this flow keeps
- Every count and date comes from the city's records. Nothing is a rating, and Haleo doesn't vet or rank anyone.
- No house numbers are shown for other homes; streets only.
- The note to the contractor says what their records show: "kitchen or bathroom work", never "flooring work" (no permit shows flooring).
- The read is labelled as our read. A heads-up from the home's record goes to the contractor in the request, in plain words.

## Measuring it (`src/lib/analytics.ts`)

| Event | What it measures |
| :--- | :--- |
| `find_started` | Sentence completed: job, vibe, rooms |
| `find_room_added` | A second or third room added to the sentence |
| `find_whole_home_chosen` | "Make it the whole home" after three rooms |
| `find_no_permit_trade` | A trade with no permits to match on (landscaping, fence): no list shown |
| `find_crews_viewed` | Results shown |
| `find_finding_shown` | The finding from their home's record shown, by id (solar, panel, roof, open) |
| `how_ranked_opened` | "How we ranked them" opened, on /find or the house page |
| `find_details_done` | Slideout completed: size, timing |
| `find_photos_added` | Photos added |
| `find_preview_viewed` | Preview reached |
| `find_request_sent` | Quote request sent; also logs `contractor_invited` |
| `find_history_peek_clicked` | "See it all" under the record line in the preview |
| `find_history_offer_viewed` | Paywall seen; `from` is find, house or history, `as` is buyer or seller |
| `find_history_unlock_clicked` | Pay clicked; then `checkout_started` |
| `find_someone_in_mind` | Took the "someone in mind" path: thread or name |

The funnel is `find_started` → `find_request_sent` → `find_history_unlock_clicked`. The second step is quote requests sent; the last is willingness to pay.

Logic: `src/lib/findFlow.ts` and `src/lib/projectScope.ts` (tested). Page: `src/pages/Find.tsx`. Send: `src/lib/sendBrief.ts`, shared with `/contractors`.
