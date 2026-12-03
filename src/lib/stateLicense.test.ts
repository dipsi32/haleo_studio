import { describe, expect, it } from "vitest";
import { classWords, licenseLine, readStateLicense, type StateLicense } from "./stateLicense";

const now = new Date("2026-12-01");
const lic = (o: Partial<StateLicense> = {}): StateLicense => ({
  number: "1041837",
  via: "name",
  businessName: "URBAN PACIFIC BUILDERS INC",
  inList: true,
  status: "CLEAR",
  expires: "2028-06-30",
  classes: ["B", "C-36"],
  workersComp: "Workers' Compensation Insurance",
  ...o,
});

describe("the license line", () => {
  it("says active, what for, and how we know it's theirs", () => {
    expect(licenseLine(lic(), now)).toEqual({ value: "Active, for general building and plumbing. #1041837, matched by business name.", mark: "good" });
    expect(licenseLine(lic({ via: "own" }), now).value).toContain("#1041837, the number they gave");
  });
  it("says what workers' comp exempt means", () => {
    expect(licenseLine(lic({ workersComp: "Exempt" }), now).value).toMatch(/Exempt from workers' comp: no employees on the license\.$/);
  });
  it("flags an expired or inactive license, and one about to expire", () => {
    expect(licenseLine(lic({ expires: "2026-01-01" }), now)).toMatchObject({ mark: "note", value: "Not active on the state's list. #1041837, matched by business name." });
    expect(licenseLine(lic({ status: "SUSPENDED" }), now).mark).toBe("note");
    expect(licenseLine(lic({ expires: "2027-01-31" }), now)).toMatchObject({ mark: "plain", value: expect.stringMatching(/^Active, until Jan 2027/) });
  });
  it("never shows nothing as fine", () => {
    expect(licenseLine(null, now).mark).toBe("unknown");
    expect(licenseLine(undefined, now).mark).toBe("checking");
    expect(readStateLicense(lic({ via: "own", inList: false }), now)).toBe("unlisted");
    expect(licenseLine(lic({ via: "own", inList: false }), now).mark).toBe("unknown");
  });
  it("names classes in plain words", () => {
    expect(classWords(["B", "C-10", "C-36", "C-39"])).toBe("general building, electrical and plumbing");
  });
});
