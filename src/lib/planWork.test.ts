import { describe, expect, it } from "vitest";
import { unsigned, unsignedLine } from "./planWork";

describe("unsigned", () => {
  it("counts expired and open permits, with their years in order", () => {
    expect(unsigned([{ state: "finaled", year: 2001 }, { state: "expired", year: 2004 }, { state: "open", year: 1998 }, { state: "expired", year: 2004 }])).toEqual({ n: 3, years: [1998, 2004] });
  });
});

describe("unsignedLine", () => {
  it("says nothing when every permit is signed off", () => {
    expect(unsignedLine([{ state: "finaled", year: 2001 }])).toBeNull();
  });
  it("says one in words", () => {
    expect(unsignedLine([{ state: "expired", year: 2004 }])).toBe("One permit here doesn't have a final sign-off yet (2004).");
  });
  it("lists a few years, or a range for many", () => {
    expect(unsignedLine([{ state: "expired", year: 2004 }, { state: "open", year: 1998 }])).toBe("Two permits here don't have a final sign-off yet (1998, 2004).");
    expect(unsignedLine([1990, 1995, 2000, 2010].map((year) => ({ state: "expired", year })))).toBe("Four permits here don't have a final sign-off yet (1990 to 2010).");
  });
  it("leaves the years out when the record has none", () => {
    expect(unsignedLine([{ state: "open", year: null }])).toBe("One permit here doesn't have a final sign-off yet.");
  });
});
