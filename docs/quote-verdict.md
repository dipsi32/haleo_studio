# The quote verdict: four parts, never one green "Fair"

**Why (Dec 2026 review):** the quote check showed a big green "Fair." because the price sat inside a $144k–$348k range. The same quote had a front-loaded payment schedule, structural exclusions and a clause that waived the owner's claims on move-in. A homeowner who saw "Fair." could stop reading and sign. The verdict only tested price, but the real risk was in the scope, the payments and the contract language.

**Now:** `/roast` and the homepage example show one card (`src/components/quote/VerdictCard.tsx`):

- A headline that covers both price and terms: "Price looks fair. The terms don't." When nothing in the terms stands out it says so; it never says "fine".
- Four tiles: **Price** (in range, over range, below range, or *wide range* when the top is 1.8× the bottom or more), **Scope** (N gaps), **Payments** (front-loaded, deposit over the limit, tied to progress), **Contract** (N clauses to change). Anything not read says "Not checked" or "Not stated", in grey.
- **The biggest finding, free.** It's ranked: a deposit over California's legal limit first, then money due before work starts, then totals that don't add up, then clauses, then price, then gaps.
- A bar showing how much is paid before work starts.

Under it, **What to send them**: every finding written as a message to the contractor, with a copy button (`roast_ask_copied`). This replaced the model's "get two more itemized bids", which handed the work back to the homeowner.

**Who decides what.** The model reads the document (`roast-proposal`, `extractTerms`): payment steps as percents, what's excluded, up to four clauses (the contract's own words, what each means, what to ask), and the stated total and the sum of the lines. The verdict is decided in code (`supabase/functions/_shared/quoteVerdict.ts`, tested in `src/lib/quoteVerdict.test.ts`), so the same quote always gets the same call. The deposit limit is California's: $1,000 or 10% of the price, whichever is less (Business and Professions Code §7159.5).

**Older responses** without `verdict` (before the function is redeployed) show the price tile only. The other three tiles read "Not checked".

**Wording held back:** "passed inspection" (the city marks inspections done), any retention percentage (we say "a holdback until the final inspection"), and "fair" for the whole quote.

## Next

From the same review, in build order:

1. **Share the finding, not the score.** The share card shows the most surprising finding without names or numbers that identify anyone ("My contractor wanted 17% before any work started"). Add "Ask someone before you sign": a read-only link for a partner or friend with the summary and one question. This replaces the grid of eight social icons.
2. **Narrow the range.** Show what moves it (square feet, finish level, what's excluded) and let the homeowner adjust.
3. **Revision check.** Upload the revised quote; show what changed and which findings are still open.
4. **Payments tied to inspections.** Rewrite the schedule so each payment follows an inspection the city marks done, and export it as a counter-offer.
5. **Quotes near you.** Once enough anonymized quotes exist in a ZIP, show their median ("3 kitchen quotes checked on your street this year"). Only with real counts.
6. **Contractor record on the quote.** Read the name and license number off the quote and show the license and city record next to the verdict (`docs/owner-copilot-roadmap.md`, moat 3).
