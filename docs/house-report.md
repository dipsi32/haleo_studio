# What's on file for your house? (`/house`)

A free lookup: an address in, the home's public record out, read for the person holding it.

**One door.** Before an address is in, `/house` shows the same address step as the homepage (`components/home/AddressStep.tsx`): "Every home has a story. Read yours.", with the history sample beside it. The homepage's "Just curious? Look it up" goes straight to `/house`, and old `/?for=look` links redirect there. A buyer or seller who lands on `/house?as=…` gets their own words; `?wrap=1` keeps its own.

## The shape of the report

1. **Who's reading.** *I live here* · *Planning a project* · *Buying or selling*. The facts are the same; the next steps change. The choice rides in the link (`?for=owner|project|deal`), so a report an agent sends opens the way they read it.
2. **Verdict first.** One line that leads with the answer ("Clean on paper." / "One thing to close out." / "In good order, with one thing to know."), a stamp that never claims more than was checked, and three vitals: permits, ground, latest work.
3. **What to do next.** Up to three steps, each with the reason and a one-tap action: a text to the contractor asking when the final inspection is booked, a note for the other side of a sale, the official hazard map, the contractor's own record, or the project flow with the address filled in.
4. **What the city has on file.** A timeline in plain words. Inspections passed along the way are shown, and an expired permit says "but no final".
5. **Worth knowing.** Each fact with its source badge (Public record / Our read). Any hazard map we couldn't check is named, with a link to check it yourself.
6. **Pass it on.** Send this report (carries the address, and says so), copy it in plain words (listing packet, email), check another address ("Touring a house this weekend?"), or share the tool with a neighbor (never the address).

## Honesty rules

- "Clean" only when every check ran. Hazard maps not checked → "So far, so good", never clean.
- FEMA zone D is "unrated", never "outside flood zones".
- San José's open feed drops finished permits: an empty record reads "No current permits", with the archive (sjpermits.org) linked.
- No code rules or prices. Hazard consequences are worded as questions to ask.

## Data

`useHomeData` loads hazard signals, parcel permit history and inspection sign-offs. Saved copies are trusted only per `homeData.ts`: an empty permit answer for a day, hazards only when all three checks ran. The reading is `houseReport.ts` (tested).

## Events

`house_lookup`, `house_reader`, `house_action` (step id), `house_report_shared`, `house_summary_copied`, `house_shared` (tool to a neighbor), `house_next` (project / contractor / another).
The loops to watch: reports sent (homeowner → partner/agent), "another address" (curiosity), contractor checks from a house (homeowner → contractor), project starts with the address known.

## The house card

`components/house/HouseCard.tsx`, built by `lib/houseCard.ts` (tested). One 1080×1350 image (4:5, right for Messages, Nextdoor and Instagram):

- the address (or just the street, with "Hide my house number"), the verdict, the three vitals,
- the one fact worth knowing, most important first: an unfinished permit, then a hazard zone, then sign-offs on work underway, then the street,
- the date and the sources,
- the way back: "What's on file for *your* house? Look yours up free", with the link and a QR code to `/house?ref=card` (the tool, never this address).

What's on screen is what's saved: the image is taken from the card itself, with its fonts inlined so it looks the same on every phone. **Share the card** sends the image with a link through the phone's share sheet (or downloads it where sharing files isn't supported); **Download** saves it.

Events: `house_card_shared` (via share_sheet / download), `house_card_downloaded`, both with `hidden_number`. Arrivals from cards land with `ref=card`.

### The card's way back (homeowner → homeowner)

The card is built to be forwarded, so its last block is the friend's turn, not ours: "Your home has a file too. *What's in it?*" over three blank chips (? permits · ? signed off · ? zones), with "Free, one minute" and a QR. This home's numbers are filled in above; theirs are blanks. That gap is the reason to tap.

- **The link carries the teaser** (`src/lib/cardArrival.ts`): `/house?ref=card&on=Sample+St&p=14&y=1960&u=2`. The street name only, never the house number (even when it shows on the card), the permit count, the earliest year and how many lack a final sign-off. `readTeaser` drops anything odd in an edited link.
- **The message is in the sender's voice:** "Just looked up the city's file on 123 Sample St: 14 permits back to 1960, every one signed off. Took a minute, free. What's on file for yours? <link>". It says "every one signed off" only when every one was.
- **The link preview** (`functions/house.ts`) leads with the same line: "A home on Sample St: 14 permits on file, back to 1960. What's on file for yours?"
- **The friend lands on one thing to do** (`AddressStep arrival`): that line as the headline, what they'll get for their own home, the address box, and "Show me mine". No sample, no price. An old link with no teaser reads "Someone shared a home's city record with you. *What's on file for yours?*"
- Loop events: `house_card_shared` → `house_card_arrived` (`teaser`, `permits`) → `home_door_clicked` with `where: "card"` → `house_lookup`.

## In short (v4): the summary leads

For someone who has never read a permit record, the page now opens with **In short** (`components/house/HouseSummary.tsx`, built by `lib/homeSummary.ts`, tested):

1. **The answer**, display headline with a quieter turn: "One thing *to deal with.*" / "All clear *on paper.*" / "All clear, *with work underway.*" / "No permits *found.*" Then the specific thing in one sentence ("The permit for the 2009 water heater was never signed off by the city.").
2. **The numbers**: permits since the first year, signed off, underway, never signed off.
3. **What to do**, numbered, most urgent first, at most three: get the unfinished one signed off (a buyer: ask the seller), get emails on work underway, check permits with no status or the city's archive, or keep it for when you sell. Each button jumps to the card that does it (`#close-out`, `#keep-posted`, `#share-card`) or opens the city's site.
4. ~~Every permit on file~~ (removed in v5: it repeated the history and confused people).
5. **What "signed off" means**, one line, Our read.

Then the cards it points to: permit alerts, close-out (its headline and the alert card now use the same plain names; the messages to a contractor or seller keep the city's words), the shareable house card, and the $19 history.

Events: `house_summary_step` (which step), `house_summary_permit` (a permit opened, by status).

## v5: one door to the history

The permit list is gone from the page; the permits live in the history. Order for an owner who has it: In short (answer, numbers, steps; a step whose card sits right below drops its "why", since the card says it) → **HistoryDoor** → Keep posted / Close out (only when needed) → the share card, folded (`<details id="share-card">`; the summary's "Share or save it" opens it).

`HistoryDoor` (`src/lib/historyDoor.ts`) shows only what this page doesn't: inspector notes, the city's scans, contractors by name (zeros left out, never "none"), and the oldest thing on file ("It goes back to 1984: an addition."). Headline: "We went through all 6 permits on your home. Here's what's inside." Events: `house_history_door_shown` (view) and `house_history_opened` (tap), so the door's open rate is one ratio; `house_card_opened` for the folded card.

## v6: one card, one big button

The page is two things: **In short** (the answer, then numbered steps) and the **history** (unlock or door). Each step opens its action in place (`HouseSummary` `panels`): "close" opens `CloseOut bare`, "watch" opens `KeepPosted bare`, and "keep" opens the share card. The separate Keep posted / Close out / share cards are gone, and so are the facts grid and the "signed off" explainer. The sub line shows only when no step opens in place, because the step already names the permit. On `/house`, `HistoryUnlock` is compact: "Every permit since 1984, in one report.", three plain-named rows, and the button. It doesn't repeat what's unfinished. The footer keeps the neighbor link and "Share your house card".

## Outside San José (`OutsideSanJose`)

Haleo reads the City of San José's records, so a home outside the city limits gets a plain answer instead of an empty report: "This home is in Campbell. *We're only in San José so far.*", why (their city keeps its own records), and **Save my spot** (an email, plus the city when we don't know it). Each spot is a row in `city_votes` (`source: house_outside`), the same board as `/next`, and the email gets one note when Haleo reaches that city. "Typed it wrong, or it's a San José home? Check the address" reopens the form.

How we know, and we only say "outside" on positive evidence (`_shared/serviceArea.ts`, tested):

- **The ZIP.** San José's own ZIPs go straight through. ZIPs that are never San José (Santa Cruz 95060, Santa Clara 95054, Gilroy 95020...) get the card at once, with the town's name, and nothing is looked up. Anything outside 950/951 too. Split ZIPs (Campbell 95008, Cupertino 95014, Los Gatos 95030/95032, Milpitas 95035, Morgan Hill 95037, Santa Clara 95050/95051, Saratoga 95070, Coyote 95013, Mt Hamilton 95140) wait for the address.
- **The address.** `lookup-address-risk` already places a matched street address for the hazard maps; it now also asks the Census geocoder which city that point is in (`raw_response.place`). Another city: the card. No city at all: unincorporated county land. San José has many county pockets with San José ZIPs, and their permits are filed with the county ("This home is on county land. *Its permits aren't San José's.*").
- An address we couldn't place, or a ZIP-only match, is never turned away. Saved hazard rows from before this are read again once.

Events: `house_outside_shown` (why: zip or place, county, known city), `house_outside_retry`, `city_vote_cast` with `from: house_outside`.

## Hierarchy (no repeats)

1. **The card is the verdict.** (Since v4, In short leads and the card follows the cards it points to.) Pinned on the left on desktop, first on phones: address, verdict, three tiles (this house, the ground, the street), and one line saying what to do about the most important tile. The share actions sit right under it: Share the card, Text it (phones) or Copy as text, Download, Hide my house number.
2. **What to do next**, with the reader switch (I live here / Planning a project / Buying or selling) beside it, because it only changes the steps. Steps never repeat sharing.
3. **The details**, only what the card can't hold: the permit timeline with sign-offs and permit numbers, who your neighbors hire and the latest street jobs, and what each hazard map means with a link to it.
4. **The loops**: a house you're touring, a neighbor who'd want the lookup.

## On a phone (checked on iPhone SE 320px, iPhone 13, Pixel 5)

- The answer is on the first screen: with a result showing, the lookup folds to one line ("Look up another") and the card starts right under the header.
- Share, Text, Save sit in one quiet row under the card; once the card scrolls away, a slim bar keeps "Share card" one tap away.
- Nothing scrolls sideways; every tap target is at least 40px.
- The scroll follows the reader: the answer, what to do, the proof, then the next house and the neighbor.

## Home first, then outward (v3)

- **The card is the home's record**: its permit history (year, what, ✓ signed off / • open / ! no final), who worked on it, the three zones, and the one thing to do before buying or remodeling. 1080×1620 (2:3): a full phone screen.
- **Permit history**: every permit; tap one for its description, issued and final dates, declared value, type, contractor and every inspection. **Open the city's file** copies the permit number and opens the city's public permit search (permits.sanjoseca.gov), where the imaged permit, plans and inspection records live. The city opens records from a search, not a direct link, so the number is handed over.
- **Who worked on this house**: each contractor with their permits here and their wider San José record; tap through to their profile.
- **Around you**: the street (by block), then **Working in {ZIP}**, loaded on request: every contractor with permits in the ZIP, their kinds of work, the streets they've worked on (never house numbers), "Your street" when they've worked on it. `fetch-sj-permits` with `area: true` reads the city by the ZIP itself across all three feeds.
- Events: `house_permit_opened`, `house_permit_file`, `house_crew_opened`, `house_area_opened`, `house_area_crew_opened`.

## The city's own file (city-record)

`supabase/functions/city-record` reads San José's public permit portal
(permits.sanjoseca.gov) for the address: every permit on the lot (not just the
three open-data feeds), each permit's contractor, and the scanned documents
(permit card, plans, inspection notices) as direct PDF links. The portal also
returns owners' and applicants' names and emails; only people whose type is
exactly `Contractor` leave the function, and permit titles that carry a name are
rewritten from the permit's codes (`describe()`).

On the page: the card stays on the left; the right column is the permit list.
Each permit opens to the action to take, its documents (one tap to the PDF),
the permit number (tap to copy), and who did it. Everything else (the lot and
the ground, the street and the area) is a drill-down.

Tapping a contractor opens a short hand-off ("Pulling everything on …") while we
find their record (strict name match; never a near miss), then their profile:
the answer in one line, the job they did on this house, license (state board,
or "Not checked" with a way to check), sign-offs, where they've worked (streets
only), what they do, their latest permits, and questions to ask, ready to copy.

## Growth loops on the house record

All built on one tested module, `src/lib/houseStory.ts`, which reads the same rows the house page shows.

**House Wrapped** (`HouseWrapped.tsx`, link `/wrapped`). A tap-through story:
- the year the house went on the city's books;
- its permit count and busiest decade;
- the big moments;
- the street;
- a persona (labelled "Our read");
- any loose ends.

It ends on a 9:16 card (1080×1920) that carries "What's your house's story?", `haleo.studio/wrapped` and a QR code. Honesty rules:
- The city's file has no build year, so the card says "On the city's books since", never "Built in".
- Only signed-off work is celebrated ("New roof in 2016"). If nothing was signed off, it says "Roof permit pulled in 2016".
- Unfinished permits appear only on the loose-end slide, never on the shared card.
- The house number is hidden on the card by default.

**Birth certificate** (`/house/certificate?street&zip`, `HouseCertificate.tsx`). The whole history on one letter page, made to print or save as PDF. It has optional "Presented to / from / note" fields for realtors' closing gifts. The footer gives the read date, says this is a record of permits rather than an inspection, and links back with a QR code. Events: `house_certificate_opened`, `house_certificate_printed` (`has_from` = a realtor gift).

**Which city next?** (`/next`, `CityNext.tsx`, `src/lib/cityNext.ts`). A ZIP outside San José on the house lookup lands here instead of a dead end; the state is prefilled from the ZIP. Votes go into `city_votes`:
- anyone can insert;
- only admins can read the rows, which hold emails;
- the public sees counts only, through `city_vote_tally()`.

After voting, people get a link that opens with their city filled in (`/next?city=…&state=…&ref=vote`). Events: `city_next_viewed`, `city_vote_cast`, `city_vote_shared`.

**The brief carries the house.** When a homeowner sends a brief, `loadParcelFacts` reads the city's own file (`briefFromCity`) instead of the three open-data feeds. The contractor's visit prep then shows:
- "Systems on record" (electrical panel 2015, roof 2016, flagged when there's no final), with an opener;
- the whole house history, newest first.

The send screen tells the homeowner the history goes with it.

## One experience: the free card, then the Birth Certificate

The lookup result is now one experience (`HouseReport.tsx`).

**Free, for everyone:** the house card. It shows the answer at a glance, the first permits, the zones and what to close out, and it can be shared, texted or saved.

**Signed out:**
- Below the card sits the house's **Birth Certificate** (`BirthCertificate.tsx`). Its header and headline numbers are readable; its story is blurred after two lines.
- The unlock (`CertificateGate.tsx`) says what's waiting in this house's own numbers ("14 permits going back to 1960, 2 big moments and 3 loose ends") and lists the perks: the certificate to print, frame or give; every chapter with the city's documents; the 30-second story; the loose ends.
- "Continue with Google" appears only when Google is switched on in the backend (`useAuthProviders`). Email sign-up is always there, and returns to the same house.

**Signed in (not a guest session):**
- The Birth Certificate leads the page. Every line is tappable.
- A tap opens a sheet: a bottom sheet on phones, a side panel on computers (`DetailSheet.tsx`). Permits open on the one tapped. "Lot & ground" and "Around you" are chips under the certificate.
- "Play its story" opens House Wrapped. "PDF" opens the printable page, which is also signed-in only.

Events: `house_gate_viewed`, `house_gate_google`, `house_gate_email`, `house_unlocked` (counted once on return), `house_sheet_opened`.

## The paid history page (`/house/history`), after Stripe

- **Never the pay screen after paying.** Back from Checkout (`?paid=1`), the page says "Payment received. Opening your home's history…" and checks access every 2.5 seconds for a minute while Stripe's webhook lands. If it's slower than that: "Stripe sent you back, so the payment went through… You won't be charged twice", a **Check again** button (no page reload) and hello@haleo.studio. Before, a slow webhook or a session still loading showed the $19 pay screen again, which read as the page reloading and asking for money twice.
- **Confirmed once, then quiet.** "Paid. This history is yours for good." at the top; `?paid=1` leaves the address bar so a refresh doesn't confirm again.
- **One load, not a stream.** The rows show once the record is read (or after 20 seconds with whatever's in hand), with a calm placeholder before. No rows arriving and reshuffling one by one.
- **Download works from the first tap.** Before the record is read, "Download everything (PDF)" says "Getting every page ready…" and opens the PDF by itself when it is. It's never greyed out.
- **After the $49 (from `/find`).** The sent step links here with `?paid=1&with=us`. The banner reads "Part of your $49, and yours for good.", and "Find contractors for this home" is hidden: they already did that.
- **Guests too.** A guest (anonymous session) who paid on `/find` is checked like anyone else, so the history opens in that browser. Their banner says "Saved in this browser. To open it anywhere, sign in with the email you paid with." `has_home_access` also grants a signed-in user whose confirmed email matches the email a paid row was paid with (`20261209130000_home_access_by_email.sql`), so the emailed link works on any device.
- **The upgrade, as a credit.** Under "Find contractors for this home": "Your $19 already counts", and a receipt: We take it from here $49, Your home's history, already paid −$19, Just the difference $30 (docs/billing.md).

## Address suggestions (`address-suggest`)

Every address box that starts a lookup (the homepage, `/house`, the project questions) suggests addresses from San José's own list as they type: "1532 Ch" → "1532 Cherry Ave, San José, 95125". Picking one fills the street and ZIP exactly as the city files the record and goes straight on; an address the city lists without a ZIP fills the street and moves to the ZIP box. The edge function asks the city's permit portal (`/property/search?houseNumber=`) once per house number and the app narrows by street locally (`_shared/addressSuggest.ts`), so typing stays instant. Addresses only, nothing else about the property. Event: `address_suggestion_picked` (`where`: buy, sell, own, card, house, project).

## The paid history: the full record, three on screen (Dec 2026)

**Bug, 5343 Lenora Ave:** the paid history sometimes showed 3 permits (2021, 2016, 2009) instead of 17, missing the 2025 addition. The open-data feed only carries a few recent permits; the full list comes from the city's permit portal (`city-record`). When the portal was slow, the page stopped waiting at 15 seconds, showed the feed's 3 as the whole history, and dropped the portal's answer when it arrived. Now (`useHomeData`): a late answer still lands and replaces the list, a failed ask is tried once more, and while the portal hasn't answered the page says so ("The city's permit portal is slow right now… shows the 3 permits from the city's open-data feed") with Try again, instead of passing 3 off as the history.

**Naming bug, same home:** the summary called the 2021 EV charger permit "the 2021 heating and cooling permit", because it read the permit type's boilerplate ("Plumbing, electrical or mechanical work only") instead of the city's own label ("EV Charger And Service"). `summaryItem` now prefers the city's label unless it says nothing ("Building Permit").

**Three on screen:** the history page (and the sample) shows the newest three permits; the rest print in the PDF ("14 more permits, back to 1960, are in your PDF." with Download and "Or show them here"). `src/lib/historyFold.ts`.

## Whole record or nothing (accuracy rules)

The permit history comes from the city's own portal (`city-record`). The open-data feeds (`lookup-parcel-history`) carry only a few recent permits that are still open or expired: never the history.

- **The street is cleaned before any lookup** (`cleanStreet`, in `src/lib/houseLookup.ts` and mirrored in both functions): city, state, ZIP and unit come off. "5343 Lenora ave san jose" used to find nothing in the portal, and the page fell back to 3 permits out of 14.
- **Street types use the city's codes.** Circle is `CL` (not `CR`), Common is `CM`. Checked against every address in the city's permit data: DR AV CT WY ST RD LN CL PL BL LP EX PY SQ TR CM HY.
- **A partial record says so.** When the portal doesn't answer or can't pin the house (`full_record: false`), the page says "We've only read part of your home's file", counts nothing as the whole, holds the $4.99 button, and the paid page won't save a PDF until the full file answers.
- Measured against 139 random San José addresses from the city's data: 136 matched their full file. The 3 that didn't share a number and street name with another building, and show as partial rather than guessing.

What even the full record can't show: work done without a permit, and permits from before the city's records were digitized that never made it into the portal.

## /house, simply (seventeenth pass)

`/house` now uses the homepage's look (`home/landing.css`, `.hl`) and does one thing. Before an address, it shows one address box. After it, it shows the permit pilot's first read of the home (`BlackBoxPeek`), then one ask.

- **The first read:**
  - The count and how far back it goes ("14 permits on file, back to 1960.").
  - Two real rows from the city's file, picked by `historyPeek`: the newest, and one that was never signed off if there is one.
  - "12 more permits".
  - One line on what's unfinished and what the whole history holds.
  - Words in `lib/blackBoxCopy.ts` (`pilotRead`), with tests.
- **The ask:** "Get the whole history (PDF)", ~~$10.99~~ $4.99 per home, a limited-time promo (docs/billing.md). This is Stripe's `haleo_homeowner_home_history_499`, through `useHistoryCheckout`, which `/find`'s `HistoryUnlock` also uses.
  - Signed out, the ask becomes "First, save it to you" (Google or email), then payment.
  - Already bought, it becomes one tap to `/house/history`.
  - After payment, `/house/history?paid=1` shows the whole list and the PDF download (file name `Haleo - Your home history - <address>`). The PDF is Haleo's own: the page margin is zero, so the browser prints no URL or date, and a print-only frame repeats Haleo's wordmark and the address at the top of every page and "Made by Haleo · haleo.studio" at the foot. Signed-in owners see a "your homes →" link to `/account#homes`, where every home they've paid for is kept.
- **Partial record:** If the city's full file didn't answer, the page shows no counts and no ask, only "didn't answer just now" and Try again.
- **No permits on file:** The page sells nothing. It says what that does and doesn't mean (paper archive, unpermitted work).
- **Old links keep the old page:** `?wrap=1`, `?job=`, `?focus=`, and `?ref=card` before an address still render `HouseReport`.
- **Funnel:** `find_history_offer_viewed` (from `house`), then `find_history_unlock_clicked`, then `find_history_signin`, then payment.

## The history, read for the person (HomeTriage)

The paid history (`/house/history`) used to open as a reverse-chronological archive. It now opens on what matters right now, then the next step for why the person came. The full city file stays one tap away, and it's always in the PDF.

- **What matters right now:** a headline from the house's own record. For Lenora: "Good news: your 2025 addition and remodel is signed off. Three older permits never got a final sign-off." Below it, three counts that jump to their zone: worth a look, signed off since 2000, and older.
- **What brings you here today?** Four chips: Planning a remodel, Selling or refi, Just bought (the default, because it's the calmest) and Quick repair. Each has a six-word caption.
  - The chip rewrites the plan card: its advice, a note ready to copy, and the next action.
  - It also reorders the zones below.
  - A reader who arrives with `?as=seller` starts on Selling.
- **Zones:**
  - Worth a look: since 2000, never signed off.
  - What's installed: by system, with each item's age and where it stands, plus "Haleo noticed" for patterns across permits, like a reroof and solar on the same roof.
  - Signed off since 2000.
  - Older history: before 2000, in a drawer.
- **Each permit worth a look:**
  - "What do I do?" says what a missing final usually means, without guessing about this one. It gives a next step and a note to the contractor that's ready to copy.
  - Each card asks "How to close it out". "You do it" (ink) opens the steps and a note ready to copy or share. "Haleo does it" (amber, Coming soon) appears only where Haleo can do it easily: an EV charger, water heater, or furnace or AC swap from the last 10 years, named exactly in the city's file. It never appears for a reroof (the inspector can't see under the shingles), an addition, a remodel or work the file doesn't describe. Ink always means you and amber always means Haleo. It's a paid service, marked Coming soon: the city's permit fees plus Haleo's fee for following it to closure, both shown before anyone pays. No prices are on the page yet. For now it opens a waitlist, `waitlist.project_type = 'permit_closeout'`, with the address and permit in `message`.
- **Honesty:**
  - Plain-English lines are our reading of the city's scope and are labelled so. "View the city's own words" shows the original, and the portal link where we have the permit's `rsn`.
  - We never name a trade the file doesn't name: a bare "Mechanical work" stays "mechanical (heating, cooling or vents) work".
  - A partial record (the city's file didn't answer) shows no triage.
- **Logic:** `lib/homeTriage.ts`, tested on Lenora's real permits.
- **Notes:** every note to copy reads at a glance: one line saying what it is, then one line per permit, ✓ for signed off and ○ for no final sign-off. On phones, Share hands it straight to Messages or mail.
- **Events:** `history_intent_chosen`, `history_note_copied`, `history_note_shared`, `history_path_chosen`, `history_action_clicked`, `history_closeout_interest`, `history_closeout_waitlist_joined`.
- **Metrics:** notes copied, which are briefs carried to contractors and agents (distribution), and closeout waitlist sign-ups, which measure demand for a paid closeout service.

## The history page, December 2026: the house first, why they're here, then what to do

1. **The house in a few sentences** (`HomeStory.tsx`, `lib/homeStory.ts`). Before any permit, a warm and true summary: how long the city has kept notes on it (the oldest permit's year, never a guessed build year), when it joined San José, the lot, a park nearby, the school districts, the latest work (and "signed off" only where it was), and the ground (soil, groundwater, and only the hazard maps that came back clear or in a zone). Above it, the street from above: USGS imagery (public domain, `basemap.nationalmap.gov`), centred on the house, shown only for an exact geocode. A fact we don't have is left out.
2. **What the city's file says**, in one line of plain fact.
3. **"What brings you to this house?"** Four choices. Nothing is ranked before they answer.
4. **What to do, in order** (`ranked`, `tierFor`, `TIER_LABELS` in `lib/homeTriage.ts`). Each open permit gets an action for why they're here, e.g. selling: "Close out before you list" / "Have an answer ready"; just bought: "Check first" / "Check this year". The order is labelled "Our read" and each permit says only what the work was ("Electrical work, mostly inside the walls"). One dark card leads with the answer ("Two to close out before you list, one to have an answer ready.") and one next step into another flow (agent summary, contractor brief, find a pro).
5. Folded away: what's installed, by system, and every permit word for word.

"Haleo does it" no longer says "Coming soon" on the tile, so `history_closeout_interest` measures real interest; the form behind it still says plainly that it isn't open yet and takes an email (`history_closeout_waitlist_joined`).

## The history page, late December 2026: delight first, the ask last

What they paid for comes first, and why they're here is asked at the very end.

1. **The house in a few sentences** (`HomeStory`). The USGS aerial is gone: a picture of the street told them nothing they didn't know.
2. **How old is everything** (`HouseAge.tsx`, `lib/houseAge.ts`, tested). One row per part that wears out: roof, water heater, furnace, electrical panel, and, when the file has them, heat pump or AC, solar and a home battery.
   - The year is the newest permit that names the part (Public record). A row says which permit when the part was part of a bigger job ("· EV charger and electrical service").
   - The lifespan is a rule of thumb from home inspectors (Our inference), never a reading of the house: roof 20 to 30 years (asphalt shingle; tile or metal 40 to 60 when the permit says so), tank water heater 8 to 12 (tankless 15 to 20 when the permit says so), furnace 15 to 25, heat pump or AC 10 to 15, panel 25 to 40, solar 25 to 30, battery 10 to 15.
   - Colour: red is past its typical life, amber is its last stretch (inside the range), green is years left. A core part with no permit is grey and striped, "Can't date it", with the two-minute way to find out (the sticker on the tank, the label in the furnace door). It's never "fine", and never "original".
   - A bar shows where the age sits against that range.
   - Every red, amber or grey row has one button: "Find a plumber who's done this, near you". It opens the crews in their ZIP who've pulled permits for that exact kind of work (`prosFor`, on `crewsForJob`): their street first, then those still doing it, then the most permits. Each line is a count from the city ("4 water heater permits in 95124 · latest Mar 2026") and links to the contractor's record, where they can be reached and claim their profile. A roof also gets "Get roof quotes" (`/find?job=roof`). Haleo doesn't rate or vet anyone, and the card says so.
   - A part whose newest permit never got a final sign-off says so and points down to it.
3. **What the city's file says**, then **every permit with no final sign-off, with its two ways to close it out**, shown straight away. Before, these cards only appeared after someone picked a reason, so most people never saw them. Until they say why they're here, the order is by what the work was ("Look at these first" / "Worth closing out" / "Lower priority").
   - "You do it": what a missing final usually means, three steps, and a note to send, ready to copy or share.
   - "Haleo does it", now on every one: the paid closeout (the city's permit fees plus Haleo's fee, both shown before anyone pays). For a swap-in-place job from the last 10 years, "We see it through to the final sign-off." For anything older or bigger, "We find out what it'll take, then see it through": the form says such a permit can need more than one inspection, plans or a fresh permit, and that we'll say what this one needs first. Still a waitlist (`permit_closeout`).
   - Permits from before 2000 with no final sit one tap down ("And two from before 2000 · also no final sign-off"), with the same two ways.
4. What's installed, then every permit word for word, then the thumbs.
5. **Last: "So, what's next for you and this house?"** The same four reasons, asked like a friend would, and optional ("Everything above is yours either way"). Picking one lines up the plan card (a note already written, one next step) and reorders the permits above it.

**Events:** `history_age_viewed` (with each part's status), `history_age_pros_opened`, `history_age_pro_clicked` (`on_street`), `history_age_quotes_clicked`, `history_intent_shown` (the ask scrolled into view) with `history_intent_chosen`, and `easy` on `history_closeout_interest` and `history_closeout_waitlist_joined`.

**Metrics:** aged-part taps through to a contractor's record (homeowner to contractor: leads routed by the record) and the ask's answer rate (`history_intent_chosen` / `history_intent_shown`).

### The battery and the service sticker (late December 2026)

The age card now uses two metaphors everyone already reads without a legend:

- **A battery for life left** (the share of the typical life still ahead). Green and full means years left, amber means draining, red means nearly empty (it blinks gently unless reduced motion is on). A dashed battery with a "?" means we can't date it.
- **A service sticker, like the oil-change sticker on a windshield**, on every part, even the young ones: the one tune-up worth doing this year, and when (`tuneupFor` in `lib/houseAge.ts`). Tap it for why it pays, the payoff in numbers where there is one, and the crews in the ZIP who've pulled permits for that work.
  - Solar: "Clean the panels". When the permit names the size, the payoff is worked out and the math is shown: kW × about 1,450 kWh per kW a year in San José × 3–5% lost to a dry summer's dust. The kWh figure always shows. A dollar figure (at PG&E's ~40¢ a kWh) shows only for systems from before 2023, because exports under the post-2023 rules earn far less. The panel also says how much it has faded with age (about half a percent a year, NREL) and that cleaning can't fix that part. At 10 years or more it suggests an inverter check. On real permits: 6.63 kW at 1617 Shreen Ct comes to about 290–480 kWh, roughly $120–$190 a year.
  - Water heater: "Flush the tank", with a warning that on a tank past its life a flush can stir up a leak. Heat pump or AC: a clean filter means 5–15% less energy (U.S. Department of Energy). Furnace, roof, panel and battery each get their one check, labelled Our inference.
- Replacing is the question only for parts that are past it or in their last stretch. Parts we can't date get one short line and their sticker.
- Event: `history_age_tuneup_opened` (`has_gain`). `history_age_pro_clicked` now carries `mode` (`replace` or `tune`), so leads from tune-ups and from replacements can be counted separately.

### The job list (late December 2026): one visit, not three

"Haleo does it" (the paid closeout) is paused. The component (`CloseoutWaitlist` in `HomeTriage.tsx`) is kept but not rendered. Every open permit now has two ways out, both through a licensed contractor: send the note yourself, or **add it to my job list**.

The age card's replace buttons and service stickers now feed the same list.

Why one list: a contractor takes a bigger job seriously, and a homeowner would rather live through one disruption than three.

- **Starting state** (`startingList` in `src/lib/jobList.ts`): the list opens with what's past its typical life or in its last stretch, plus open permits in the same trades, since the crew is coming anyway. Tune-ups and other closeouts are the homeowner's to add. After that first fill, the list is theirs, remembered per home in this browser (`useJobList`).
- **Who to ask** (`crewsForList`): set cover over the ZIP's permit records. It repeatedly picks the crew who has pulled permits for the most of what's still uncovered. Ties go to crews who've worked on their street, then to crews still working, then to the most permits. The top crews come pre-ticked, topped up to three so there's something to compare. No crew who has done none of it is ever shown.
- **What each crew is asked** (`askFor`): only the items they've done, plus one line on the rest ("I'm also lining up the roof for the same stretch…"). They see the size of the job without being asked to quote work they don't do. It sends through the usual `QuoteRequest` sheet.
- **Honesty**: crew matches are counted from the city's permits and labelled Public record. Haleo doesn't rate or vet anyone. When one crew has done it all, we say so. When no one has, we say that too.
- **Events**: `history_joblist_started`, `history_joblist_added` (`where`: age_past / age_due / tuneup / permit), `history_joblist_removed`, `history_joblist_crew_opened`, `history_joblist_request_opened` (items, crews, trades). Each request then fires `quote_request_sent` as before.

### The page, reorganised (late December 2026): what they came for, first

Homeowners open this page for the permit history, so it now leads. The order:

1. **What's inside.** Right under the address: one tile per section, each with its count and its one-line news ("17 Permits · 3 never signed off", "5 Parts dated · each with its next service", "Job list · 3"). Tapping a tile jumps to its section. Once the tiles scroll away, the same map stays in a slim sticky bar that highlights the section you're in. This replaces the floating job-list bar. Built by `HistoryGlance.tsx`.
2. **About the house.** The intro story, cut into small labelled facts in one card: on file, latest work, part of San José, lot, schools, hazard maps, underneath. It says the same true things as before, with nothing added. Built by `homeFacts` in `lib/homeStory.ts`; the gift page still uses the paragraph version.
3. **Permit history.** A timeline, newest first, one line per permit. Tap a line for the city's full detail. Past the first eight, only open permits stay on screen; the rest are one tap away, and all of them print. Built by `PermitTimeline.tsx`.
   - Open permits are marked amber on the line, each saying "Needs a licensed {trade} to close out".
   - Each offers two choices: **Ask about just this one**, which opens the note already written, or **Bundle with other jobs** (often better value), which adds it to the job list.
   - Why bundling helps is said once, in the section intro: one trip is worth a good crew's time, and you get one price for all of it.
   - The intent-ranked tiers and the "What's installed" bento are gone from this page; the age cards cover the same ground.
4. **How old is everything.** A horizontal carousel of flip cards, most urgent first, with no colour legend (each card's pill says it in words).
   - The front shows the battery, the age, the verdict, and "Add replacing it" when the part is due.
   - A service sticker peeks from the bottom of the front. Tapping it flips the card to the back: the next service, its payoff, the math, and "Add to my job list".
   - Both faces share one grid cell, so cards in a row match the tallest face.
   - Under reduced motion the flip doesn't animate. In print, fronts only.
5. **Job list.** Unchanged, except that it now shows an empty state, so its tile always has somewhere to jump to.
6. Feedback, then the closing intent ask.

New events: `history_nav_clicked` (`to`, `from`: tiles or bar) and `history_permit_opened`. `history_path_chosen` now carries `path`: one or bundle.

## Reading the whole file: which records are the home (Dec 2026)

The city's portal can keep several property records at one address. The lot is
one; each ADU or junior ADU added later gets an "Addtl Address" record of its
own, often with its own permits (1849 Potrero Dr has three records; the home's
10 permits are spread across them). `homeRecords` in
`supabase/functions/_shared/cityProperty.ts` decides:

- The lot, plus every "Addtl Address" on the same parcel (same APN, or none
  given), read together. A permit filed under two of them counts once.
- The same parcel filed as two lots (1150 Meredith Av) is one home.
- Units with their own parcel (condos) are different homes: never merged.
- Two lots with no way to tell them apart, or only unit records with no lot:
  we show nothing, and say why (`miss: "ambiguous"`). No property at all:
  `miss: "none"`. The page says which; "the city didn't answer" is only said
  when it didn't.
- If any of the records' permits or documents doesn't answer, the whole read
  fails rather than show a history with a hole in it.

Audit (250 single-family and ADU addresses from the city's active-permit feed):
189 were already complete; 54 were missing permits under the old
first-match rule and are complete now; 3 have no record in the portal; 4 are
ambiguous and now say so.

**What counts as unfinished.** Only construction permits the city inspects
(`INSPECTED`: dwellings, building, solar and battery, multi-unit, fire,
grading, improvement plans) can be "never signed off" or "open". Approvals and
records (tree removals, driveways, geologic clearances, violations) show the
city's own status word ("City status: Approved") and never count as
unfinished. Pure paperwork (fee agreements, maps, information requests,
service tickets, zonings) isn't listed, as before for tract maps. "The city
signed off on every one" is said only when every permit has a final sign-off;
otherwise the count ("6 of the 10 have the city's final sign-off").
