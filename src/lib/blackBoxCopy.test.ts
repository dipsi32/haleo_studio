import { describe, expect, it } from "vitest";
import { ALL_HOUSE_COPY, PAYWALL, pilotRead } from "./blackBoxCopy";
import type { HistoryPeek } from "./historyPeek";

const peek = (p: Partial<HistoryPeek>): HistoryPeek => ({ permits: 0, notes: 0, scans: 0, kinds: { inspections: 0, plans: 0 }, loose: 0, signed: 0, counts: "", finding: null, rows: [], rest: null, ...p });

describe("pilotRead", () => {
  it("leads with the count and how far back it goes", () => {
    const r = pilotRead(peek({ permits: 14, scans: 36, loose: 3, rest: "12 more permits · 2 more never signed off" }), 1960);
    expect(r.headline).toBe("14 permits on file, back to 1960.");
    expect(r.note).toMatch(/^3 permits never got a final sign-off/);
    expect(r.note).toMatch(/36 documents from the city's files/);
    expect(r.rest).toBe("12 more permits");
    expect(r.sell).toBe(true);
  });

  it("says when everything was signed off", () => {
    const r = pilotRead(peek({ permits: 5, signed: 5, notes: 9 }), 1988);
    expect(r.note).toMatch(/signed off on every one/);
    expect(r.note).toMatch(/the result of all 9 inspections/);
  });

  it("sells nothing when there's nothing on file, and says what that does and doesn't mean", () => {
    const r = pilotRead(peek({}), null);
    expect(r.sell).toBe(false);
    expect(r.headline).toMatch(/No permits on file/);
    expect(r.note).toMatch(/without a permit never shows up/);
  });

  it("all unfinished reads right", () => {
    expect(pilotRead(peek({ permits: 3, loose: 3 }), 2009).note).toMatch(/^None of them got a final sign-off/);
  });

  it("one permit reads right", () => {
    expect(pilotRead(peek({ permits: 1, loose: 1 }), 2021).headline).toBe("1 permit on file, back to 2021.");
  });
});

describe("house page copy", () => {
  const all = ALL_HOUSE_COPY.join("\n");
  it("never offers anything free or promises money back", () => {
    expect(all).not.toMatch(/\bfree\b|refund|comes back|without asking/i);
  });
  it("prices the history at $4.99 per home, a promo cut from $10.99", () => {
    expect(PAYWALL.price).toBe("$4.99");
    expect(PAYWALL.was).toBe("$10.99");
    expect(PAYWALL.terms).toMatch(/per home/);
    expect(PAYWALL.terms).toMatch(/promo/);
  });
  it("never calls it a report", () => {
    expect(all).not.toMatch(/\breport\b/i);
  });
  it("never says every one was signed off when some are underway or closed without a final", () => {
    const r = pilotRead(peek({ permits: 10, signed: 6 }), 1953);
    expect(r.note).not.toMatch(/every one/);
    expect(r.note).toMatch(/^6 of the 10 have the city's final sign-off\. /);
    expect(pilotRead(peek({ permits: 4, signed: 0 }), 2026).note).toMatch(/^None has the city's final sign-off yet/);
  });
});
