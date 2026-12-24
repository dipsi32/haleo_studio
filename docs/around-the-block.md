# Around the Block (`/block`)

A free neighborhood feed: what's being built near you right now, in plain words, from the City of San José's open permit data. Made to check like the weather, and to answer the Nextdoor question "what are they building on X?" with a link.

## The moment
Someone sees a dumpster, scaffolding or a 7am crew and wonders what's going on. Or they're thinking about their own roof or heat pump and want to know who's doing it nearby. They don't want an account or a pitch. One box (address or just a ZIP), then the answer.

## What it shows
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
- `block-feed` edge function (public, `verify_jwt = false`): `POST { zip }` → `{ ok, zip, fetchedAt, items }`. It reads the city's **active** and **under inspection** feeds (CKAN `datastore_search` with `q=<zip>`, paged, one at a time because the portal refuses concurrent searches), builds items, and saves them to `public.block_feeds` for six hours. If the city is slow it answers with the last saved copy.
- `public.block_feeds` (migration `20261224120000_block_feeds.sql`): one row per ZIP, readable by anyone (public records, no people).
- Pure logic and tests: `supabase/functions/_shared/blockFeed.ts`, `src/lib/blockFeed.ts`, `src/lib/blockFeed.test.ts` (real rows from the city's feed).

## Entry points
Homepage nav and footer ("Around the block"), `/house` ("What's being built around Lenora Ave?"), and the end of `/house/history` ("And next door?"). Returning visitors with no ZIP in the link go straight to their saved block (localStorage `haleo.block`, kept on the device).

## Metrics (`src/lib/analytics.ts`)
`block_viewed` (with `from`: direct, share, house, history), `block_shared`, `block_kind_filtered`, `block_contractor_opened`, `block_me_too`, `block_doorway_clicked` (door: story, hire, permit, home_nav, house, history).
The loop to watch: **shares → views from `from=share` → doorway clicks → home histories bought / projects started**. Repeat visits per device show whether it's a daily habit.
