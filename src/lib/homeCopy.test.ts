import { describe, expect, it } from "vitest";
import { BID_EXAMPLE, CHATBOT, DISCLAIMER, EXAMPLE, FAQ, HERO, HOW, NAMES_LINE, NEVER, PRICE, STEPS, TRUST, WHY } from "./homeCopy";
import { CONCIERGE } from "../../supabase/functions/_shared/concierge";

const all = (v: unknown): string[] =>
  typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(all) : v && typeof v === "object" ? Object.values(v).flatMap(all) : [];
const page = all([HERO, EXAMPLE, HOW, STEPS, BID_EXAMPLE, CHATBOT, WHY, PRICE, FAQ, TRUST, NAMES_LINE, DISCLAIMER]);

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

  it("labels the examples as made up", () => {
    expect(EXAMPLE.label).toMatch(/made-up/i);
    expect(BID_EXAMPLE.label).toMatch(/made-up/i);
    expect(EXAMPLE.rows.every((r) => /^Contractor [A-Z]$/.test(r.name))).toBe(true);
    expect(BID_EXAMPLE.bid).toMatch(/^Contractor [A-Z] /);
  });

  it("keeps the shortlist example to the shortlist: the bid read is its own example", () => {
    expect(Object.keys(EXAMPLE)).not.toContain("ask");
  });

  it("draws the bid example the way its verdict says", () => {
    const b = BID_EXAMPLE;
    expect(b.verdict).toBe("Fair.");
    expect(b.quote).toBeGreaterThan(b.low);
    expect(b.quote).toBeLessThan(b.high);
    expect(b.scale[0]).toBeLessThan(b.low);
    expect(b.scale[1]).toBeGreaterThan(b.high);
  });

  it("puts Haleo's column first, with a cell for every column", () => {
    expect(WHY.cols[0]).toBe("Haleo");
    expect(WHY.rows.every((r) => r.cells.length === WHY.cols.length)).toBe(true);
  });

  it("says what Haleo is and isn't, under everything", () => {
    expect(DISCLAIMER).toMatch(/doesn't rate contractor quality/);
    expect(DISCLAIMER).toMatch(/follow the city's data updates/);
  });
});

describe("homepage voice", () => {
  it("leads with the founder's headline", () => {
    expect(`${HERO.title} ${HERO.turn}`).toBe("The contractor knows the job. Now you can too.");
  });

  it("takes bids apart and says what to do, never just 'reads' them", () => {
    expect(page.filter((l) => /\bread(s)? (each|every)( one| bid)|bid, read\b/i.test(l))).toEqual([]);
    expect(STEPS[2].line).toMatch(/what to do/);
    expect(BID_EXAMPLE.turn).toMatch(/what to do/);
  });

  it("says why it isn't a chatbot without naming anyone else's product", () => {
    expect(CHATBOT.points.map((p) => p.title)).toEqual(["Your home", "The contractor", "The prices near you", "After you sign"]);
    expect(page.filter((l) => /chatgpt|gemini|perplexity|copilot/i.test(l))).toEqual([]);
    expect(FAQ[0].q).toMatch(/chatbot/);
  });

  it("never says Haleo negotiates: it drafts the questions, you send them", () => {
    expect(page.filter((l) => /negotiat/i.test(l))).toEqual([]);
  });

  it("lets Haleo do the reading, never a person they hire", () => {
    expect(page.filter((l) => /\b(our team|an expert|a person|someone on your side|advocate)\b/i.test(l))).toEqual([]);
  });
});

describe("homepage claims match what the product shows", () => {
  it("never claims a contractor's sign-offs: the city publishes no finished permits (docs/contractor-city-record.md)", () => {
    expect(page.filter((l) => /signed off/i.test(l) && !/before the city signed off/i.test(l))).toEqual([]);
  });
});
