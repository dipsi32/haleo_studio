# ADU planner (premium, coming soon)

On `/find`, when the job is an ADU or a garage turned into a home, a card follows the shortlist: **"Where would it go, and how big?** *We're building the planner that answers both, for your lot.*" It shows even when no contractor has ADU permits in the ZIP, because the bigger question still stands. Component: `src/components/find/AduPlannerSoon.tsx`. Words and questions: `src/lib/aduPlanner.ts`.

## Who's asking, and what's really on their mind

Nobody wants an ADU for its own sake. They want what it makes possible:
- a parent moving closer, with their own door;
- a grown kid who can't afford to rent nearby;
- rent that covers part of the mortgage;
- a place to work, or for guests.

Walking through it as that person, at the moment they've just seen three builders, the questions come in this order:

1. **Can I even?** Where on my lot could it go? Does the garage, the oak or the side yard rule it out?
2. **How big?** What's the most allowed on my lot, and what does my mom (or a renter) actually need?
3. **Which kind?** Detached, attached, or convert the garage: what each would take here.
4. **What would it look like?** Will it swallow the yard? Will the neighbors see in?
5. **What does it cost?** What did ADUs near me cost to build? This comes from permit job values, never an estimate we made up.
6. **How long?** From permit to move-in, from the city's own dates in their ZIP.

Questions behind those that the planner should answer later: parking, utilities (sewer line, electrical panel), privacy and windows facing neighbors, property tax, whether anything open on their own permit record needs closing first (already on `/find` under "Since you're here"), and rent.

## What the card does now

- **Who's it for?** This is optional: a parent, a grown kid, rental income, or guests or an office.
- **What would you want answered?** The six questions above. Where and how big start checked. Checking a question shows where its answer would come from, for example "Your lot's lines, San José's setbacks and what's already standing, drawn on your lot."
- **Tell me when it's ready.** Their email goes to the `waitlist` table with `project_type: adu_planner`. The message keeps who it's for, what they picked and their home (`interestNote`), so the first version answers what people actually asked. An email already on the waitlist still counts, and we tell them they're in.
- **Premium · coming soon**, with no price yet.

## Events

`adu_planner_viewed` (zip), and `adu_planner_interest` (who, wants, count, zip, again).

This is the PULL test for the planner: which questions get picked, for whom, and how many people leave an email after seeing their shortlist.

## How it'll be built

Rules decide, models draw. `aduRules.ts` and the parcel's geometry decide where it fits and how big. A vision model reads the aerial photo for what's standing. An image model renders it on their lot, labelled "An illustration, not a plan." Never "you can build here". Always "fits on paper under the San José rules we read; a designer confirms on site."
