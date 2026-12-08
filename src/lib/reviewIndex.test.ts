import { describe, expect, it } from "vitest";
import { addressKey, childPrefixes, inReview, pickDue, reviewRow, reviewWordsFor, seedPrefixes, streetKey, type Prefix } from "../../supabase/functions/_shared/reviewIndex";

// Trimmed from the portal's permit search for "2026-1282".
const rec = (over: Record<string, unknown> = {}, status = "Under Review") => ({
  folder: { year: "26", sequence: "128256", type: "DW", inDate: "07/20/2026", issueDate: null, rsn: "2196777", ...over },
  property: { address: { houseNumber: "2154", street: "LOS GATOS-ALMADEN", streetType: "RD", zipcode: "95124-5420" } },
  validStatus: { description: status },
  validSub: { description: "Driveway" },
});

describe("streetKey", () => {
  it("agrees on how people type it and how the city stores it", () => {
    expect(streetKey("Los Gatos-Almaden Rd")).toBe("LOS GATOS ALMADEN");
    expect(streetKey("LOS GATOS-ALMADEN")).toBe("LOS GATOS ALMADEN");
    expect(streetKey("Ilikai Avenue")).toBe("ILIKAI");
    expect(streetKey("N 1st St.")).toBe("1ST");
    expect(streetKey("The Alameda")).toBe("THE ALAMEDA");
    expect(streetKey("Main St Apt 4")).toBe("MAIN");
    expect(streetKey("Court")).toBe("COURT");
  });
  it("reads the house number off a typed address", () => {
    expect(addressKey("1553 Ilikai Ave")).toEqual({ house: "1553", key: "ILIKAI" });
    expect(addressKey("Ilikai Ave")).toBeNull();
  });
});

describe("reviewRow", () => {
  it("keeps a permit in review, with its full number, address and when it was filed", () => {
    expect(reviewRow(rec(), 2026, "2026-1282")).toEqual({
      permit_number: "2026-128256-DW",
      prefix: "2026-1282",
      folder_rsn: "2196777",
      house_number: "2154",
      street_key: "LOS GATOS ALMADEN",
      street: "2154 Los Gatos-Almaden Rd",
      zip5: "95124",
      what: "Driveway",
      status: "Under Review",
      filed: "2026-07-20",
    });
  });
  it("drops issued, finished and cancelled permits, and ones with no address", () => {
    expect(reviewRow(rec({}, "Under Inspection"), 2026, "p")).toBeNull();
    expect(reviewRow(rec({}, "Cancelled"), 2026, "p")).toBeNull();
    expect(reviewRow(rec({ issueDate: "12/02/2026" }, "Ready to Issue"), 2026, "p")).toBeNull();
    expect(reviewRow({ ...rec(), property: { address: { houseNumber: null, street: "SAN FERNANDO" } } }, 2026, "p")).toBeNull();
  });
});

describe("statuses", () => {
  it("knows which mean still with the city", () => {
    for (const s of ["Intake", "Under Review", "Technical Review", "Ready to Issue", "Review Complete - Fees Due", "Tech Rev Complete", "New"]) expect(inReview(s)).toBe(true);
    for (const s of ["Issued", "Permit(s) Issued", "Under Inspection", "Finaled", "Cancelled", "Complete", "Expired"]) expect(inReview(s)).toBe(false);
  });
  it("says them plainly", () => {
    expect(reviewWordsFor("Intake")).toBe("just filed");
    expect(reviewWordsFor("Technical Review")).toBe("in plan review");
    expect(reviewWordsFor("Review Complete - Fees Due")).toBe("reviewed, with fees due");
  });
});

describe("prefixes", () => {
  it("walks a year in blocks", () => {
    expect(seedPrefixes(2026)[148]).toBe("2026-148");
    expect(childPrefixes("2026-148")[3]).toBe("2026-1483");
  });
});

describe("pickDue", () => {
  const now = new Date("2026-12-08T12:00:00Z");
  const p = (prefix: string, over: Partial<Prefix> = {}): Prefix => ({ prefix, year: Number(prefix.slice(0, 4)), rows: 80, in_review: 0, newest: "2026-11-01", checked_at: "2026-12-08T11:30:00Z", ...over });
  const ago = (h: number) => new Date(now.getTime() - h * 3600e3).toISOString();

  it("reads unread blocks first, the thousand-number ones before the hundreds", () => {
    const { due } = pickDue([p("2026-1483", { checked_at: null, rows: null }), p("2026-148", { checked_at: null, rows: null })], now, 5);
    expect(due.map((d) => d.prefix)).toEqual(["2026-148", "2026-1483"]);
  });

  it("watches where new filings land: the newest block and the two after it", () => {
    const { due, add } = pickDue([p("2026-1499", { checked_at: ago(2) }), p("2026-1500", { checked_at: ago(2) })], now, 10);
    expect(add.map((a) => a.prefix)).toEqual(["2026-1501", "2026-1502"]);
    expect(due.map((d) => d.prefix)).toEqual(["2026-1501", "2026-1502", "2026-1500"]);
  });

  it("rereads blocks with permits in review every three days, quiet ones every two weeks, and leaves old ones alone", () => {
    const blocks = [
      p("2026-1300", { in_review: 4, checked_at: ago(80) }),
      p("2026-1301", { in_review: 4, checked_at: ago(10) }),
      p("2026-1302", { checked_at: ago(400) }),
      p("2026-1303", { checked_at: ago(400), newest: "2025-06-01" }),
      p("2026-1500"),
    ];
    expect(pickDue(blocks, now, 10).due.map((d) => d.prefix)).toEqual(["2026-1501", "2026-1502", "2026-1300", "2026-1302"]);
  });

  it("stays within the budget", () => {
    const blocks = Array.from({ length: 100 }, (_, i) => p(`2026-${String(1000 + i)}`, { checked_at: null, rows: null }));
    expect(pickDue(blocks, now, 40).due).toHaveLength(40);
  });
});
