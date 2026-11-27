import { describe, expect, it } from "vitest";
import {
  given,
  licenseLine,
  paymentRead,
  permitLine,
  priceRead,
  questionMessage,
  questionsToAsk,
  quoteVerdict,
  rangeLine,
  rangePosition,
  rangeSources,
  readSentences,
  sourceOf,
} from "./quoteReview";

const pricing = (verdict: string, confidence: "high" | "medium" | "low" = "medium") => ({
  marketRange: { low: 38000, high: 52000 },
  confidence,
  extractedProposal: { totalCost: 48000, spaceType: "Kitchen", zipCode: "95125" },
  proposalAnalysis: { providedCost: 48000, verdict },
});

describe("priceRead", () => {
  it("says where the price sits, never 'fair' or 'overpriced'", () => {
    const r = priceRead(pricing("fair"))!;
    expect(`${r.lead} ${r.turn}`).toBe("$48,000 is in the usual range.");
    expect(r.tone).toBe("good");
    expect(priceRead(pricing("significantly-above"))!.turn).toBe("well above the usual range.");
  });
  it("asks what's left out when low, and flags thin data", () => {
    const r = priceRead(pricing("below-market", "low"))!;
    expect(r.note).toContain("not included");
    expect(r.note).toContain("rough guide");
  });
  it("returns nothing it can't support", () => {
    expect(priceRead(null)).toBeNull();
    expect(priceRead(pricing("mystery"))).toBeNull();
  });
});

describe("rangeLine and rangePosition", () => {
  it("names the job and place", () => {
    expect(rangeLine(pricing("fair"))).toBe("Similar kitchen projects near 95125: $38,000–$52,000.");
  });
  it("clamps the marker", () => {
    expect(rangePosition(45000, 38000, 52000)).toBe(50);
    expect(rangePosition(90000, 38000, 52000)).toBe(100);
    expect(rangePosition(1, 38000, 52000)).toBe(0);
  });
});

describe("rangeSources", () => {
  it("uses plain names and dedupes", () => {
    const s = rangeSources([
      { name: "San José building permits", sampleSize: 41 },
      { name: "Public cost guides (HomeAdvisor)", sampleSize: 12 },
      { name: "Angi cost guide" },
    ]);
    expect(s).toEqual([
      { name: "San José building permits", detail: "41 nearby permits" },
      { name: "Public cost guides", detail: "12 similar projects" },
    ]);
  });
  it("falls back to the data source string", () => {
    expect(rangeSources(undefined, "Prior Haleo proposals")).toEqual([{ name: "Prior Haleo proposals", detail: null }]);
  });
});

describe("readSentences", () => {
  it("drops greetings", () => {
    expect(readSentences("Hi there, thanks for sharing. The price is in range. Ask about permits.")).toEqual([
      "The price is in range.",
      "Ask about permits.",
    ]);
  });
});

describe("quoteVerdict", () => {
  it("leads with what blocks signing", () => {
    const v = quoteVerdict([
      { severity: "critical", title: "a" },
      { severity: "warning", title: "b" },
      { severity: "notice", title: "c" },
    ]);
    expect(`${v.lead} ${v.turn}`).toBe("2 things to sort out before you sign.");
    expect(v.tone).toBe("stop");
  });
  it("counts warnings alone", () => {
    expect(quoteVerdict([{ severity: "warning", title: "b" }]).turn).toBe("Ask about 1 thing first.");
  });
  it("never says the quote is fine", () => {
    const v = quoteVerdict([]);
    expect(v.lead).toBe("Nothing big stood out.");
    expect(v.turn).toMatch(/questions/);
  });
});

describe("questionsToAsk", () => {
  it("strips quotes, dedupes, and adds the payment question when there's no schedule", () => {
    const q = questionsToAsk(['"How do you handle change orders?"', "How do you handle change orders?"], "Not specified");
    expect(q).toHaveLength(2);
    expect(q[0]).toMatch(/payment schedule/);
    expect(q[1]).toBe("How do you handle change orders?");
  });
  it("leaves payment alone when the quote has a schedule", () => {
    expect(questionsToAsk(["Who is on site?"], "10% deposit")).toEqual(["Who is on site?"]);
  });
});

describe("questionMessage", () => {
  it("writes a ready-to-send note", () => {
    const m = questionMessage("Acme Builders", ["One?", "Two?"]);
    expect(m).toContain("Hi Acme Builders,");
    expect(m).toContain("1. One?\n2. Two?");
  });
});

describe("paymentRead", () => {
  it("flags a large upfront payment", () => {
    expect(paymentRead("50% at signing, 50% at completion").frontLoaded).toBe(true);
    expect(paymentRead("Half up front").frontLoaded).toBe(true);
  });
  it("doesn't flag milestone schedules or invent one", () => {
    expect(paymentRead("10% deposit, 40% at rough-in, 50% at final").frontLoaded).toBe(false);
    expect(paymentRead("Not specified")).toEqual({ text: null, frontLoaded: false });
  });
});

describe("licenseLine and permitLine", () => {
  it("never shows 'not checked' as fine", () => {
    expect(licenseLine({ status: "not_checked" })).toMatchObject({ source: "theirs", tone: "watch" });
    expect(licenseLine({ status: "lookup_failed" }).tone).toBe("neutral");
    expect(licenseLine({ status: "Active", is_active: true })).toMatchObject({ source: "record", tone: "good" });
    expect(licenseLine({ status: "Expired", is_active: false, verified: true }).text).toContain("Expired");
  });
  it("describes permit history in words", () => {
    expect(permitLine({ total_permits: 23, finaled_percentage: 87 })).toEqual({ text: "23 San José permits, 87% signed off", tone: "good" });
    expect(permitLine(null).text).toMatch(/No San José permits/);
  });
});

describe("sourceOf and given", () => {
  it("maps analysis sources to honest labels", () => {
    expect(sourceOf("California State License Board (CSLB)")).toBe("record");
    expect(sourceOf("San Jose Building Permit Records")).toBe("record");
    expect(sourceOf("Proposal text analysis")).toBe("theirs");
    expect(sourceOf("CA Business & Professions Code §7159")).toBe("law");
    expect(sourceOf("")).toBe("ours");
  });
  it("treats placeholders as missing", () => {
    expect(given("Not specified")).toBe(false);
    expect(given("6 weeks")).toBe(true);
    expect(given(undefined)).toBe(false);
  });
});
