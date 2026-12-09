import { describe, expect, it } from "vitest";
import { MIN_SAMPLE, median, sayDuration, timelineLine } from "./permitTimeline";
import { appliedOf, daysBetween, TIMELINE_WORDS } from "../../supabase/functions/_shared/permitTimeline";

describe("median", () => {
  it("takes the middle, or the mean of the two middles", () => {
    expect(median([5, 1, 3])).toBe(3);
    expect(median([1, 2, 3, 10])).toBe(2.5);
    expect(median([])).toBeNull();
  });
});

describe("sayDuration", () => {
  it("says it the way a person would", () => {
    expect(sayDuration(1)).toBe("about 1 day");
    expect(sayDuration(9)).toBe("about 9 days");
    expect(sayDuration(41)).toBe("about 6 weeks");
    expect(sayDuration(120)).toBe("about 4 months");
  });
});

describe("timelineLine", () => {
  const days = (n: number, d: number) => Array.from({ length: n }, () => d);

  it("stays quiet under the minimum sample", () => {
    expect(timelineLine({ days: days(MIN_SAMPLE - 1, 40), zip: "95124", permits: "kitchen permits" })).toBeNull();
  });

  it("gives one number when nearly every permit went through review", () => {
    const t = timelineLine({ days: days(34, 42), zip: "95118", permits: "ADU and addition permits", since: "2024-12-03" })!;
    expect(t.text).toBe("In 95118, ADU and addition permits took about 6 weeks from application to approval.");
    expect(t.detail).toBe("We counted this ourselves, from the city's application and approval dates on 34 recent permits issued since Dec 2024.");
  });

  it("says same-day approvals plainly", () => {
    const t = timelineLine({ days: [...days(22, 0), ...days(3, 30)], zip: "95125", permits: "roof permits" })!;
    expect(t.text).toBe("In 95125, most roof permits were approved the day they were applied for.");
    expect(t.so).toMatch(/ask them why yours would be different/);
  });

  it("splits a mix of over-the-counter and plan-review permits instead of one misleading median", () => {
    const t = timelineLine({ days: [...days(14, 0), ...days(10, 56)], zip: "95124", permits: "kitchen permits" })!;
    expect(t.text).toBe("In 95124, 6 in 10 kitchen permits were approved the day they were applied for. The ones that went through plan review took about 8 weeks.");
    expect(t.so).toMatch(/which kind yours will be/);
  });

  it("leaves out the plan-review number when that group is small", () => {
    const t = timelineLine({ days: [...days(15, 0), ...days(5, 56)], zip: "95124", permits: "kitchen permits" })!;
    expect(t.text).toBe("In 95124, 8 in 10 kitchen permits were approved the day they were applied for.");
  });
});

describe("appliedOf", () => {
  it("takes the earliest intake date on or before the issue date", () => {
    expect(appliedOf("2026-07-06", ["2026-06-30", "2026-09-23"], "2026-09-09")).toBe("2026-06-30");
    expect(appliedOf("2026-07-06", ["2026-09-23"], "2026-07-06")).toBe("2026-07-06");
    expect(appliedOf(null, [], "2026-07-06")).toBeNull();
  });
});

describe("daysBetween", () => {
  it("counts whole days and drops impossible ones", () => {
    expect(daysBetween("2026-07-06", "2026-09-09")).toBe(65);
    expect(daysBetween("2026-09-09", "2026-07-06")).toBeNull();
    expect(daysBetween(null, "2026-09-09")).toBeNull();
  });

  it("has words for the jobs it covers, and none for whole-home", () => {
    expect(TIMELINE_WORDS.kitchen).toContain("kitchen");
    expect(TIMELINE_WORDS.whole).toBeUndefined();
  });
});

describe("timelineLine stat", () => {
  const days = (n: number, d: number) => Array.from({ length: n }, () => d);
  it("leads with the wait when most go through review", () => {
    const t = timelineLine({ days: days(34, 150), zip: "95124", permits: "ADU and addition permits" })!;
    expect(t.stat).toEqual({ big: "~5 months", small: "for ADU and addition permits in 95124 to get approved" });
    expect(t.ask).toBe("The clock starts when they file. Ask each one when that'd be.");
  });
  it("leads with same-day when nearly all are", () => {
    const t = timelineLine({ days: days(25, 0), zip: "95125", permits: "roof permits" })!;
    expect(t.stat.big).toBe("Same day");
  });
  it("leads with the share when it's mixed", () => {
    const t = timelineLine({ days: [...days(14, 0), ...days(10, 56)], zip: "95124", permits: "kitchen permits" })!;
    expect(t.stat).toEqual({ big: "6 in 10", small: "kitchen permits in 95124 approved the same day" });
    expect(t.ask).toBe("The rest took ~8 weeks. Ask which yours is.");
  });
});
