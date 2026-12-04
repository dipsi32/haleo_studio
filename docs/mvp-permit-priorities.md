# MVP priorities: the permit features

Which permit features to build first, and why. Read with `docs/pmf-pull.md` (pull) and `docs/house-report.md` (what `/house` already does).

## The framework

We score each feature on three axes, 1 (weak) to 5 (strong):

1. **Painkiller urgency.** Does it solve an immediate financial, legal or anxiety-inducing deadline? In PULL terms: is there an *Unavoidable*?
2. **Data reliability.** Can we build it from San José's own records with no human in the loop and few messy edge cases? This axis guards principle 3: a wrong fact costs more than a missing feature.
3. **Marketplace synergy.** Does it naturally lead to hiring a contractor, the job Haleo exists to do?

Effort is listed separately, because a cheap vitamin is still a vitamin.

## The ranking

| Rank | Feature | Urgency | Reliability | Synergy | Total | Effort | Status |
|---|---|---|---|---|---|---|---|
| 1 | Address lookup and risk audit: open and expired permits, what's on file | 5 | 4 | 4* | **13** | Low (mostly built) | Live: `/house`, `/house/history`, the house card |
| 2 | Active remodel status and inspection alerts | 4 | 3 | 3 | **10** | Medium | Built: "Keep me posted" on `/house` (`docs/permit-watch.md`) |
| 3 | Bottleneck and timeline forecaster | 2 | 4 | 3 | **9** | Low | Built: one line on `/find` (`docs/permit-watch.md`) |
| 4 | Inspection sequence roadmap | 3 | 2 | 2 | **7** | Medium–high | Not built |
| 5 | Pre-submission permit readiness checklists | 2 | 1 | 1 | **4** | High | Not built; don't |

\* Synergy is 4 only with the close-out bridge described below, now built (`docs/permit-watch.md`). Without it, the audit is a one-time lookup and scores 2.

## What the ranking really says

**The painkiller is the unfinished permit, not the lookup.** "3 earlier permits were never signed off" is the one fact on a home's record that comes with a deadline. A buyer has a closing date. A seller has a disclosure. A homeowner starting a remodel will have an inspector walk through, and that inspector can ask for old permits to be closed out first. Everything else on the record is interesting; this is unavoidable.

**An open permit is a job.** This is what fixes the "one-time use" problem in the original framing. Someone has to get an expired permit finaled: the original contractor, or someone who does that kind of work. So the risk audit shouldn't end at "here's your problem". It should end at "here's who can close it out", which leads straight into contractor matching. That one bridge takes the audit from "high acquisition, one-time use" to "high acquisition that leads to hiring".

**Alerts are the retention play, but only for people already mid-remodel.** They're second because the pain is real (Is my contractor actually getting this inspected?) but narrower, and the data has to be fresh enough to beat the contractor's own update. Build alerts after the audit's close-out bridge, and start with the cheapest honest version.

**The forecaster is a line, not a feature.** "Permits like yours in 95124 took about 6 weeks to issue" makes a contractor card smarter, but nobody signs up for it. Ship it as one sentence inside `/find`, not as a page.

**The roadmap and the checklists break principle 3.** Each requires stating rules (which inspections a job needs, which documents a submission needs) that vary by scope and that we can't read from the record. One wrong guess undermines the trust everything else depends on. The checklists also serve DIYers and contractors pulling their own permits, which isn't who we're building for.

## What to build, in order

### Now: close the loop on unfinished permits (feature 1, finished)

Most of feature 1 is live. What's missing is the move from "you have a problem" to "here's who closes it".

1. **Name the deadline.** On `/house`, when a permit is unfinished, lead with what it means for this reader (`?for=deal|project|owner`). Buying: "Ask the seller to get these finaled before closing." Remodeling: "An inspector on your new permit can ask for these first." Phrase both as questions to ask, never as code rules.
2. **Who did it.** Show the contractor on each open permit, from the record, with a one-tap message: "When is the final inspection booked?" (The text already exists as a `/house` action; make it the main action when there's an open permit.)
3. **Who can close it.** If the original contractor is gone or silent, offer "Find someone to close this out", which opens `/find` with the address and the permit's kind of work filled in. This is the bridge.
4. **Keep the $19 history** (`/house/history`) as the step for people who want every document.

**Measures:** `house_lookup` → open-permit lookups → close-out taps → `/find` starts from a house → bid requests sent. The YC number is **lookups that become bid requests**.

### Next: watch my permit (feature 2, narrowed)

Start with the version that needs no address-to-APN work: the homeowner already has a permit on `/house`.

1. **"Tell me when this changes."** One tap on an active permit. We check it daily and email in plain words: "Your framing inspection passed on Tuesday" or "This permit expires in 30 days with no final."
2. **The contractor gets it too, if they're on Haleo.** Accountability that doesn't feel like surveillance is a contractor-side loop as well.
3. **Freshness, measured (Dec 3, 2026):** the open-data feeds refresh once a day, but the city's permit portal is effectively live (6 of 40 sampled permits had inspections closed that same day). Alerts read the portal every three hours.

**Measures:** permits watched, alert emails opened, repeat visits, alerts that lead to `/find` (expiring with no final).

### Then: the timeline line (feature 3)

One sentence on `/find`: the median time from application to issue, and from issue to final, for permits of this kind in this ZIP over the last two years, labelled "Our read" with the sample size. Hide it when the sample is under 20.

**Measures:** none on its own. Watch whether `/find` completion moves.

### Not now

- **Inspection roadmap (4).** Revisit only in the honest, record-based form: "Permits like yours here usually had these inspections", from what the city actually logged, labelled "Our read". Never "you need".
- **Readiness checklists (5).** Don't build. They serve the wrong user and depend on documents we can't read reliably.

## Open questions to settle with real users

- **Does an open permit actually stall closings in San José?** Ask three local agents and two escrow officers before we write copy that implies it. Until then the copy asks questions; it doesn't warn.
- **"System ages" (roof, water heater, HVAC).** The record only knows *permitted* work. "Last permitted roof work: 2016" is honest. "Your roof is 10 years old" is not. We'll show the first and never the second.
- **Who pays?** The $19 history is the one priced thing. Test whether a close-out bundle (history plus a contractor brief written for the close-out) converts better than the history alone.
