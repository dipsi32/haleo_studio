import { describe, expect, it } from "vitest";
import { checksSummary, stateChecks, tidyCompany } from "./stateChecks";
import type { StateLicense } from "./stateLicense";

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
  bondCompany: "TRAVELERS CASUALTY AND SURETY CO OF AMERICA",
  wcCompany: "STATE COMPENSATION INSURANCE FUND",
  wcExpires: "2027-09-01",
  ...o,
});
const by = (rows: ReturnType<typeof stateChecks>, id: string) => rows.find((r) => r.id === id)!;

describe("license, bond, workers' comp", () => {
  it("all three on the list: said plainly, nothing to ask", () => {
    const rows = stateChecks(lic(), now);
    expect(rows.map((r) => r.mark)).toEqual(["good", "good", "good"]);
    expect(by(rows, "license").value).toBe("Active, for general building and plumbing. #1041837, matched by business name.");
    expect(by(rows, "bond").value).toMatch(/^On file, with Travelers Casualty and Surety Co of America\. The state's minimum is \$25,000/);
    expect(by(rows, "comp").value).toBe("Covered, with State Compensation Insurance Fund, through Sep 2027.");
    expect(rows.every((r) => !r.ask)).toBe(true);
    expect(checksSummary(rows)).toBe("All three are on the state's list.");
  });

  it("exempt from comp is worth asking, never shown as fine", () => {
    const comp = by(stateChecks(lic({ workersComp: "Exempt", wcCompany: null, wcExpires: null }), now), "comp");
    expect(comp.mark).toBe("note");
    expect(comp.ask).toMatch(/Will anyone besides you work on my home/);
  });

  it("an ended or ending comp policy says when, and asks", () => {
    expect(by(stateChecks(lic({ wcExpires: "2026-10-01" }), now), "comp")).toMatchObject({ mark: "note", value: expect.stringMatching(/ended Oct 2026/) });
    expect(by(stateChecks(lic({ wcExpires: "2027-01-15" }), now), "comp")).toMatchObject({ mark: "plain", ask: expect.stringMatching(/renewed before my project/) });
  });

  it("no bond on the list is a question, not a verdict", () => {
    expect(by(stateChecks(lic({ bondCompany: null }), now), "bond")).toMatchObject({ mark: "note", value: "None on the state's list.", ask: expect.stringMatching(/proof of your bond/) });
  });

  it("an inactive license asks for a newer one", () => {
    const rows = stateChecks(lic({ status: "EXPIRED", expires: "2025-01-01" }), now);
    expect(by(rows, "license")).toMatchObject({ mark: "note", ask: expect.stringMatching(/newer license/) });
    expect(checksSummary(rows)).toBe("One thing worth asking about.");
  });

  it("no license: bond and comp are not checked, never fine", () => {
    const rows = stateChecks(null, now);
    expect(rows.map((r) => r.mark)).toEqual(["unknown", "unknown", "unknown"]);
    expect(by(rows, "license").ask).toMatch(/license number/);
    expect(stateChecks(lic({ inList: false }), now).map((r) => r.mark)).toEqual(["unknown", "unknown", "unknown"]);
  });

  it("never claims more than the list says", () => {
    const words = [lic(), lic({ workersComp: "Exempt" }), lic({ bondCompany: null }), null].flatMap((l) => stateChecks(l, now)).map((r) => `${r.value} ${r.ask ?? ""}`);
    expect(words.filter((w) => /\b(verified|vetted|good standing|guaranteed|safe|insured for your job)\b/i.test(w))).toEqual([]);
  });

  it("tidies a surety's name", () => {
    expect(tidyCompany("NORTH AMERICAN SPECIALTY INSURANCE CO")).toBe("North American Specialty Insurance Co");
  });
});
