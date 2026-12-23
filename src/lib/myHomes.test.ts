import { describe, expect, it } from "vitest";
import { homeHistoryUrl, sortHomes } from "./myHomes";

describe("sortHomes", () => {
  it("puts the newest home first and drops rows without an address", () => {
    const out = sortHomes([
      { address_key: "a", street: "5343 Lenora Ave", zip: "95124", unlocked_at: "2026-12-01T00:00:00Z" },
      { address_key: "b", street: "4931 Gattucio Dr", zip: "95124", unlocked_at: "2026-12-20T00:00:00Z" },
      { address_key: "c", street: "", zip: "95124", unlocked_at: "2026-12-21T00:00:00Z" },
    ]);
    expect(out.map((h) => h.addressKey)).toEqual(["b", "a"]);
  });
});

describe("homeHistoryUrl", () => {
  it("opens the home's full history", () => {
    expect(homeHistoryUrl({ street: "5343 Lenora Ave", zip: "95124" })).toBe("/house/history?street=5343+Lenora+Ave&zip=95124");
  });
});
