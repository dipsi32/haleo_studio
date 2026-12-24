# Around the Block (`/block`)

A free neighborhood feed: what's being built near you right now, in plain words, from the City of San José's open permit data. Made to check like the weather, and to answer the Nextdoor question "what are they building on X?" with a link.

## The moment
Someone sees a dumpster, scaffolding or a 7am crew and wonders what's going on. Or they're thinking about their own roof or heat pump and want to know who's doing it nearby. They don't want an account or a pitch. One box (address or just a ZIP), then the answer.

## What it shows
- **The talk of the ZIP**, first: the news a neighbor would pass on, every line from the city's records.
  - What's proposed (planning permits, the last 180 days): developments ("Something new is planned at 14200 Union Ave: a mixed-use project"), lot splits, rezonings, restaurant or bar license checks, new signs.
  - The biggest jobs underway, by the value on their permits, one per address and each permit counted once ("Good Samaritan parking garage, $37M by the city's figures").
  - Trees cleared to come down in the ZIP, as one tally (healthy vs dead or unsuitable).
  - Never shown: owner, applicant or city staff names, massage-license letters, fire and damage surveys.
- **Not your street?** A small box under the headline, so someone who opened a shared link can put their own street first.
- **A one-line headline** for the ZIP, with the city's count: "95124 is in its more-room era: 111 additions underway." Tap a chip to see one kind.
- **On your street** first (when they typed a street), then **New this week**, then **Across the ZIP** (12 at a time).
- Each item: what the work is ("New water heater", "Solar and a home battery"), the address, and how fresh the permit is ("issued 5 days ago", "inspections underway").
- **Doors into Haleo**, once, between their street and the rest: your own house's story ($4.99 per home), planning a project (`/find`), and permit watch (`/permit-check`). Each item also links the contractor's Haleo profile and "Thinking about one too?" (into `/find`, with the job filled in where we know it).
- **Share** (sticky): the phone's share sheet, or copy. The text lists what's on their street; the link carries the street and ZIP, never a house number.

## Honest by construction (`supabase/functions/_shared/blockFeed.ts`)
- Home work only. Fire, auto and water damage surveys, code investigations, septic and temporary power are never shown. Commercial subtypes are dropped.
- No people. Owner and applicant fields are never read into an item. A contractor shows only as a business name; the city's field adds a person's name after two spaces, which we cut, and a bare "FIRST LAST" with no business word is dropped (it may be a person).
- The city's codes become plain words with a fixed table. A code we can't read falls back to the trade ("Plumbing work"), never a guess.
- The footer says where it comes from, that finished work drops off the city's feed, and that Haleo doesn't vet, endorse or rate anyone.

## Data
- `block-feed` edge function (public, `verify_jwt = false`): `POST { zip }` → `{ ok, zip, fetchedAt, items, news }`. It also reads the two planning-permit feeds (`711a7de0…` last 30 days, `a6df12fb…` 60 to 180 days); if those fail, the permits still answer. It reads the city's **active** and **under inspection** feeds (CKAN `datastore_search` with `q=<zip>`, paged, one at a time because the portal refuses concurrent searches), builds items, and saves them to `public.block_feeds` for six hours. If the city is slow it answers with the last saved copy.
- `public.block_feeds` (migrations `20261224120000_block_feeds.sql`, `20261224150000_block_news.sql` adds `news`): one row per ZIP, readable by anyone (public records, no people).
- Pure logic and tests: `supabase/functions/_shared/blockFeed.ts`, `src/lib/blockFeed.ts`, `src/lib/blockFeed.test.ts` (real rows from the city's feed).

## The morning note (email)
- **Flow.** Someone who comes to `/block` with nothing saved: address first, then "Want the news around {street} every morning?" (email, or "Not now, just show me"). On the feed, anyone who hasn't asked (including a friend from a shared link) sees the same box as a card under the talk of the ZIP.
- **Confirmed, like permit watch.** Guests confirm from the first email (one tap), so no one can sign a stranger up. A signed-in member whose email matches is set at once. The first email carries today's top three stories.
- **Only when something's new.** `send-block-digest` runs daily (`.github/workflows/block-digest.yml`, 14:23 UTC). Each subscriber gets what they haven't seen: the talk of the ZIP, new permits on their street, then up to five new ones nearby. Nothing new, no email. What they've been told is kept as keys in `block_subscriptions.seen`.
- **Stored.** Email, street name (never the house number), ZIP, where they signed up. RLS on with no policies: only the functions read it. Stop link in every email (`/block?stop=…`).
- `block-subscribe` edge function: `{ action: "subscribe", email, street, zip, source }`, `{ action: "confirm" | "stop", token }`. Needs `RESEND_API_KEY` and `RESEND_FROM`, same as permit watch.

## Local businesses (sponsored)
- One spot per ZIP, under the feed, always labelled **Sponsored**, with `rel="sponsored"`. It never sits among the city's records and never changes them.
- Added by us once a business has paid: a row in `block_sponsors` (zip, name, one line in their words, https url, start and end dates). Only rows inside their dates are public.
- Under it, every ZIP shows "Run a local business in {zip}? Be the one neighbors see here", a mailto to hello@haleo.studio. That's the inbound list for the first sponsors.

## Sharing
- `functions/block.ts` (Cloudflare Pages) gives a shared link its own preview: "What's going on around Zinnia Ln". The share post leads with the news; the link carries `from=share`, and a friend who opens it lands on the feed with the email card.

## Why not Nextdoor
Nextdoor has no public API for posts or impressions, its terms forbid scraping, and the posts are people's own words. The city's planning and building records are public, cover every address, and are the source the Nextdoor threads end up quoting anyway.

## Entry points
Homepage nav and footer ("Around the block"), and the morning email. Deliberately not on `/house` or `/house/history`: those pages are for opening your home's history, and nothing there should pull attention away. Returning visitors with no ZIP in the link go straight to their saved block (localStorage `haleo.block`, kept on the device).

## Metrics (`src/lib/analytics.ts`)
`block_viewed` (with `from`: direct, share), `block_shared`, `block_kind_filtered`, `block_contractor_opened`, `block_me_too`, `block_doorway_clicked` (door: story, hire, permit, home_nav).
The loop to watch: **shares → views from `from=share` → doorway clicks → home histories bought / projects started**. Repeat visits per device show whether it's a daily habit.

## Events
`block_join_shown`, `block_join_skipped`, `block_subscribed` (source: ask, feed, share; confirmed), `block_confirmed`, `block_stopped`, `block_sponsor_clicked`, `block_advertise_clicked`, plus the feed events above.
