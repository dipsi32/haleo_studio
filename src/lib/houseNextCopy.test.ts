import { describe, expect, it } from "vitest";
import { HOUSE_NEXT } from "./houseNextCopy";
import { NEVER } from "./homeCopy";

const all = (v: unknown): string[] => (typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(all) : v && typeof v === "object" ? Object.values(v).flatMap(all) : []);

describe("/house, after the briefing", () => {
  it("asks why they came, with the four answers the strategy names", () => {
    expect(HOUSE_NEXT.intents.map((i) => i.id)).toEqual(["curious", "fix", "hire", "buysell"]);
  });

  it("never assumes a renovation, never overclaims", () => {
    for (const word of NEVER) expect(all(HOUSE_NEXT).filter((l) => new RegExp(`\\b${word}\\b`, "i").test(l)), word).toEqual([]);
  });

  it("says what a shared link holds: public records only", () => {
    expect(HOUSE_NEXT.share.privacy).toMatch(/the public record\. Nothing about you/);
  });
});
