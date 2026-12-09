# Find the three who fit (`/find`)

The homeowner's main path. The goal is fast, real value: contractor names and a sent quote request. After that, they uncover the deeper value, their home's history, and that's where the payment wall sits. One decision per screen. Nothing on any screen that pulls focus from the next step.

## The flow

### 1. The ask (`/?for=project`)
The homepage answer step for a project. It reads like Haleo talking: "Got a project in mind?"

- **Primary, highlighted: "Find me contractors who fit".** Their vision, written as they answer. A sentence sits at the top of the card and writes itself as they answer, one question at a time:
  1. "Which part of your home?" Six tiles, biggest scope first (Whole home, Kitchen, Bathroom, ADU or addition, Garage conversion, Roof). Under them, quieter: "Or just one part of it", a row of trade chips (Flooring, Cabinets & counters, Painting, Plumbing, Electrical, Heating & cooling, Windows & doors, Landscaping, Fence or deck, Something else).
  2. The job's own question ("How do you want it to feel?", "What should it become?"). They tap any chips that fit, up to three ("brighter and easier to cook in", `&vibe=bright,cook`), then Next. Or they answer "In my own words", which types straight into the sentence ("I'd love my kitchen to feel like the heart of the house"). It can be skipped.
  3. "Where's home?" Street and ZIP, written into the sentence as they type ("It's at 123 Sample St, 95124").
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
One screen, in the order a friend would say it: here they are, want us to handle it, here's what that changes, and a couple of things worth knowing before you call.

- **Good news first.** "Found them. *The three who fit your kitchen remodel.*" (`scopeLabel`), their own words in quotes, then "We read every permit in 95124 and found who's done work like yours." While the ZIP is still loading it reads "The three who fit…", never "Found them".
- **The names, folded.** Ranked by `crewsForJob`, explained by `crewFit`: their street, then crews doing this job lately, then the most permits for it, with city sign-offs. Each card (`CrewCard fold`) is the name (tap it for their record), one line of facts (`crewGlance`: "1 kitchen permit in 95124 · latest Nov 2026"), and a pill with the five marks and a count ("3 line up · 2 to ask", `checkTally`). The pill opens the same five questions as before (`FIT_QUESTION`, `crewChecks`): done this job, near you, active lately, inspections, license; ✓, dot, amber or ? (not checked, never "fine"). Logs `find_crew_checks_opened`. The first card leads under "Start here" with `leadLine`. A crew that worked on this very home keeps its highlight. Three cards fit on one phone screen.
- "How we ranked them" (`rankSteps`, logs `how_ranked_opened`) and "See N more" sit under the list.
- **The offer, once, right under the names** (`TakeItFromHere`): "You've got your three. *Now let us do the chasing.*" One line on why ("The calls, the visits, the bids that never quite line up: this is the part that eats your evenings."), the five things we do in the order they happen (`OFFER`, the same words as the email after paying; the history line in this home's own numbers), "$49 once, for all of it", the refund promise, and one button: **"Yes, take it from here · $49"**. Under it: "You still choose who to hire. Rather call them yourself? Tap a name, that's free." Logs `find_offer_viewed`, and `find_offer_clicked` with `where: inline | sticky`.
- The sticky bottom button is the same button, and appears only once they've scrolled past the offer, so there's never two on screen.
- **The story, in two acts** (`PremiumStory acts`), under "Two neighbors, the same remodel". While it shows the finding: "This part's done. Mike's still reading 40 replies. You got your three in seconds." From the next step on: "You've got your three. Now what? Here's how the rest goes, with us and without." The illustration itself is unchanged.
- **Since you're here** (`BeforeYouCall`), last: "Worth knowing *before you call.*" Two tiles, each a figure, a few words and one thing to do. Timeline: "~5 months / for ADU and addition permits in 95124 to get approved / The clock starts when they file. Ask each one when that'd be." (`timelineLine().stat`, Our read with the sample size). The home's record: "2 of 14 / permits on your home matter for your ADU or addition / See which ones" (`recordStat`, Public record), which opens the findings under the tiles (`find_record_opened`). One tile goes full width when the other has nothing to say.
  - How long permits like theirs take here (`PermitTimeline variant="item"`, `timelineLine`), labelled **Our read**, with how we counted. Logs `find_timeline_shown`.
  - What their own home's record means for this job (`RecordFinding optIn plain`): "We dug through all 14 permits on your home, back to 1960. *Two of them matter for your kitchen remodel.*", opened if they want it, each line led by **Public record** or **Our read**. Logs `find_record_opened`.
  The section stays hidden until there's at least one thing to say.
- A few rooms or a whole home rank across every kind of work named (`Job.kinds`); a trade ranks by its own permits.
- **Trades the city rarely permits** (`permitNote`). Flooring, cabinets and painting: "Three remodelers near you, for your flooring", with the plain note. Landscaping and fences: no list at all, and one way forward (`/shortlist`).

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
- **The sample** ("See a sample home's history", beside the address box) opens `/house/history/sample`: a made-up home (`src/lib/sampleHistory.ts`: invented names marked "(sample)", invented permit numbers, documents named but not linked), drawn by the same `HistoryRows` as a real history. It says it's a sample at the top and in the footer, points to the one thing it turns up (the 2016 reroof that never got its final), and ends with "Look up your home". No real address is ever used as the example. Events: `house_history_sample_opened`, `house_history_sample_cta`.
- At the end of the history, **"Planning work on this home?"** (`PlanWork`, not for sellers, not in the PDF): "Every contractor has a record like this one. *We read theirs, too.*" If this home has permits without a final sign-off, one line from its own record ("Two permits here don't have a final sign-off yet (1998, 2004). Mention them at the first visit…", `src/lib/planWork.ts`). One button, "Find contractors for this home", and under it "Free. You won't type this address again." Logs `history_project_clicked`.

### Don't ask twice (context carry-over)

What someone has told us, or what we've already read, carries into the next step. The industry names for it: progressive profiling and "don't ask twice" (NN/g: don't make people re-enter information the system already has). Here it means the address:

- `/house/history`, the buyer/owner next steps there, and Back from `/find` all open the project questions with `projectAskUrl(street, zip)`, i.e. `/?for=project&street=…&zip=…`.
- `ProjectAsk` then says so: "Planning work on 123 Sample St? Let's find the three who fit." and "We already have the address and its permit history. Just tell us about the work." The sentence already ends "It's at 123 Sample St, 95124." (tap to change it).
- Two questions, not three: the last answer about the work goes straight to `/find`, and its button says where: "Show me the three who fit". `find_started` carries `address: carried | typed`, so we can see how often this path is used.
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

## Who counts as a remodeler (data quality)

A homeowner asking for a kitchen saw a solar company (Tesla Energy Operations) among the remodelers. Its record: 67 permits, 58 of them solar and batteries, a few EV chargers, and one permit whose only description was its address plus the city's subtype "Single-Family — Additions/Alterations". The city files nearly any work on a house under that subtype (solar, foundation repair, a new meter), and we read the word "alteration" in it as a remodel. That one permit put a solar installer in the remodel fill.

Fixed in three places:
- **What a permit is** (`supabase/functions/_shared/workKind.ts`, shared by the app and the permit import): the catch-all subtype alone never makes a permit a remodel or an addition. A description that says it does ("wall removal", "add/alt", "reconfigure interior", "remodel") still counts. Battery and solar shorthand (`pvsf`, `ess`) reads as solar, `evcs` as an EV charger, split systems as heating and cooling, meters as electrical.
- **Installers never fill a builder list** (`isInstaller` in `projectCrews.ts`): five or more permits, 80% or more of them equipment (solar, chargers, HVAC, water heaters, pools, plumbing, electrical). They still show for the work they do.
- **The directory's "specialty"** is the kind of work most of a contractor's permits are for (a third or more), else "General" (`specialtyOf`). The import used to label anyone with a single matching permit, so the same solar company read as "Additions". Migration `20261209120000_contractor_specialty.sql` recomputes every contractor's specialty from their permits on file (Tesla: Solar).
