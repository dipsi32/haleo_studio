# Haleo's design values

> **December 2026: warmer.** Founder feedback: the white, one-typeface page read as "graveyard" on desktop and drab on a phone, a machine rather than a friend. What changed: the canvas is warm paper (`#FAF7F2`) with white cards that sit a little above it; headlines (h1, h2, `font-display`) speak in Fraunces, a soft serif, while everything you read or tap stays in Figtree; the homepage hero carries a photo of a made-up house with what the city knows pinned on as notes (labelled made-up); steps are joined by an amber thread on a phone and sit as a storyboard on desktop; sections sit closer together. The values below still hold where they don't contradict this note: content first, one primary action, honest source badges, amber for the one fact that matters.
>
> **Later in December: patterns for showing a lot without words.** Photo tiles with a serif label on the photo (each a door), a swimlane of "you" and "Haleo" rows (Haleo's in an amber wash), the old way crossed out beside the new, and one dark warm band per page at most, for the one place we talk about ourselves. Photos are illustrations of homes and work, never presented as customers.

**Make the software invisible so the job, the home and the people take centre stage.**

We borrow Airbnb's discipline, content-first editorial minimalism, because we have its problem. We don't borrow its brand: no Rausch pink, no Cereal, no Bélo. Haleo looks like Haleo, built the way Airbnb builds.

## Why this style, for us

**Trust a stranger with your house.** Airbnb asks you to sleep in a stranger's home. We ask you to let a stranger tear yours open. A loud, salesy or cluttered screen feels like a lead-gen site, and homeowners have learned to distrust those. A calm, white, magazine-like page makes a permit record read like a reference, not an ad.

**Our inventory is facts, not photos.** Airbnb's colour comes from the listings, and the UI stays white so the photos can speak. Haleo's listings are the city's permit record, the homeowner's words, the contractor's numbers and the state's license list. Those are the art. So the UI stays neutral, and the one thing in colour on a screen should be a fact worth a glance ("3 earlier permits were never signed off"), never decoration.

**High stakes, many variables.** Choosing a contractor means scope, budget, timing, permits, license and inspection history. Strict type hierarchy and generous space let people scan dense records without feeling they're doing homework. One decision per screen.

**Two sides, one product.** Homeowners and contractors move between `/find`, `/shortlist`, `/brief`, `/i/:token`, `/roast` and `/pro`. Without decorative chrome there's nothing to drift. Every flow uses the same canvas, type and components, so nobody feels they changed apps.

## The values

1. **Content is the colour.** Warm paper canvas (`#FAF7F2`), white cards, warm charcoal ink (`#25211E`), warm grey for the second voice (`#675F59`), warm hairlines (`#E6DFD5`). If a screen needs colour to be interesting, the content isn't working yet.
2. **One warm brand colour, used rarely.** Haleo amber (`#F59E0B`) belongs to the mark, progress and the single most important fact on a screen. It is never a button colour, a label colour or a background wash.
3. **Actions are charcoal.** Primary buttons are `#222` with white text. Secondary actions are white with a hairline border. Each screen has one primary action, usually a sticky bar at the bottom.
4. **Two voices, a tight scale.** Headlines in Fraunces (500): the friend talking. Figtree for everything else, almost all of it between 12px and 26px. Hierarchy comes from weight (400 and 600, nothing else) and colour (charcoal against grey), not from size jumps. Oversized headings feel shouty and push the facts below the fold. A headline's "turn" ("Got a project in mind? Let's find the three who fit.") is said in the quieter grey. See the type scale below.
5. **Flat until it floats.** Cards sit on a 1px hairline with no shadow. Only things that float (menus, sticky bars, the one card you act on) get the lift (`0 6px 16px rgba(0,0,0,.12)`). No glows, gradients or tilts.
6. **Calm corners.** 12px for cards, inputs and photos; 16px for big panels; pills only for chips and toggles.
7. **Meaning colours mean something.** Green for a good sign, amber for "worth asking", red (`#C13515`) for stop. They're never used to decorate.
8. **Choices look like choices.** A question with options shows a radio dot, and the chosen card gets a charcoal border on a light grey (`#F7F7F7`) fill. A filled block reads as "go", so only real actions look like buttons.
9. **Motion confirms, never performs.** 200ms, ease-out, small distances. Things settle into place; nothing bounces, tilts or loops.
10. **Honest by construction.** Source badges (Public record, Their words, Their numbers, Our read) are part of the type system, not an afterthought. "Not checked" is styled as unknown (a grey ?), never as fine.

## Type scale

| Role | Size | Weight | Line height | Tracking | Colour | Class |
|---|---|---|---|---|---|---|
| Page title (h1) | 26px | 600 | 1.15 | -0.02em | `#222` | `text-h1`, `text-3xl` |
| Section heading (h2) | 22px | 600 | 1.2 | -0.015em | `#222` | `text-h2`, `text-xl` / `text-2xl` |
| Card title (h3) | 16px | 600 | 1.25 | -0.01em | `#222` | `text-card-title`, `text-lg` |
| Body | 15px | 400 (600 for the line that matters) | 1.45 | 0 | `#222` | `text-body`, `text-base` |
| Metadata | 14px | 400 | 1.35 | 0 | `#6A6A6A` | `text-meta`, `text-sm` |
| Micro-labels, badges | 12px | 600 | 1.33 | +0.01em | `#222` | `text-micro`, `text-xs` |

- **Weight and colour, not size.** On a contractor card, the name (16px, 600, charcoal) and "Latest Sep 2026" (14px, 400, grey) are nearly the same size. Contrast does the work.
- **Bold the anchor.** In "12 sign-offs on their latest 4 permits", the number is what people scan for. When a line leads with a number, set the number in 600 and the rest in 400.
- **Line height runs opposite to size.** 1.15 on 26px titles, so a two-line title reads as one block. 1.45 on 15px body, so the eye finds the next line.
- **Cap reading width** at 60–68ch (about 600px) for any paragraph.
- **Numbers line up.** `tabular-nums` is on by default, so permit counts, dates and prices stay aligned in lists and don't jitter when they change.
- **No 500, no 700.** Semibold is the only emphasis. Bold reads as heavy on high-DPI screens; save it for an alarm, and we don't have one.
- Body paragraphs never go above 16px. Display numbers (a stat, a price) may use 22–26px in `font-display`.

## Tokens (`src/index.css`, `tailwind.config.ts`)

| Token | Value | Use |
|---|---|---|
| `--background` | `#FAF7F2` | Every page: warm paper |
| `--card` | `#FFFFFF` | Cards, which sit on the paper |
| `--foreground`, `--primary` | `#25211E` | Text, primary buttons |
| `--muted-foreground` | `#675F59` | Secondary text, headline turns |
| `--secondary`, `--muted` | `#F6F2EB`, `#F3EEE6` | Selected cards, chips, quiet panels |
| `--border` | `#E6DFD5` | Hairlines |
| `--input` | `#CCCCCC` | Field borders |
| `--accent` | `#F59E0B` | Brand mark, progress, the one key fact |
| `--danger` | `#C13515` | Stop |
| `--ring` | `#222222` | Focus |
| `--radius`, `rounded-2xl` | 12px | Cards, inputs |
| `rounded-3xl` | 16px | Large panels |
| `shadow-soft` | near-flat | Default cards |
| `shadow-lift` | `0 6px 16px rgba(0,0,0,.12)` | Floating things only |

`--cream` and `--gradient-warm` now render as the paper canvas, so older pages pick it up. `--gradient-accent`, `--gradient-hero` and `shadow-warm` still render flat. Don't use them in new work.

## Spacing

Choice tiles (any grid of "pick one" cards with an icon) use `src/components/ChoiceTile.tsx`, so they look the same in every flow:

- 16px inside the tile (20px from `sm` up).
- The icon sits in a 40px rounded square (48px, amber, on the one lead tile).
- 12px from the icon to the title, 4px from the title to the hint. Title 16px semibold, hint 14px grey.
- Content sits at the top of the tile. Never push the icon and the words to opposite ends: the gap then changes with the hint's length.

## Before you add a screen

- Is the most important fact the first thing you see, in plain words?
- Is there exactly one primary action, in charcoal?
- Is amber used at most once, and on something that matters?
- Does every fact carry its source badge?
- Would it sit beside `/find`, `/shortlist` and `/pro` without looking like another app?

## Known gaps

- **Fixed (Dec 2026):** `/roast`'s gradient verdict card is now the flat four-part `VerdictCard` (docs/quote-verdict.md). Its tiles are tinted by meaning (sage for good, amber for watch, red for risk, grey for not checked), and the biggest finding sits in one charcoal panel: the one thing to read first.
- Share images and keepsakes (`HouseCard`, `HouseWrapped`, `BirthCertificate`, `shareImage.ts`) keep their own serif look on purpose: they're objects people post, not screens.
- The homepage hero story (`hero-story.css`) has its own stylesheet; fold it into the tokens.
- **On purpose:** the homepage's one headline (32–42px), its section titles (26–30px) and its price ($49 at 56–64px) go past the 26px cap. They are the five-second read: who we are for you, how it works, and what it costs. The price card is the one card you act on, so it's the one that floats (`shadow-lift`). The Haleo column in Why Haleo carries an 8% amber tint; the step numbers and the checks are charcoal and grey. Made-up examples (the verdict, the shortlist) sit on a `bg-muted` panel so they read as the product, not as more page.
- **On purpose:** the home-history card (`HistoryUnlock`) is the one dark panel with an amber button. It's the paid step, so it's allowed to stand apart, but it still earns attention with this home's own facts (its counts, its unfinished permits in red) and never with "issues found" or blurred teasers.

## The Permit Pilot

Haleo is the homeowner's **Permit Pilot**. It reads the city's permits and inspections, and gets them through the decision. A pilot is someone you trust with the trip because they know the route. That is the promise, and the mark carries it everywhere. The name lives in one place (`BRAND.role` in `src/lib/homeCopy.ts`); the mark is `src/components/brand/PermitPilot.tsx`:

| Piece | Looks like | Use it for |
|---|---|---|
| `PilotSeal` | A charcoal disc with an amber compass | The mark alone: next to a flag Haleo raised, on an avatar, as a list bullet for Haleo's finding |
| `PermitPilot` | The seal plus "Permit Pilot" in a pill, with an optional place | Eyebrows and bylines ("Permit Pilot · San José") |
| `PilotName` | The name with an amber marker stroke under it | The name inside a headline, once per page at most |
| `PilotNote` | A card with the seal, "Permit Pilot's read", then the words | Haleo's read on something, kept apart from the record |

Rules:
- **The seal means "Haleo read this and is telling you".** Never put it on a public-record fact. Those keep the "Public record" badge. A `PilotNote` is always our read, so it replaces "Our read" wherever the two would sit together.
- **One seal per moment.** Not on every line, or it stops meaning anything.
- **The voice stays first person plural, a friend talking:** "We read the city's files so you don't have to." Never "The Permit Pilot has analyzed…".
- **Amber stays rare.** The compass and the marker stroke are the only amber in a screen that also has a flag.
