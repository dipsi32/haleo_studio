# Permit close-out, "Keep me posted", and the timeline line

Three small additions that only appear when a home's record calls for them. None of them competes with the main thing on the screen.

## 1. Close-out (`/house`)

**When:** a permit on the house never got its final inspection (expired, or open over two years).
**Where:** right under the home's card, before the history offer.
**What:** the newest one, in plain words. Then:

- What it means for this reader, labelled Our read. It's a reason to act, never a code rule.
- A message already written:
  - **Owner or seller:** a text to the contractor who pulled the permit, sent as an SMS on a phone or copied on a computer.
  - **Buyer:** a note for the seller.
- "Find someone to close it out": `/find?street…&zip…&job=<kind>&from=closeout`, where `/find` says it's a close-out.

Permits older than five years lead with finding someone. The contractor may be long gone, so the ready text becomes a quiet fallback.

**Logic:** `src/lib/closeOut.ts`, tested.
**Events:** `house_closeout_shown`, `house_closeout_ask`, `house_closeout_find`, then `find_crews_viewed` and `find_request_sent` with `from: "closeout"`.
**The YC number:** lookups that become bid requests.

## 2. "Keep me posted" (`/house`, `/watch`)

Where people find it (it's a painkiller, so it isn't buried):
- The homepage tile is gone: permit alerts are now part of the $49 on `/find` (docs/concierge.md). `/watch` itself still works.
- The menu: "Your home → Permit alerts" (`/watch`).
- `/watch`: an address in, every permit underway there, each with the email field open (`WatchStart`). No permit underway says so, with a link to the full record.
- `/house`: when a permit is underway, this card leads the page, above the home record.

- `/watch`, still in plan review. The open-data feeds behind the address lookup list a permit only once it's issued, but the city's portal has it from the day it's filed. So after an address we also check our own index of permits in review and ask: "Is this the permit in review? Driveway, filed Jul 16." One email field, "Yes, keep me posted" (`WatchByNumber` with `found`). Below it, "Not the one? Use the permit number" for anything we don't have yet; `watch-permit` reads the address and what it's for from the portal (`findPermit` in `_shared/sjPortal.ts`).

**The index of permits in review** (`sj_review_permits`). The portal's address search doesn't list a home's permits for us, but its permit search takes part of a number: "2026-1483" returns the up to 100 permits numbered 2026-148300 to 148399, each with address and status. `index-review-permits` walks those blocks and keeps the ones still with the city (Intake, Under Review, Technical Review, Ready to Issue, Fees Due), dropping them once they're issued, finished or cancelled.

- Polite to the city's site: our own User-Agent, one request a second, at most 50 a run in production (12 in dev and demo), hourly (`.github/workflows/review-index.yml`).
- What's due (`pickDue` in `_shared/reviewIndex.ts`, tested): blocks never read; the newest block of the year and the two after it, hourly (new filings); blocks with permits in review, every three days; quiet blocks from the last year, every two weeks. Older blocks are left alone.
- Starting from empty takes about a day and a half in production: each year starts as 250 thousand-number blocks, and the ones with permits split into ten hundred-number blocks.
- Read only through `review_permits_at(house, street, zip)`: one address at a time, never the whole table. Addresses match on house number and street name, without the street type or direction (`streetKey`: "Los Gatos-Almaden Rd" and the city's "LOS GATOS-ALMADEN" agree).
- If the index is a few days behind, the worst case is that we ask about a permit that has just been issued. The first email reads the city's live record, so it says where things really stand.

Events: `permit_watch_door` (homepage tile), `permit_watch_lookup` (address on /watch, with how many were open), `permit_watch_started` with `from` (house, watch, review_match when they said yes to "Is this the permit in review?", or number). `permit_watch_lookup` carries how many issued permits were open and how many in review matched (`review`).


**When:** a permit is still open and work is underway.
**What:** one quiet line, "Email me when it changes". Tapping it opens a single email field.

**How we know something changed.** San José doesn't push updates; there's no webhook. We poll.

- The city's public permit portal (`permits.sanjoseca.gov`) lists every step on a permit with dates and the staff member assigned: plan reviews, each inspection, and the final.
- On Dec 3, 2026, across 40 recent permits, it showed 6 inspections closed that same day. It's effectively live.
- The open-data feeds refresh once a day (about 13:00), so we don't use them for this.
- `check-permit-watches` runs every three hours (`.github/workflows/permit-watch.yml`). It compares each permit with what it saw last time and emails only when something moved:
  - while in plan review: a review asks for changes (the step turns "Waiting for resubmittal"), the city receives the changes ("Resubmittal received"), the permit is ready to issue, the permit is issued, the permit is cancelled (watching stops);
  - once issued: an inspection marked done (only counted on an issued permit, so paperwork steps like "Address Assignment" never read as visits),
  - the final,
  - an expiry date within 30 days (said once),
  - an expiry.
- So an email arrives within about three hours of the inspector logging it. We can go hourly if people want it faster; the function skips anything checked in the last two hours, so extra runs cost nothing.

**Corrections: what we can and can't see.** The step's status, the date it opened, and the reviewer's name and city email are public. The comments letter itself isn't: it goes to whoever filed the plans. So the email names the review and the reviewer, says the contractor or designer has the comments and is worth asking today, and its button opens the city's own page for the permit (`public-portal/permit?folderRSN=…`, no login), where the review table shows the same thing. We don't guess at what the corrections are.

**Honest by construction:**

- The portal says a step is "Closed", and we say "marked done", never "passed".
- Every email says Haleo reads public records and doesn't inspect or vouch for anyone.
- Watching stops by itself at the final, at expiry, if the city cancels the permit, or at "Stop these emails".

**Consent:**

- A signed-in member whose email matches is set straight away.
- Anyone else gets a first email ("where it stands today") with one "Keep me posted" tap. Nobody can sign up a stranger.
- At most 10 live watches per email.
- Links land on `/watch`.

**Needs:** `RESEND_API_KEY` and `RESEND_FROM` (`docs/environments.md`). Without them the page says email updates aren't on yet.

**Events:** `permit_watch_opened`, `permit_watch_started`, `permit_watch_confirmed`, `permit_watch_stopped`.

**Code:**

- `supabase/functions/watch-permit` (start, confirm, stop) and `check-permit-watches`.
- Logic in `_shared/permitWatch.ts`, tested in `src/lib/permitWatch.test.ts`.
- Table `permit_watches`: row-level security on, service role only.

## 3. The timeline line (`/find`)

Also shown inside the permit card on the sharper-quotes step (below), when the work likely needs a permit.

## 4. "Will this need a permit?" (`/find`, sharper quotes)

At the top of the photos step, from what they've told us: the parts, what they want fixed, their note (`src/lib/permitRead.ts`). Likely, may, or probably not, with why in their words and what to ask the contractor. Our read; never a code rule. "Probably not" leans on the records (that work rarely shows up in them). Event: `find_permit_read_shown`.


**What:** one sentence under the contractor list, for a single job:

> In 95124, 8 in 10 kitchen permits were approved the day they were applied for. The ones that went through plan review took about 8 weeks. *(Our read)*
> From the city's application and approval dates on 41 recent permits issued since Feb 2025.

**Where the numbers come from:**

- The open feeds have no application date. `permit-timeline` finds up to 60 recent residential permits of this kind in the ZIP, then reads each one's dates on the city's portal.
- It counts from the earliest intake step, because the portal's "in" date can start weeks late for e-submissions.
- Results are cached for two weeks in `permit_timelines`.

**Why two numbers:** small jobs are often approved over the counter and big ones go through plan review, so one median would mislead both. When most are same-day, we say so. When almost none are, we give one number.

**When it's hidden:** under 20 permits, for whole-home or multi-room jobs, and for trades the city rarely permits.

**Code:** `src/lib/permitTimeline.ts` (words, tested) and `_shared/permitTimeline.ts`.
**Event:** `find_timeline_shown`.
