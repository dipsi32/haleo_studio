# The owner-side copilot: what's built, what's next

The idea (Dec 2026): builders have tools to level bids and write estimates (Procore and others for big general contractors; estimating tools for residential contractors). Almost nobody works for the homeowner across the whole job. A chat app can read one pasted PDF. It can't see the house, the contractor's record, local prices, or what happens after signing. Haleo's edge is **state** (it keeps the project), **records** (city, state, permit values), and **the other side** (contractors get what the homeowner sends).

**The rule for copy:** say only what runs today. Each moat below goes on the homepage when it ships, not before (`src/lib/homeCopy.ts`, `docs/homepage.md`).

| Moat | Today | Next step |
|---|---|---|
| 1. Check bids against the plans | Not built. Bids are read on their own. | Upload plan sheets with the bids; pull windows, doors, fixtures and structural callouts; flag what's drawn but not priced ("beam on S-2, not in Bid B"). |
| 2. Level bids to one all-in number | Backlogged. Uploads don't reach the compare page, and comparison is by trade. | One table per project: each bid's base, plus a local plug number for what it leaves out, so totals line up. Toggle "I already bought the cabinets" and it recalculates. Plug numbers come from permit values in the ZIP and cost guides, labelled "Our estimate". |
| 3. License, bond, workers' comp, permits | Partly. The state license shows on a contractor's profile when we have their number; the San José record is live (docs/contractor-city-record.md). | Read the name and license number off the bid; run the pass/fail checks (class for the job, bond, workers' comp exemption on a job that needs a crew, discipline). "Not checked" is never "fine". |
| 4. Ask, track, and check the revision | Partly. Questions are drafted to copy or send by text or email. | A link the contractor opens to answer or price each question; when the revised bid comes back, show what changed and whether the risky lines are gone. |
| 5. After signing: draws and lien waivers | Partly. Permit watch tells the homeowner when the city updates their permit. | Turn the payment schedule into steps gated on the city marking each inspection done; ask for conditional and unconditional lien waivers; check change orders against the contract. |

**Order:** 3 and 2 first (they make the shortlist and the bids trustworthy, from data we hold), then 4 (it's also how contractors meet Haleo), then 1, then 5.

**Not to say yet:** "bid leveling", "apples to apples", "verified", "passed inspection" (the city marks inspections done; it doesn't publish pass or fail for every step), and any saving we haven't measured.
