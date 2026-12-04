import { describe, expect, it } from "vitest";
import { permitRead } from "./permitRead";

describe("permitRead", () => {
  it("says nothing for 'something else'", () => {
    expect(permitRead({ parts: ["other"] })).toBeNull();
    expect(permitRead({ parts: [] })).toBeNull();
  });

  it("calls roof, ADU and system trades likely, by their nature", () => {
    expect(permitRead({ parts: ["roof"] })?.level).toBe("likely");
    expect(permitRead({ parts: ["adu"] })?.why).toMatch(/^Building a new unit/);
    expect(permitRead({ parts: ["electrical"] })?.level).toBe("likely");
  });

  it("a kitchen refresh is a maybe, until they mention a new layout", () => {
    expect(permitRead({ parts: ["kitchen"], fixes: ["Dated cabinets"] })?.level).toBe("maybe");
    const r = permitRead({ parts: ["kitchen"], fixes: ["Dated cabinets", "Layout doesn't work"] })!;
    expect(r.level).toBe("likely");
    expect(r.why).toMatch(/^You mentioned a new layout\./);
  });

  it("reads their own note", () => {
    const r = permitRead({ parts: ["bathroom"], note: "We want to knock down the wall to the closet and move the toilet" })!;
    expect(r.level).toBe("likely");
    expect(r.why).toMatch(/changing walls and moving things around/);
  });

  it("flooring or painting alone: probably not, from the records, never a rule", () => {
    const r = permitRead({ parts: ["flooring"] })!;
    expect(r.level).toBe("unlikely");
    expect(r.why).toBe("Flooring on its own rarely shows up in the city's permit records.");
    expect(permitRead({ parts: ["painting", "flooring"] })!.why).toMatch(/on their own/);
  });

  it("never states a rule as law", () => {
    for (const parts of [["kitchen"], ["roof"], ["fence"], ["bathroom"]] as const) {
      const r = permitRead({ parts: [...parts], fixes: ["Tiny shower"] })!;
      expect(`${r.headline} ${r.why} ${r.ask}`).not.toMatch(/\b(must|required|illegal|code requires|by law)\b/i);
    }
  });
});
