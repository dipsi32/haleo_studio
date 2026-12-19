import { describe, expect, it } from "vitest";
import { BID_EXAMPLE, BRAND, DISCLAIMER, EXAMPLE, FAQ, HANDLES, HERO, HOUSE_NOTES, HOW, LANES, NEVER, NEW_KID, OLD_WAY, PRICE, PRICE_HOME, SCOPE_EXAMPLE, STEPS, WHY } from "./homeCopy";
import { CATALOG, priceLabel } from "../../supabase/functions/_shared/billing";
import { CONCIERGE } from "../../supabase/functions/_shared/concierge";
import { quoteVerdict } from "../../supabase/functions/_shared/quoteVerdict";

const all = (v: unknown): string[] =>
  typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(all) : v && typeof v === "object" ? Object.values(v).flatMap(all) : [];
// HERO's priced lines are functions of the catalog price; check them as they'd read.
const heroLines = Object.values(HERO).map((v) => (typeof v === "function" ? v(priceLabel("home")) : v));
const page = all([BRAND, heroLines, HOUSE_NOTES, LANES, HANDLES, OLD_WAY, NEW_KID, EXAMPLE, SCOPE_EXAMPLE, HOW, STEPS, BID_EXAMPLE, WHY, PRICE_HOME, PRICE, FAQ, DISCLAIMER]);

describe("homepage copy", () => {
  it("never overclaims or sounds like an ad", () => {
    for (const word of NEVER) {
      const re = new RegExp(`\\b${word}\\b`, "i");
      expect(page.filter((l) => re.test(l)), word).toEqual([]);
    }
  });

  it("says the price the checkout charges", () => {
    expect(PRICE.amount).toBe(CONCIERGE.price);
    // The home's history price is never typed into the copy: it comes from the catalog.
    expect(HERO.turn(priceLabel("home"))).toBe("Read yours for $4.99.");
    expect(CATALOG.home.cents).toBe(499);
    expect(page.filter((l) => /\$4\.99|\$19\b/.test(l))).toEqual(["Read yours for $4.99.", "Peek for free. $4.99 once opens the full history, with every city document."]);
  });

  it("keeps the refund promise only while the offer makes it", () => {
    const refund = FAQ.find((f) => /none of them/i.test(f.q));
    expect(Boolean(refund)).toBe(Boolean(CONCIERGE.guarantee));
  });

  it("leaves the decision with the homeowner", () => {
    expect(LANES.title).toMatch(/^You decide/);
    expect(STEPS[STEPS.length - 1].line).toMatch(/You decide/);
  });

  it("labels the examples as made up", () => {
    expect(HOUSE_NOTES.label).toMatch(/made-up/i);
    expect(EXAMPLE.label).toMatch(/made-up/i);
    expect(BID_EXAMPLE.label).toMatch(/made-up/i);
    expect(SCOPE_EXAMPLE.label).toMatch(/made-up/i);
    expect(EXAMPLE.rows.every((r) => /^Contractor [A-Z]$/.test(r.name))).toBe(true);
    expect(BID_EXAMPLE.eyebrow).toMatch(/^Contractor [A-Z] /);
  });

  it("keeps the shortlist example to the shortlist: the bid read is its own example", () => {
    expect(Object.keys(EXAMPLE)).not.toContain("ask");
  });

  it("shows the bid example through the real verdict: a fair price, terms that aren't", () => {
    const v = quoteVerdict(BID_EXAMPLE.price, BID_EXAMPLE.terms);
    expect(v.headline).toBe("Price looks fair. The terms don't.");
    expect(v.biggest?.title).toMatch(/before any construction starts/);
  });

  it("never claims Haleo isn't paid by contractors while contractors can pay to unlock a lead (billing.ts)", () => {
    expect(page.filter((l) => /not paid by contractors|no lead selling/i.test(l))).toEqual([]);
    expect(NEW_KID.promises[0].line).toMatch(/can't pay to be on your list/);
  });

  it("says what Haleo is and isn't, under everything", () => {
    expect(DISCLAIMER).toMatch(/doesn't rate contractor quality/);
    expect(DISCLAIMER).toMatch(/follow the city's data updates/);
  });
});

describe("homepage voice", () => {
  it("calls Haleo a permit sidekick, once, where it's defined", () => {
    expect(BRAND.role).toBe("Permit Sidekick");
    expect(HERO.eyebrow).toBe(BRAND.line);
  });

  it("keeps the founder's headline for the hiring story", () => {
    expect(`${HOW.title} ${HOW.turn}`).toBe("The contractor knows the job. Now you can too.");
  });

  it("invites the curious, not only people with a project", () => {
    expect(HERO.curious).toMatch(/No project needed/);
  });

  it("sends every tile somewhere real", () => {
    expect(HANDLES.tiles.every((t) => t.href.startsWith("/") && t.img.startsWith("/home/"))).toBe(true);
  });

  it("takes bids apart and says what to do, never just 'reads' them", () => {
    expect(page.filter((l) => /\bread(s)? (each|every)( one| bid)|bid, read\b/i.test(l))).toEqual([]);
    expect(STEPS[2].line).toMatch(/what to do/);
  });

  it("names the LLMs people already use, and never calls anything a chatbot", () => {
    expect(WHY.friend).toMatch(/ChatGPT reads your quote/);
    expect(page.filter((l) => /chatbot/i.test(l))).toEqual([]);
  });

  it("says each thing once: the FAQ doesn't repeat the hero or Why Haleo", () => {
    expect(FAQ.filter((f) => /chatbot|ChatGPT|pay to be|before I pay/i.test(f.q))).toEqual([]);
  });

  it("tells one made-up job across the four step pictures", () => {
    expect(STEPS).toHaveLength(4);
    expect(BID_EXAMPLE.eyebrow).toContain(EXAMPLE.job);
    expect(BID_EXAMPLE.title).toMatch(/^Contractor B/);
    expect(EXAMPLE.rows.map((r) => r.name)).toContain(BID_EXAMPLE.eyebrow.split(" · ")[0]);
  });

  it("keeps the hero to two sentences under the headline", () => {
    expect(HERO.sub.split(". ").length).toBeLessThanOrEqual(2);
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
