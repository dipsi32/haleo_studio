# Find the three who fit (`/find`)

The homeowner's main path. The goal is fast, real value: contractor names and a sent quote request. After that, they uncover the deeper value, their home's history, and that's where the payment wall sits. One decision per screen. Nothing on any screen that pulls focus from the next step.

## The flow

### 1. The ask (`/?for=project`)
The homepage answer step for a project. It reads like Haleo talking: "Got a project in mind?"

- **Primary, highlighted: "Find me contractors who fit".** A mad-lib sentence the homeowner completes in taps:
  - "I'd love my **[kitchen ▾]** to feel **[more open ▾]**."
  - Then the address, written into the sentence: "It's at **[street]**, **[ZIP]**."
  - Each token opens its own row of chips under the sentence, and picking one moves to the next token.
  - CTA: **"Show me contractors who best fit my project"**.
- **Secondary: "I already have someone in mind".** This opens the older menu:
  - paste a WhatsApp, Nextdoor or Reddit thread (`/shortlist`);
  - or look up one contractor by name (`/shortlist?name=…`).
- No sample home on this step.

### 2. The three (`/find?street&zip&job&vibe`)
- Ranked by `crewsForJob`, explained by `crewFit`. This is the same smart matching as the house page: their street, then crews doing this job lately, then the most permits for it, with city sign-offs.
- No house card, story or history block, and no job chips. The job was picked in the sentence.
- Sticky: **"Request quotes from these 3"**.

### 3. Two quick things (a slideout over the three)
- "How big is the space?": size chips for the room.
- "When do you want to start?": timing chips.
- Every option is one tap and "Not sure" is always there. Continue.

### 4. Sharper quotes (one screen, everything in place)
- "Add a few photos, get sharper quotes." Optional.
- Haleo's read appears in place as soon as the photos land: a headline, what it noticed, and one-tap questions.
- "Anything you'd like fixed?": chips for the room, plus their own words. Optional.
- No scope, budget or timing questions here; step 3 already covered them.

### 5. Your request (preview)
- No re-matching. The contractors are the three they picked.
- The project brief preview, exactly as each contractor will receive it.
- If Haleo doesn't know how to reach them, it asks for their name and a phone or email.
- CTA: **"Request quotes now"**.

### 6. On its way
- "Your request is on its way to" the named contractors.
- Pilot white-glove, said plainly: during the San José pilot, a person at Haleo makes sure each one gets it, and we tell them when one replies.

### 7. Then, the home's history (the payment wall)
- Shown only here, after the request is sent. It never appears earlier in this flow.
- It is built from this home's own counts, e.g. "17 permits · 4 inspections · 36 city documents, back to 1960", with a peek at a few rows.
- It leads with the home's own numbers ("17 permits. 4 inspection notes. *One click.*") and crosses out doing it yourself: searching the portal permit by permit, opening each permit for its inspection notes, downloading each scan.
- One button: "Get all of it in one PDF · $19". Signing in comes first, because checkout needs a real account.
- What they get is `/house/history`: every permit and inspection note, with a link to each city document, downloadable as one PDF. It is locked behind `has_home_access`.
- The house page's project view doesn't show the history block. It stays on the contractors.

## Honesty rules this flow keeps
- Every count and date comes from the city's records. Nothing is a rating, and Haleo doesn't vet or rank anyone.
- No house numbers are shown for other homes; streets only.
- The read is labelled as our read. A heads-up from the home's record goes to the contractor in the request, in plain words.

## Measuring it (`src/lib/analytics.ts`)

| Event | What it measures |
| :--- | :--- |
| `find_started` | Sentence completed: job, vibe |
| `find_crews_viewed` | Results shown |
| `find_details_done` | Slideout completed: size, timing |
| `find_photos_added` | Photos added |
| `find_preview_viewed` | Preview reached |
| `find_request_sent` | Quote request sent; also logs `contractor_invited` |
| `find_history_offer_viewed` | Paywall seen |
| `find_history_unlock_clicked` | Pay clicked; then `checkout_started` |
| `find_someone_in_mind` | Took the "someone in mind" path: thread or name |

The funnel is `find_started` → `find_request_sent` → `find_history_unlock_clicked`. The second step is quote requests sent; the last is willingness to pay.

Logic: `src/lib/findFlow.ts` (tested). Page: `src/pages/Find.tsx`. Send: `src/lib/sendBrief.ts`, shared with `/contractors`.
