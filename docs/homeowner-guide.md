# Haleo as the friend who knows your house

Status: plan (Dec 2026). Nothing here is built yet unless it says so.

## The insight

Nobody searches for "earthquake insurance retrofit discount" or "who owns my sewer lateral". People run into these things at a moment, usually a bad one: a letter from the city, a renewal notice with a bigger number, a tax bill they didn't expect, an inspector asking about a permit from 1987, the morning after a quake. Our job is to get there first, or at least to be the first place that makes sense of it.

So we don't build a features menu or a dashboard of 20 checks. Every item reaches a person in one of three ways, and all three share the same report and the same voice.

1. **Your house, read for you.** A person enters an address on `/house` (or Haleo already has it from a project). Haleo runs every check it can on that address and leads with **the three things a friend would tell you first**, ranked. Everything else waits below, grouped under four questions people actually ask. This extends the house report (`docs/house-report.md`), which already leads with a verdict and up to three next steps.
2. **Got something in hand?** This is the door people already use for a quote (`/roast`). We widen it to the other papers that land on them: a letter from the city, an insurance renewal, a property tax bill. They send a photo. Haleo tells them what it means for their house and what to do, with the message already written.
3. **Haleo texts you when it matters.** The moment comes to them. For example: the Brace + Bolt grant window opens, their permit moves, a policy renewal is 30 days out, a rebate is about to close. This builds on permit alerts (`docs/permit-watch.md`). Haleo texts and never calls.

**The rule that holds it together:** every item ends in something to do, and most of those flow into what Haleo already does. A retrofit, a sewer line or a panel swap becomes a scope, a shortlist and a bid check. The friend's advice and the business are the same motion. It is also how contractors meet Haleo: every one of those jobs is a bid request.

## The four questions

Their words, not ours. Each item shows the fact and where it came from (Public record / Their words / Our estimate), what it means for you, and the one thing to do next.

### Is my house safe?

| Item | What Haleo reads | What Haleo does | Data |
|---|---|---|---|
| **Earthquake readiness** | Year built, foundation (one question: "Steps up to your front door?", plus an optional crawlspace photo), any seismic retrofit permit on file, liquefaction and fault zone | "Built in 1952. We looked through all 14 permits, and none is a seismic retrofit." Then a retrofit scope, a shortlist, the Brace + Bolt window, and what the CEA premium discount takes (a signed verification form sent to your insurer, up to 25% for pre-1980 homes). | City permits, CGS (have both). CEA and EBB rules (public, re-check every season). |
| **Fire and flood zones, and the insurance gap** | FEMA flood zone, CAL FIRE severity zone | "A standard homeowners policy doesn't cover flood or earthquake damage. Here's what yours would need." | FEMA (have). CAL FIRE (public map). |
| **Old electrical panel** | Year built, a photo of the panel label | Names a Federal Pacific or Zinsco panel gently and suggests an electrician look at it. Never says "dangerous". | Their photo. |
| **Water heater strapping** | Photo | A five-minute fix that also counts toward the earthquake discount and the requirements at sale. | Their photo. |

### Is my house on record the way I think it is?

| Item | What Haleo reads | What Haleo does | Data |
|---|---|---|---|
| **Permits that never got a final inspection** | The home's permit history | "The 2009 bathroom permit expired before the city signed off. It'll come up when you sell or claim." Then a text to the original contractor, or the steps to close it. | City permits (have; partly shown today as "but no final"). |
| **Square footage check** | Their listing figure (they paste it), permit records, the assessor figure where we have it | "The listing says 1,850 sq ft. City permits put it at 1,620, and the 1998 addition has no final." Labelled as what each source says. No scraping Zillow or Redfin. | City permit SQUAREFOOTAGE field (dataset in `hidden-facts-research.md`). The assessor figure is paid per parcel. |
| **Zoning that limits what you can build** | Historic district, Eichler or PD zoning | Before they plan a second story: "Your street has its own design rules. Ask the city first." Links to the ADU check. | City GIS (public). |

### Am I paying more than I need to?

| Item | What Haleo reads | What Haleo does | Data |
|---|---|---|---|
| **Earthquake insurance discount and grant** | Same as earthquake readiness | The documents checklist and a message to the insurer, already written. The saving is "Ask your insurer", never a number we didn't read. | CEA, EBB. |
| **Rebates for the job you're already doing** | The project scope | "A heat pump water heater qualifies for rebates here. Ask each contractor to include the paperwork." | Program pages (public; re-check every quarter). |
| **The supplemental tax bill** | Purchase date and price (they tell us) | Warns new owners months before the bill arrives, and explains it in one line. | County rules (public). |
| **Property tax decline-in-value review** | Purchase year and price | Only when values have fallen since they bought. Shows how to ask the assessor, with the deadline. | County assessor (public). |

### What's going on around me?

| Item | What Haleo reads | What Haleo does | Data |
|---|---|---|---|
| **Building nearby** | Planning applications within a few blocks | "Your neighbor filed for an ADU in May." Says what it means for you, and how to comment if you want to. | City planning (public). |
| **Street tree, sidewalk and sewer lateral** | Owner duties for this kind of lot, sewer age from year built and permits | "In San José the sidewalk in front of your home is generally yours to repair." We check the code wording before shipping that line. | Municipal code, city data. |
| **Police calls logged on your block** | SJPD calls for service, at the hundred-block level | The same facts for every home. An allow-list of call types, small counts held back, no safety score, no adjectives. Fair housing first. | SJPD open data (CC0). |

**Left out on purpose:** Megan's Law listings (PC §290.46) and deaths in the home (Civ Code §1710.2). The legal risk outweighs the help.

## Who's reading changes what comes first

The house report already asks who's reading (*I live here*, *Planning a project*, *Buying or selling*). We add *Just moved in*. The facts stay the same; the top three change.

- **Just moved in or in escrow:** square footage, unfinaled permits, the supplemental tax bill, insurance gaps.
- **Planning a project:** permits the new work will bring up, zoning limits, rebates for this job.
- **Living here:** earthquake readiness, panel, water heater, what's being built nearby.
- **Selling:** permits to close before escrow, what's required at sale (strapping, smoke and CO alarms).

**The ranking:** consequence × deadline × money, and never more than three at the top. If nothing is worth worrying about, say so plainly: "Nothing urgent on your house. Here's what's worth knowing."

## Honesty, specific to this work

- Every fact carries its source badge. Anything we couldn't check is shown as "Not checked", never as fine.
- Program rules (CEA tiers, EBB amounts and ZIPs, rebates) are stored with the date we last read them, and show it. When that date is stale, the line says to check before relying on it.
- No savings, premiums or prices we didn't read. "Up to 25%, from CEA's own table" is fine. "You'll save $400" is not.
- No safety score or ranking of neighborhoods. The same facts for every address.
- Photos stay with the homeowner's project and are never shown to contractors without them choosing to send.

## Where it shows up

- **Nav, "Your home":** "Look up your house" becomes **"What to know about your house"**. Add **"Got a letter or a bill?"** beside "Check a quote". Keep the rest.
- **The homepage stays about hiring.** One quiet door line can point at the house report. The house report has its own front door.
- **Shareable cards, homeowner to homeowner:** "Is your house bolted? Check in 30 seconds" is the earthquake card made for a Nextdoor thread after a quake. It carries no address, just the tool.

## Build order

Start with the data we already hold, so each step ships something true.

1. **Earthquake readiness + unfinaled permits + the insurance gap.** We have year built, permits, CGS and FEMA. The pieces are the earthquake card, the "no final" call-out with the text to the contractor, and retrofit → scope → shortlist.
2. **The square footage check, tree, sidewalk and sewer, and rebates matched to the job.**
3. **"Got a letter or a bill?"** (photo → what it means → what to do), the supplemental tax warning, and *Just moved in*.
4. **Building nearby, police calls (with the safeguards above), the tax review, and what's required at sale.**
5. **Haleo texts** for each of the deadlines above, once Twilio is wired.

## What to measure

The new events go in `src/lib/analytics.ts`:

- `home_item_seen`
- `home_item_acted` (with the item id)
- `retrofit_scope_started`
- `letter_read`
- `home_card_shared`

The loops:

- **An item acted on that becomes a bid request.** This is homeowner → contractor, and pull.
- **Earthquake cards shared into threads.** This is homeowner → homeowner.
- **Contractors who claim a profile from a retrofit request.**
- **Repeat visits after a text.** The friend who stays.
