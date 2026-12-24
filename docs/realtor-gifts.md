# Realtor gifts (`/realtor`, `/gift/:token`)

Realtors give clients their home's history: every permit the city has on the house, in plain words, saved to the client's Haleo account for good, with the realtor's name on it. Three free gifts to start; Realtor Pro ($99/month) makes them unlimited.

## Why
A closing gift that's useful the day something breaks, and that carries Haleo into a new homeowner's hands at the moment they start fixing things. Each gift is a homeowner who arrives already trusting the realtor who sent it (homeowner acquisition through realtors).

## Realtor flow (`src/pages/Realtor.tsx`)
1. **Signed out:** the pitch, three steps, a link to the sample history, and "Your first 3 are on us" → `/login?next=/realtor`.
2. **First visit:** "How should your gifts be signed?" Name (required), brokerage, phone, DRE number (all optional; the DRE number is for our records, never checked or shown).
3. **The desk:** credits left, then one form: the home (address suggestions), the client's name, their email (optional, only to fill in the realtor's own email), and a note. "Gift this home" spends a credit. "Or open it for yourself" spends a credit to open the history themselves (free if they already have it).
4. **Sent:** the message, written in their voice, with Text it (`sms:`), Email it (`mailto:`) and Copy link. Haleo never messages the client itself. A link to print the home's story as a keepsake for the closing card (`/house/certificate`).
5. **Sent list:** each gift as Sent, Opened or Claimed.
6. **Out of credits:** Realtor Pro checkout (`startCheckout({ kind: "realtor" })`).

## Client flow (`src/pages/GiftHome.tsx`)
"A gift from Pat Rivera, Compass" → "Sam, here's the story of 5343 Lenora Ave." → the note → what it is → **Claim it** (sign in; no card) → the home is saved to their account and the full history opens. Below the button, a first look: the home's story (aerial, first note in the city's file, permits, ground) read live from the city's record.
The realtor sees the same page with a "This is what Sam sees" line, and their views don't mark the gift as opened.

## Data (migration `20261224130000_realtor_gifts.sql`)
- `realtor_profiles`: name, brokerage, phone, DRE (unchecked), `credits_left` (default 3). Readable by its owner; written only through `save_realtor_profile`.
- `home_gifts`: token (128 random bits), realtor, home, client name and email, note, `on_plan`, `opened_at`, `claimed_by`, `claimed_at`. Readable by the realtor who sent it.
- `home_unlocks.source` now also allows `gift` and `credit`, so a claimed gift shows in the client's "Your homes" and passes `has_home_access`.
- Functions (security definer): `save_realtor_profile`, `gift_home` (spends a credit unless on Realtor Pro), `realtor_open_home`, `gift_preview` (public, marks opened), `claim_gift` (one person per gift; claiming again is fine). Credits can't be written directly. Anonymous sessions can't claim or gift.
- Verified locally against Postgres 16: three credits then `no_credits`; opening a home you already have is free; anonymous visitors and other accounts can't claim; the realtor's own preview doesn't mark opened.

## Metrics (`src/lib/analytics.ts`)
`realtor_profile_saved` (pitch_clicked, onboarded), `realtor_gift_sent`, `realtor_gift_shared` (text, email, copy, certificate), `realtor_credit_used`, `gift_opened`, `gift_claimed`.
The loop: **realtors onboarded → gifts sent → opened → claimed → claimed clients who start a project or buy another home's history**, and realtors who run out of credits and upgrade.
