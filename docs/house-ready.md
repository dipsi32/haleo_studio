# Is the house ready? (build 1)

Two cards on the /house report, in "In short", next to the permit steps. Logic and words: `src/lib/homeReady.ts` (tested in `homeReady.test.ts`). Cards: `src/components/house/QuakeCard.tsx` and `CoverCard.tsx`.

## Order of "In short" (still three at most)

1. **Quake**, when the record says something useful.
2. **Close out** the newest permit that never got its final inspection.
3. **Watch** a permit underway.
4. **Insurance gap.**
5. Check the permits with no status.
6. Keep it.

An earthquake can cost the house. An unfinished permit comes up at the sale. A permit underway can expire. An insurance gap only shows once it's too late to fix.

An unfinished retrofit is said once, as the close-out step, not twice.

## Earthquake card

- **What it reads:** the permits. A retrofit permit is anything matching seismic, retrofit, "Brace & Bolt" (the city files these as "Brace & Bolt Std. Plan Set A"), cripple wall, or foundation/anchor bolt. It also reads the state's liquefaction and landslide map.
- **Retrofit signed off:** "Tell your insurer about your 2019 retrofit". Explains the CEA discount and the Dwelling Retrofit Verification form.
- **Retrofit never finished:** "Finish the 2015 earthquake retrofit permit".
- **No retrofit, or only a cancelled one, and the oldest permit is before 1979:** "Your house may not be ready for a big quake". We draw the line a year early because a 1979 permit could be the one that built the house. Then one question, "Is there a crawl space under your floor?", and two steps:
  - Brace + Bolt: are you on the ZIP list, and is registration open.
  - Tell the CEA once the retrofit is done.
- **Shown nothing:** no permits read, a retrofit underway (the watch step covers it), or nothing showing the house is older than 1980. We never say a house is safe or "earthquake-proof", and never guess the year it was built. The city doesn't publish it, so we say "Its oldest permit is from 1960".
- **Real example:** the test fixture `src/lib/fixtures/cityRecordSample.json` is a real San José record with names and numbers removed. It has 17 permits since 1960 and a Brace & Bolt permit applied for in 2021, then cancelled. The card says exactly that.

## Insurance card

- Opens with the Department of Insurance's own words: "Homeowners, renters, and condominium insurance policies do not cover damage from natural disasters such as earthquakes, floods, and landslides." Fire after a quake is the exception.
- Then the three maps (state, FEMA, CAL FIRE), each in a word or two.
- "Your current policy: Ask your insurer", badged Not checked. We don't read policies yet (that's build 3), and we never quote a premium.
- Then three questions for the insurer, ready to copy. The third fits the house: the retrofit discount, a FEMA flood zone, or whether flood cover makes sense.

## Program rules: where each came from, read December 2026

Re-read these and update `READ_ON` when a program year changes.

- **Brace + Bolt** (https://www.crmp.org/our-seismic-retrofit-programs/the-retrofits/ebb-retrofit):
  - A grant of up to $3,000, plus up to $7,000 more for households earning $94,480 or less.
  - "Only done on wood-framed, pre-1980 homes with a raised foundation."
  - A licensed contractor's retrofit typically costs $3,000 to $7,000.
- **Brace + Bolt ZIPs:** from the program's own API (`https://api.www.crmp.org/api/ProgramZipCodes/GetProgramZipCodes?ProgramType=EBB`).
  - 41 San José-area ZIPs are on it.
  - Not on it: 95013, 95114, 95115, 95137.
  - The program showed `isActive: false`, meaning registration closed. The card says so and links to the sign-up for the opening email.
- **CEA** (https://www.earthquakeauthority.com/california-earthquake-insurance-policies/earthquake-insurance-policy-premium-discounts):
  - Up to 25% off for retrofitted houses built before 1980.
  - Slab houses already get the lower rate.
- **CA Department of Insurance** (https://www.insurance.ca.gov/01-consumers/105-type/95-guides/03-res/eq-ins.cfm): the quote above.

The crawl-space answers are labelled Our read. They are drawn from the CEA's and the program's own descriptions.

## Share loop (homeowner → homeowner)

- **"Send the quake check"** sends `/quake-ready` with a line about the tool and no one's address. Event: `quake_check_shared`.
- **`/quake-ready`:**
  - "Is your house quake-ready? Check in 30 seconds."
  - One address box.
  - It opens their own report on the quake card (`/house?…&focus=quake`).
  - Events: `quake_ready_opened`, `quake_ready_started`.
- **Other events:**
  - `house_quake_answer`: the crawl-space answer.
  - `house_quake_program`: Brace + Bolt or CEA links opened.
  - `house_cover_copied`: insurer questions copied.

Metric: neighbors who arrive from a quake check and look up their own house (`quake_ready_started` ÷ `quake_check_shared`).
