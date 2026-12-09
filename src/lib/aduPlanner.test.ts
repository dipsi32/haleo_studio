import { describe, expect, it } from "vitest";
import { ADU_QUESTIONS, interestNote } from "./aduPlanner";

describe("ADU planner", () => {
  it("leads with where and how big", () => {
    expect(ADU_QUESTIONS.slice(0, 2).map((q) => q.key)).toEqual(["where", "size"]);
  });
  it("keeps what they asked with their email", () => {
    expect(interestNote({ who: "parent", wants: ["where", "size"], zip: "95124", street: "123 Sample St" })).toBe(
      "ADU planner. For: A parent. Wants: where, size. Home: 123 Sample St, 95124.",
    );
    expect(interestNote({ who: null, wants: [], zip: "95124", street: "123 Sample St" })).toBe("ADU planner. For: not said. Wants: not said. Home: 123 Sample St, 95124.");
  });
});
