import { describe, expect, it } from "vitest";
import { EXAMPLE, FAQ, HERO, NAMES_LINE, NEVER, PAIN, PRICE, STEPS, TRUST } from "./homeCopy";
import { CONCIERGE } from "../../supabase/functions/_shared/concierge";

const all = (v: unknown): string[] =>
  typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(all) : v && typeof v === "object" ? Object.values(v).flatMap(all) : [];
const page = all([HERO, EXAMPLE, PAIN, STEPS, PRICE, FAQ, TRUST, NAMES_LINE]);

describe("homepage copy", () => {
  it("never overclaims or sounds like an ad", () => {
    for (const word of NEVER) {
      const re = new RegExp(`\\b${word}\\b`, "i");
      expect(page.filter((l) => re.test(l)), word).toEqual([]);
    }
  });

  it("says the price the checkout charges", () => {
    expect(PRICE.amount).toBe(CONCIERGE.price);
    expect(HERO.priceLead).toContain(CONCIERGE.price);
  });

  it("keeps the refund promise only while the offer makes it", () => {
    const refund = FAQ.find((f) => /none of them/i.test(f.q));
    expect(Boolean(refund)).toBe(Boolean(CONCIERGE.guarantee));
  });

  it("leaves the decision with the homeowner", () => {
    expect(HERO.sub).toMatch(/You make every decision/);
    expect(STEPS[STEPS.length - 1].line).toMatch(/You decide/);
    expect(TRUST).toMatch(/You make the final call/);
  });

  it("labels the example as made up", () => {
    expect(EXAMPLE.label).toMatch(/made-up/i);
    expect(EXAMPLE.rows.every((r) => /^Contractor [A-Z]$/.test(r.name))).toBe(true);
  });
});

describe("homepage voice", () => {
  it("lets Haleo do the reading, never a person they hire", () => {
    expect(page.filter((l) => /\b(our team|an expert|a person|someone on your side|advocate)\b/i.test(l))).toEqual([]);
  });
});

describe("homepage claims match what the product shows", () => {
  it("never claims a contractor's sign-offs: the city publishes no finished permits (docs/contractor-city-record.md)", () => {
    expect(page.filter((l) => /signed off/i.test(l) && !/before the city signed off/i.test(l))).toEqual([]);
  });
});
