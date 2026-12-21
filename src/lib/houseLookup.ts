// "What's on file for your house?" The free lookup: an address in, the
// home's permit record out. Pure helpers for the page (src/pages/House.tsx);
// tested in houseLookup.test.ts.
import type { Address } from "@/lib/intake";

/** San Jose ZIPs start 950/951. The permit record only covers San Jose for now. */
export const isSanJoseZip = (zip: string) => /^95[01]\d{2}$/.test(zip.trim());

/** A street worth looking up: a house number and a street name. */
export const looksLikeStreet = (s: string) => /^\s*\d+[a-z]?\s+\S+/i.test(s);

/**
 * Just the house number and street. People paste whole addresses into the street box
 * ("5343 Lenora Ave San Jose CA 95124"), and the city's portal can't find a street called
 * "Lenora Ave San Jose": it answers with nothing, and the page used to fall back to a
 * handful of permits. So the city, state and ZIP come off here, before any lookup.
 */
export const cleanStreet = (raw: string): string => {
  let s = raw.split(",")[0].replace(/[\u00a0\s]+/g, " ").trim();
  // Trailing words that are the place, not the street. Kept only while a number and a name remain.
  const tail = /\s+(\d{5}(?:-\d{4})?|ca|calif|california|usa|us|san\s+jos[eé]|sanjose|sj)\.?$/i;
  for (let i = 0; i < 6; i++) {
    // The place, or an apartment or unit ("Apt 2", "Unit B", "#12"): neither is the street's name.
    const next = s.replace(tail, "").replace(/\s+(?:(?:apt|apartment|unit|ste|suite)\.?\s*|#\s*)[\w-]+$/i, "")
      // A bare unit number after the street type: "165 Lewis Rd 11".
      .replace(/(\s(?:st|street|av|ave|avenue|dr|drive|rd|road|ln|lane|ct|court|wy|way|bl|blvd|cl|cir|circle|pl|place|lp|loop|py|pkwy|sq|tr|ter|cm|common|hy|hwy|ex|expy))\s+(?:\d+[a-z]?|[a-z])$/i, "$1")
      .trim();
    if (next === s || !looksLikeStreet(next)) break;
    s = next;
  }
  return s;
};

export const houseAddress = (street: string, zip: string): Address => ({
  street: cleanStreet(street),
  city: "San Jose",
  state: "CA",
  zip: zip.trim(),
});

/** The shareable link for a lookup: /house?street=…&zip=… */
export const houseUrl = (street: string, zip: string) =>
  `/house?${new URLSearchParams({ street: cleanStreet(street), zip: zip.trim() }).toString()}`;

/** What a neighbor gets when it's shared: the tool, never this person's address. */
export const SHARE_TEXT =
  "I just looked up the permits on file for my house, including anything the city never signed off. Free, takes a minute:";

/** The house's birth certificate: a printable, frameable history. */
export const certificateUrl = (street: string, zip: string) =>
  `/house/certificate?${new URLSearchParams({ street: cleanStreet(street), zip: zip.trim() }).toString()}`;
