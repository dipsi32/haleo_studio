# A contractor's city record

Paste a name from a neighborhood thread into **Check names** (`/shortlist`) and each name gets its city record: what San José's own permit data says about them today, the one question worth asking, and a button to post it back to the thread. The same record sits on their page (`/contractors/:id`).

> **Sample Builders.** Their city record (Public record)
> - 4 permits in San José since 2017, 3 for jobs like yours
> - 2 jobs under city inspection right now
> - 1 permit expired before the city signed off: Bathroom on Elm Ave, 2019
>
> Ask them about the bathroom on Elm Ave, 2019 permit: it expired before the city signed off. There's often a simple reason, and a good contractor will have one. (Our read)

## Why it's worth having

A review site tells you how people felt. A chatbot tells you where to click. Nobody else lines up a contractor's permits across every house they've worked on. The city portal shows one house at a time, and that's the only way it searches. This is the fact a homeowner didn't know they could get, and it's the thing worth posting back to the thread with 40 names. That's the homeowner-to-homeowner loop (CLAUDE.md, principle 5).

## What the city publishes, and what it doesn't (checked Dec 2026)

San José's open data has three permit feeds: **active**, **under inspection** and **expired** (`data.sanjoseca.gov`; the resource ids are in `fetch-sj-permits`). There is **no feed of finished, signed-off permits**. A permit that gets its final inspection simply leaves the feeds. The city's permit portal (`permits.sanjoseca.gov`) has every permit, but it searches by address or permit number, not by contractor, and it rate-limits.

So:

- **We never show a sign-off rate.** It would count only the misses and make a careful contractor look bad. "Signed off X of Y finished permits" on the contractor page was exactly that, and it's gone.
- **A status is only stated when we saw it recently.** Every permit row carries `seen_at`, set each time it appears in a feed (migration `20261210200000_permit_seen_at.sql`). A status seen more than `FRESH_DAYS` (21) ago may have changed: an expired permit can be reactivated and signed off, and an inspection can finish. Those rows still count toward "N permits since YYYY", but they say nothing about status. On the contractor page they read "On file". A sign-off date (`completed_date`) is permanent and always shown.
- **Looking someone up refreshes them.** Check names calls `fetch-sj-permits` by name, which now reads all three feeds, not just the active one. The contractor page refreshes too when nothing was seen lately.
- **"Under inspection now"** means under inspection and issued in the last two years. Still under inspection after two years is "still open after 2+ years", listed as a question, not a verdict.

The limit is said on every record: "San José publishes open, in-progress and expired permits, not finished ones. So this shows what's still open or expired, not how many jobs they finished. It's what they filed with the city, not how well they built."

## Sharing

**Share this record** opens the phone's share sheet, or copies the text: the facts in one line each and a link to their page (`/contractors/:id?ref=record`). It's facts from the city with the source named, nothing else, and the expired ones are included: leaving them out of a card meant for neighbors would mislead them. No house numbers: streets only, as on the rest of Haleo.

## Where it lives

- `src/lib/contractorRecord.ts`: the record, its lines, the question and the share text. Tests in `contractorRecord.test.ts`. (Not `cityRecord.ts`, which is a home's record from the city portal.)
- `src/components/contractors/CityRecord.tsx`: the card, on `/shortlist` result cards and on `/contractors/:id`.
- `supabase/functions/fetch-sj-permits`: contractor mode reads all three feeds and stamps `seen_at`.
- `src/lib/contractorSummary.ts`: places and recent permits carry `seen`, so the contractor page labels a stale status "On file".

## Measuring it

- `contractor_record_shared` (`surface`, `via`: share_sheet or copy, `expired`, `underway`): neighbors posting records back.
- `contractor_record_opened`: someone opened a shared record. That's the loop closing.

Together, shares and opens are the homeowner-to-homeowner number for the pilot scorecard.

## What would make it stronger

- **Finished jobs, honestly.** Every home Haleo reads through the city portal (`city-record`) lists its permits with their final dates and contractor names. Saving those as we go would build each contractor's signed-off jobs one real house at a time. Then "11 of 12 signed off" could be said about the houses we've read, labelled that way.
- **License by number.** Name-only matching to the state board links about a third of contractors. Asking for the number on the bid closes that.
