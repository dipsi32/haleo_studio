# The homepage (`/`)

## What it's for

One breath: **Finding a contractor is easy. Hiring the right one is the hard part.** Then what Haleo does about it, shown, and one button: **Start with my project**.

## Why it changed (tester, Dec 2026)

A homeowner in her 50s, remodeling, couldn't tell what the old page was for. What she said, and what we did:

| She said | Now |
|---|---|
| "I don't see what I want immediately, am I in the right place?" | The headline names the job (hiring, not finding) and the button says what happens next. |
| "Day 41, I don't understand it." The race read as clutter and as a younger person's page. | The "Day 41" story (`TwoWays`) is gone. No animation to decode. |
| "Find kar lenge. Hire nahi karenge." (People can find 20 names online. Hiring is the problem.) | The page leads with the $49 work: scope, bids, reading every bid, the home's history, the permit watch (`OFFER`). |
| "Before paying, I want to see an example. Like a picture on a menu." | Every step in "What we do for you" has a small picture of what it looks like, labelled as a made-up kitchen (`components/home/WhatWeDo.tsx`). |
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
2. What we do for you (`WhatWeDo`), sticky beside the promise on a laptop.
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
