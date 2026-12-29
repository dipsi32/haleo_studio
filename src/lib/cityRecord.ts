// The city's own record for a home (the city-record function, reading San
// José's public permit portal): every permit on the parcel with its scope,
// contractor and imaged documents, plus the lot's facts. When we have it, it
// replaces the open-data feeds as the house's permit history, which only
// carry current permits. Pure; tested in cityRecord.test.ts.
import type { ParcelHistory, ParcelPermit } from "./homeData";
import type { CityDoc } from "./homeRecord";

export type CityPermit = {
  permit: string;
  rsn: string;
  what: string;
  scope: string | null;
  type: string | null;
  work: string | null;
  sub: string | null;
  status: string | null;
  applied: string | null;
  issued: string | null;
  finaled: string | null;
  expires: string | null;
  contractors: string[];
  docs: CityDoc[];
  /** A construction permit the city inspects and signs off; false for approvals and records (tree removals, driveways, violations). */
  inspected?: boolean;
};

export type CityRecord = {
  found: boolean;
  property: {
    apn: string | null;
    zoning: string | null;
    lot: string | null;
    tract: string | null;
    facts: { label: string; value: string }[];
    documents: number;
  } | null;
  permits: CityPermit[];
  /** Why there's no record (found: false): the city has no property at this address, or more than one and we won't guess. */
  miss?: "none" | "ambiguous" | null;
};

/** What to say when the city's file isn't shown, true to why (city-record's `miss`; no record at all means it didn't answer). */
export const missNote = (city: CityRecord | null | undefined): { title: string; body: string; retry: boolean } => {
  if (city && !city.found && city.miss === "ambiguous")
    return {
      title: "The city keeps more than one property under this address.",
      body: "We can't tell which one is your home, so rather than show you someone else's permits, we're not showing a history for it. If there's a unit number, add it to the street and try again.",
      retry: false,
    };
  if (city && !city.found)
    return {
      title: "The city's permit portal has no property under this address.",
      body: "Check the house number and street. Some homes are filed under a neighboring or older address; we only show a history when we find this exact one.",
      retry: false,
    };
  return {
    title: "The city's full permit file didn't answer just now.",
    body: "Rather than show you a few recent permits as if they were the whole story, we're waiting for the full file. Give it a minute and try again.",
    retry: true,
  };
};

/** A city permit, in the shape the house report reads (with the city's extra detail riding along). */
export const fromCity = (c: CityPermit): ParcelPermit => ({
  permit_number: c.permit,
  type: c.type,
  subtype: c.sub,
  description: c.work,
  contractor: c.contractors[0] ?? null,
  valuation: null,
  issued_date: c.issued,
  final_date: c.finaled,
  status: c.status,
  is_open: c.inspected !== false && !c.finaled && !/expired|cancel|withdraw|closed/i.test(c.status ?? ""),
  is_expired_without_final: c.inspected !== false && /expired/i.test(c.status ?? "") && !!c.issued && !c.finaled,
  inspected: c.inspected,
  source: "city",
  what: c.what,
  scope: c.scope,
  contractors: c.contractors,
  docs: c.docs,
  applied: c.applied,
  expires: c.expires,
  rsn: c.rsn,
});

/**
 * The house's permit history: the city's full record when we have it (and
 * it found the house), else the open-data feeds. The street and the rest of
 * the saved lookup ride along either way.
 */
export const withCityPermits = (parcel: ParcelHistory | null, city: CityRecord | null): ParcelHistory | null => {
  // No answer from the city's file: only the open-data feeds, which are never the whole story.
  if (!city?.found) return parcel ? { ...parcel, full_record: false } : parcel;
  const permits = city.permits.map(fromCity);
  const base: ParcelHistory = parcel ?? {
    address_key: "",
    apn: city.property?.apn ?? null,
    permits: [],
    contractors: [],
    permit_count: 0,
    open_permit_count: 0,
    expired_without_final_count: 0,
    most_recent_permit_date: null,
    oldest_permit_date: null,
    lookup_succeeded: true,
    raw_response: null,
  };
  return {
    ...base,
    apn: base.apn ?? city.property?.apn ?? null,
    permits,
    permit_count: permits.length,
    contractors: [...new Set(permits.flatMap((p) => p.contractors ?? []))],
    lookup_succeeded: true,
    full_record: true,
  };
};

/** The document to open first: the permit itself if it was imaged, else the newest. */
export const primaryDoc = (docs: CityDoc[]): CityDoc | null =>
  docs.find((d) => /initial permit record|permit card|issued permit/i.test(d.kind)) ??
  docs.find((d) => /permits & applications/i.test(d.kind)) ??
  docs.find((d) => /plans/i.test(d.kind)) ??
  docs[0] ??
  null;
