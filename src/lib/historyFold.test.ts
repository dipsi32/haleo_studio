import { describe, expect, it } from "vitest";
import { foldLine, ON_SCREEN } from "./historyFold";

const rows = (years: (number | null)[]) => years.map((year) => ({ year }));

describe("the history's fold", () => {
  it("shows three on screen", () => expect(ON_SCREEN).toBe(3));
  it("says how many more, and how far back, are in the PDF", () => {
    expect(foldLine(rows([2025, 2021, 2016, 2015, 1989, 1960]), 3)).toBe("3 more permits, back to 1960, are in your PDF.");
    expect(foldLine(rows([2025, 2021, 2016, 2009]), 3)).toBe("1 more permit, back to 2009, is in your PDF.");
  });
  it("says nothing when everything is already on screen", () => {
    expect(foldLine(rows([2025, 2021]), 3)).toBeNull();
  });
  it("leaves the year out when none is known", () => {
    expect(foldLine(rows([2025, 2021, 2016, null]), 3)).toBe("1 more permit is in your PDF.");
  });
});
