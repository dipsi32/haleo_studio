import { describe, expect, it } from "vitest";
import { blockUrl, buildFeed, businessOf, findFor, freshness, headline, kindOf, placeOf, shareText, streetKey, viewOf, type FeedRow } from "./blockFeed";

// Real rows from San José's open permit data (owner and applicant fields left out here, as the feed's reader ignores them).
const row = (o: Partial<FeedRow>): FeedRow => ({ Status: "Active", SUBTYPEDESCRIPTION: "Single-Family", FINALDATE: null, FOLDERRSN: "1", ...o });
const ROWS: FeedRow[] = [
  row({ gx_location: "5342  LENORA AV  , SAN JOSE CA 95124-5716", CONTRACTOR: "ALLSTAR PLUMBING CORP  Sergio Alvarez", FOLDERNUMBER: "2026-142062-RS", FOLDERNAME: "(P) WH-R", WORKDESCRIPTION: "Sub-Trades Only", ISSUEDATE: "10/11/2026 12:00:00 AM" }),
  row({ gx_location: "5379  LENORA AV  , SAN JOSE CA 95124-5715", CONTRACTOR: "ARS AMERICAN RESIDENTIAL SERVICES  CRYSTAL RODRIGUEZ", FOLDERNUMBER: "2026-142744-RS", FOLDERNAME: "(ME) AC-E,AC,HP/M", WORKDESCRIPTION: "Sub-Trades Only", ISSUEDATE: "10/15/2026 12:00:00 AM" }),
  row({ gx_location: "1643  CORTE DE CALLAS   , SAN JOSE CA 95124-4802", CONTRACTOR: "HARRIS, BRYAN  Lorin Harris", FOLDERNUMBER: "2026-147241-RS", FOLDERNAME: "(P) WH-R", WORKDESCRIPTION: "Sub-Trades Only", ISSUEDATE: "11/12/2026 12:00:00 AM" }),
  row({ gx_location: "1608  ALMOND BLOSSOM LN  , SAN JOSE CA 95124-6432", CONTRACTOR: "TESLA ENERGY OPERATIONS  Nina Tarplin", FOLDERNUMBER: "2026-149713-SI", FOLDERNAME: "(BE) ESS,PVSF,BBI", WORKDESCRIPTION: "Photovoltaic & Stationary Storage Battery", SUBTYPEDESCRIPTION: "1 & 2 Family Residential", ISSUEDATE: "12/19/2026 12:00:00 AM" }),
  row({ gx_location: "14381  BERCAW LN  , SAN JOSE CA 95124-0028", CONTRACTOR: null, FOLDERNUMBER: "2018-115460-IR", FOLDERNAME: "FIRE DAMAGE SURVEY", WORKDESCRIPTION: "Fire", SUBTYPEDESCRIPTION: "Survey", ISSUEDATE: "4/30/2018 12:00:00 AM" }),
  row({ gx_location: "1673  MILROY PL  , SAN JOSE CA 95124-4723", CONTRACTOR: "LONG MA CONSTRUCTION INC  LONG LIU", FOLDERNUMBER: "2025-100329-RS", FOLDERNAME: "(BEPM 100%) MAIN RESIDENCE ADD/ALT", WORKDESCRIPTION: "Additions/Alterations", ISSUEDATE: "6/30/2026 12:00:00 AM" }),
  row({ gx_location: "15195  CLYDELLE AV 2 , SAN JOSE CA 95124", CONTRACTOR: "ARIA BUILD & CONSTRUCTION  AMIR MOEINI", FOLDERNUMBER: "2026-118441-RS", FOLDERNAME: "(BEPM100%) ATTACHED ADU", WORKDESCRIPTION: "New Construction", SUBTYPEDESCRIPTION: "ADU   Accessory Dwelling Unit", ISSUEDATE: "11/6/2026 12:00:00 AM" }),
  row({ gx_location: "99  ELSEWHERE ST  , SAN JOSE CA 95125", CONTRACTOR: null, FOLDERNUMBER: "2026-1-RS", FOLDERNAME: "(P) WH-R", WORKDESCRIPTION: "Sub-Trades Only", ISSUEDATE: "12/1/2026 12:00:00 AM" }),
];
const NOW = new Date("2026-12-24T12:00:00");
const feed = buildFeed(ROWS, [], "95124");

describe("reading the city's feed", () => {
  it("keeps home work in this ZIP only: no surveys, no other ZIPs", () => {
    expect(feed.map((i) => i.permit)).not.toContain("2018-115460-IR");
    expect(feed.map((i) => i.permit)).not.toContain("2026-1-RS");
    expect(feed).toHaveLength(6);
  });
  it("puts the city's codes in plain words", () => {
    expect(kindOf("(P) WH-R", "Sub-Trades Only").label).toBe("New water heater");
    expect(kindOf("(ME) AC-E,AC,HP/M", "Sub-Trades Only").label).toBe("Heat pump and AC");
    expect(kindOf("(BE) ESS,PVSF,BBI", "Photovoltaic & Stationary Storage Battery").label).toBe("Solar and a home battery");
    expect(kindOf("(BEPM 100%) MAIN RESIDENCE ADD/ALT", "Additions/Alterations").label).toBe("Addition and remodel");
    expect(kindOf("(BEPM100%) ATTACHED ADU", "New Construction").label).toBe("Backyard home (ADU)");
    expect(kindOf("(E) SC<=400", "Sub-Trades Only").label).toBe("Electrical panel upgrade");
    expect(kindOf("(B)  Reroof", "ReRoof").label).toBe("New roof");
    expect(kindOf("(P)", "Sub-Trades Only").label).toBe("Plumbing work");
  });
  it("names the business, never a person", () => {
    expect(businessOf("ALLSTAR PLUMBING CORP  Sergio Alvarez")).toBe("Allstar Plumbing Corp");
    expect(businessOf("TESLA ENERGY OPERATIONS  Nina Tarplin")).toBe("Tesla Energy Operations");
    expect(businessOf("HARRIS, BRYAN  Lorin Harris")).toBeNull();
    expect(businessOf("OWNER BUILDER")).toBeNull();
    expect(JSON.stringify(feed)).not.toMatch(/Sergio|Nina|Lorin|Crystal|Rodriguez/i);
  });
  it("tidies the address and keeps a unit off the street", () => {
    expect(placeOf("5342  LENORA AV  , SAN JOSE CA 95124-5716")).toEqual({ address: "5342 Lenora Ave", streetKey: "LENORA AVE", zip: "95124" });
    expect(placeOf("15195  CLYDELLE AV 2 , SAN JOSE CA 95124")).toEqual({ address: "15195 Clydelle Ave #2", streetKey: "CLYDELLE AVE", zip: "95124" });
    expect(streetKey("5343 Lenora Avenue")).toBe("LENORA AVE");
  });
});

describe("the page", () => {
  const v = viewOf(feed, "5343 Lenora Ave", NOW);
  it("puts your street first, then this week, then the rest", () => {
    expect(v.street.map((i) => i.address)).toEqual(["5379 Lenora Ave", "5342 Lenora Ave"]);
    expect(v.week.map((i) => i.address)).toEqual(["1608 Almond Blossom Ln"]);
    expect(v.rest).toHaveLength(3);
  });
  it("says what the ZIP is into, with the city's count", () => {
    expect(headline("95124", v)).toBe("95124 is in its hot-shower era: 2 water heaters underway.");
    expect(headline("95124", viewOf([], null, NOW))).toBe("It's quiet in 95124 right now.");
  });
  it("writes the post for the thread", () => {
    expect(shareText("Lenora Ave", "95124", v)).toBe(
      "What's being built around Lenora Ave right now, from the city's permits:\n5379 Lenora Ave: heat pump and ac\n5342 Lenora Ave: new water heater",
    );
  });
  it("says how fresh each one is", () => {
    expect(freshness("2026-12-19", NOW)).toBe("issued 5 days ago");
    expect(freshness("2026-10-11", NOW)).toBe("issued Oct 2026");
  });
  it("links a street and a ZIP, house number left off", () => {
    expect(blockUrl("5343 Lenora Ave", "95124")).toBe("/block?street=Lenora+Ave&zip=95124");
  });
  it("hands 'me too' to the hiring flow", () => {
    expect(findFor("roof", "New roof")).toEqual({ job: "roof", words: null });
    expect(findFor("heat-pump", "Heat pump and AC")).toEqual({ job: "other", words: "heat pump and ac" });
  });
});
