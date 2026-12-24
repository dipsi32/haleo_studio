import { describe, expect, it } from "vitest";
import { looksLikeEmail, newFeedbackId, summarize, SURVEY, type FeedbackRow } from "./feedback";

const row = (o: Partial<FeedbackRow>): FeedbackRow => ({ id: "x", spot: "find_self", vote: "up", reasons: [], comment: null, email: null, path: null, created_at: "2026-12-24", ...o });

describe("feedback", () => {
  it("adds up each spot, with the share of thumbs up and the top reasons", () => {
    const s = summarize([
      row({ reasons: ["Saved me time"] }),
      row({ reasons: ["Saved me time", "Felt honest"] }),
      row({ vote: "down", reasons: ["Confusing"] }),
      row({ spot: "block" }),
    ]);
    expect(s[0]).toEqual({ spot: "find_self", label: "Find: reach them yourself", total: 3, up: 2, pct: 67, top: ["Saved me time (2)", "Felt honest (1)", "Confusing (1)"] });
    expect(s[1].label).toBe("Around the Block");
  });
  it("keeps the survey short: five reasons either way", () => {
    expect(SURVEY.up.reasons).toHaveLength(5);
    expect(SURVEY.down.reasons).toHaveLength(5);
  });
  it("checks an email loosely and makes uuids", () => {
    expect(looksLikeEmail("sam@x.com")).toBe(true);
    expect(looksLikeEmail("sam@x")).toBe(false);
    expect(newFeedbackId()).toMatch(/^[0-9a-f-]{36}$/);
  });
});
