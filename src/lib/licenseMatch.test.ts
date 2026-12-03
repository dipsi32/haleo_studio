import { describe, expect, it } from "vitest";
import { classesOf, licenseRow, matchByName, nameKey, nameKeys } from "../../supabase/functions/_shared/licenseMatch";

describe("nameKey", () => {
  it("ignores case, punctuation, '&' and legal suffixes", () => {
    expect(nameKey("BAY BUILDERS & REMODELING, INC.")).toBe("bay builders and remodeling");
    expect(nameKey("Bay Builders and Remodeling")).toBe("bay builders and remodeling");
    expect(nameKey("The Remodel Nest LLC")).toBe("remodel nest");
    expect(nameKey("O'Brien Construction Co.")).toBe("obrien construction");
  });
  it("keeps words that tell businesses apart", () => {
    expect(nameKey("Co Builders")).toBe("co builders");
    expect(nameKey("ELITE CONSTRUCTIONS")).not.toBe(nameKey("ELITE CONSTRUCTION"));
  });
  it("answers to both sides of a dba", () => {
    expect(nameKeys("SMITH JOHN DBA BAY CREST BUILDERS")).toEqual(["smith john dba bay crest builders", "smith john", "bay crest builders"]);
  });
});

describe("the county download", () => {
  it("reads a row into what we store", () => {
    expect(
      licenseRow({
        LicenseNumber: 960675,
        BusinessType: "Sole Owner",
        BusinessName: "BAY WIDE PLUMBING HEATING AND AIR",
        "ZIP Code": "94579",
        County: "Alameda",
        IssueDate: "05/05/2011",
        ExpirationDate: "05/31/2027",
        "Classification(s)": " A | B | C20 | C36",
        Status: " CLEAR",
        WorkersCompCoverageType: "Exempt",
        ExpirationDate1: null,
      }),
    ).toMatchObject({ license_number: "960675", issue_date: "2011-05-05", expiration_date: "2027-05-31", classifications: ["A", "B", "C-20", "C-36"], license_status: "CLEAR", wc_coverage: "Exempt" });
  });
  it("skips a row without a license number", () => {
    expect(licenseRow({ LicenseNumber: "", BusinessName: "X" })).toBeNull();
  });
  it("spells classes the board's way", () => {
    expect(classesOf(" B | C-6 | C61/D41")).toEqual(["B", "C-6", "C-61/D41"]);
  });
});

describe("matchByName", () => {
  const licenses = [
    { license_number: "1", business_name: "BAY BUILDERS & REMODELING INC" },
    { license_number: "2", business_name: "ELITE CONSTRUCTION" },
    { license_number: "3", business_name: "ELITE CONSTRUCTION" },
    { license_number: "4", business_name: "NGUYEN TAN DBA SUNRISE ROOFING" },
  ];
  it("matches only when exactly one license carries the name", () => {
    const r = matchByName(
      [
        { id: "a", name: "BAY BUILDERS & REMODELING" },
        { id: "b", name: "Elite Construction" },
        { id: "c", name: "Sunrise Roofing" },
        { id: "d", name: "Nobody Builders" },
      ],
      licenses,
    );
    expect(r.matches).toEqual([
      { contractor_id: "a", license_number: "1", matched_name: "BAY BUILDERS & REMODELING INC" },
      { contractor_id: "c", license_number: "4", matched_name: "NGUYEN TAN DBA SUNRISE ROOFING" },
    ]);
    expect(r).toMatchObject({ ambiguous: 1, unmatched: 1 });
  });
  it("won't match on a name too short to mean anything", () => {
    expect(matchByName([{ id: "a", name: "ABC" }], [{ license_number: "9", business_name: "ABC" }]).matches).toEqual([]);
  });
});
