import { describe, expect, it } from "vitest";
import { article, legalDeposit, quoteVerdict, type QuoteTerms } from "../../supabase/functions/_shared/quoteVerdict";

const price = { total: 200000, low: 170000, high: 240000 };
const clean: QuoteTerms = {
  payments: [
    { label: "Deposit", percent: 0.3, beforeWork: true, atFinal: false },
    { label: "Framing inspected", percent: 40.2, beforeWork: false, atFinal: false },
    { label: "Rough-in inspected", percent: 40, beforeWork: false, atFinal: false },
    { label: "Final inspection", percent: 19.5, beforeWork: false, atFinal: true },
  ],
  excluded: [],
  clauses: [],
};

describe("quote verdict", () => {
  it("never says the whole quote is fair when only the price is", () => {
    const v = quoteVerdict(price, {
      payments: [
        { label: "Deposit", percent: 0.5, beforeWork: true, atFinal: false },
        { label: "Demo day", percent: 16.5, beforeWork: true, atFinal: false },
        { label: "Rough", percent: 81, beforeWork: false, atFinal: false },
        { label: "Final", percent: 2, beforeWork: false, atFinal: true },
      ],
      excluded: ["finishes", "beams", "panel upgrade", "permit fees"],
      clauses: [{ quote: "Owner occupancy waives all claims", why: "Moving in ends your right to complain.", ask: "Remove it." }],
    });
    expect(v.headline).toBe("Price looks fair. The terms don't.");
    expect(v.axes.map((a) => [a.label, a.value])).toEqual([
      ["Price", "In range"],
      ["Scope", "4 gaps"],
      ["Payments", "Front-loaded"],
      ["Contract", "1 clause to change"],
    ]);
    expect(v.biggest?.title).toBe("17% of the price is due before any construction starts.");
    expect(v.biggest?.detail).toMatch(/Only 2% is held until the final inspection/);
  });

  it("puts the legal deposit limit first, and says the number", () => {
    const v = quoteVerdict(price, { ...clean, payments: [{ label: "Deposit", percent: 10, beforeWork: true, atFinal: false }, { label: "Final", percent: 90, beforeWork: false, atFinal: true }] });
    expect(v.axes[2].value).toBe("Deposit over the limit");
    expect(v.biggest?.title).toBe("The deposit is $20,000. California caps it at $1,000.");
    expect(legalDeposit(5000)).toBe(500);
  });

  it("calls a wide range what it is, not fair", () => {
    const v = quoteVerdict({ total: 212350, low: 144355, high: 347948 }, clean);
    expect(v.wideRange).toBe(true);
    expect(v.axes[0]).toMatchObject({ value: "Wide range", tone: "watch" });
    expect(v.headline).toBe("Price is hard to pin down. Nothing in the terms stood out.");
  });

  it("never shows what it didn't check as fine", () => {
    const v = quoteVerdict(price, null);
    expect(v.axes.slice(1).every((a) => a.tone === "unknown")).toBe(true);
    expect(v.headline).toBe("Price looks fair.");
  });

  it("flags lines that don't add up to the total", () => {
    const v = quoteVerdict(price, { ...clean, statedTotal: 200000, linesTotal: 199000 });
    expect(v.biggest?.title).toBe("The lines and the total are $1,000 apart.");
  });

  it("writes every finding as something to send", () => {
    const v = quoteVerdict({ total: 300000, low: 170000, high: 240000 }, { ...clean, excluded: ["permit fees"] });
    expect(v.findings.length).toBe(2);
    expect(v.findings.every((f) => f.ask.length > 20)).toBe(true);
  });

  it("uses the right article", () => {
    expect(article("addition")).toBe("an");
    expect(article("kitchen")).toBe("a");
  });
});
