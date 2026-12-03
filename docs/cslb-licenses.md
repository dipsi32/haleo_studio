# State licenses (CSLB), matched by business name

San José's permit records name contractors but carry no license numbers (`fetch-sj-permits` stores a placeholder, `SJ-<name>`). Before this, every card said "License: not checked", which was the biggest gap in what we could tell a homeowner.

## Where the data comes from

The Contractors State License Board publishes its licensees by county and classification on its data portal ("List by County", one .xlsx per request). Each row has the license number, business name, address, phone, issue and expiry dates, classifications, status, bond company and workers' comp coverage. The lists hold only licenses that are current or expired-but-renewable.

We load eight counties (Santa Clara, Alameda, San Mateo, Santa Cruz, Contra Costa, San Francisco, San Benito, Monterey) across the 30 classifications homeowners hire for. That's about 32,000 licenses. Going statewide added little (245 vs 224 matches on 708 contractors) and doubled the ambiguous names.

## How a contractor gets a license

`import-cslb-bulk` (admins only):

1. `plan` lists the counties and classes.
2. `load` loads one county × class into `cslb_licenses` (`data_source = 'bulk_import'`). The state's firewall sometimes refuses a request; the function retries, and the admin page reports any it couldn't get.
3. `match` rebuilds `contractor_license_matches`.

Run it from **/admin → State licenses → Refresh licenses**. It takes about ten minutes. Run it after deploying, then monthly.

Matching (`_shared/licenseMatch.ts`, tested in `src/lib/licenseMatch.test.ts`):

- Names are compared after cleaning: case, punctuation, "&"/"and", and legal suffixes (Inc, LLC, Corp, Co…) don't count. Each side of a "DBA" counts as a name.
- A match counts only when exactly one license carries that name. Two licenses sharing a name match neither. We don't guess.
- A number the contractor gave us (a real `license_number`, or `claimed_license_number` from claiming a profile) always wins over a name match.

On the December 2026 lists: 224 of 708 San José contractors match one license, 14 are ambiguous. That includes the top-ranked remodelers in 95124 (Ap & H, Aria Build, Quartz, California Bay Builders).

## What the homeowner sees

`useStateLicense` → `licenseLine` (`src/lib/stateLicense.ts`), the same on every contractor card (/find, the house page) and the contractor page:

- "Active, for general building and plumbing. #1041837, matched by business name." Classes are in plain words, never codes.
- "Exempt from workers' comp: no employees on the license." is added when that's what the state's list says.
- "Active, until Jan 2027" when it expires within 90 days.
- "Not active on the state's list" when it has expired or isn't clear.
- "No license matched by name yet. Ask for their number; it takes them seconds." when there's no match. Never shown as fine.

The contractor page links to the license on the state board's site and suggests asking: "Is your CSLB license #… ? I found it by your business name."

## Limits, said plainly

- The county lists don't include disciplinary actions. A name-matched license reads "Active on the state's list", not "in good standing". The link to the board's page shows complaints.
- Contractors based outside these counties, and people filed by their own name, often won't match.
