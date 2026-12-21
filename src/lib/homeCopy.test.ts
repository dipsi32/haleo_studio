import { describe, expect, it } from "vitest";
import { BID_EXAMPLE, BRAND, CLOSE, DECIDE, DISCLAIMER, EXAMPLE, FAQ, HERO, HISTORY, HOUSE_NOTES, HOW, LATER, NEVER, NEW_KID, NEXT, BRIEFING, FAIR, HIRE, REVEALS, OLD_WAY, PLACE, PRICE, SCOPE_EXAMPLE, STEPS, STORY, WHY } from "./homeCopy";
import { CATALOG, priceLabel } from "../../supabase/functions/_shared/billing";
import { CONCIERGE } from "../../supabase/functions/_shared/concierge";
import { quoteVerdict } from "../../supabase/functions/_shared/quoteVerdict";

const all = (v: unknown): string[] =>
  typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(all) : v && typeof v === "object" ? Object.values(v).flatMap(all) : [];
// HERO's priced lines are functions of the catalog price; check them as they'd read.
const priced = (o: object) => Object.values(o).map((v) => (typeof v === "function" ? v(priceLabel("home")) : v));
const heroLines = priced(HERO);
const page = all([BRAND, heroLines, HOUSE_NOTES, priced(HISTORY), OLD_WAY, NEW_KID, EXAMPLE, SCOPE_EXAMPLE, HOW, STEPS, BID_EXAMPLE, WHY, PRICE, LATER, FAQ, DISCLAIMER, STORY, PLACE, DECIDE, CLOSE, NEXT, NEXT.card.refund(PRICE.amount), REVEALS, BRIEFING, HIRE, FAIR.items.map((i) => [i.q, i.a(priceLabel("home"))])]);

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
    expect(CATALOG.home.cents).toBe(499);
    // Said once, in small print under the address box, not shouted in the headline.
    // (and once more, folded away, in the fair question about price).
    expect(page.filter((l) => /\$4\.99|\$19\b/.test(l))).toEqual([
      "Free to look. The full history is $4.99.",
      "Looking up your home and reading the briefing is free, no sign-up. The full history, every permit and city document in one PDF, is $4.99.",
    ]);
  });

  it("keeps the refund promise only while the offer makes it", () => {
    const refund = FAQ.find((f) => /none of them/i.test(f.q));
    expect(Boolean(refund)).toBe(Boolean(CONCIERGE.guarantee));
  });

  it("leaves the decision with the homeowner", () => {
    expect(STEPS[STEPS.length - 1].line).toMatch(/You decide/);
  });

  it("labels the examples as made up", () => {
    expect(HOUSE_NOTES.label).toMatch(/made-up/i);
    expect(HISTORY.preview.label).toMatch(/made-up/i);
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
  it("calls Haleo your permit pal, once, where it's defined", () => {
    expect(BRAND.role).toBe("Permit Pal");
    expect(HERO.eyebrow).toBe(BRAND.line);
  });

  it("keeps the founder's headline for the hiring story", () => {
    expect(`${HOW.title} ${HOW.turn}`).toBe("The contractor knows the job. Now you can too.");
  });

  it("asks for one thing up top: the address, with no second offer beside it", () => {
    expect(Object.keys(HERO)).not.toContain("project");
    expect(heroLines.filter((l) => /\$49|project/i.test(String(l)))).toEqual([]);
  });

  it("keeps the rest to one short list, opened only when needed: the $49 project, the free tools", () => {
    expect(LATER.items.length).toBeLessThanOrEqual(4);
    const project = LATER.items.find((i) => i.id === "project");
    expect(project?.tag).toBe(PRICE.amount);
    expect(project?.href).toBeNull();
    expect(LATER.items.filter((i) => i.id !== "project").every((i) => i.tag === "Free" && i.href?.startsWith("/"))).toBe(true);
  });

  it("draws the history preview like the real page: three on screen, the rest in the PDF", () => {
    expect(HISTORY.preview.rows).toHaveLength(3);
    expect(HISTORY.preview.more).toMatch(/in your PDF\.$/);
  });

  it("keeps clichés off the page", () => {
    expect(page.filter((l) => /curious counts|receipts, not ratings|won't miss the old way/i.test(l))).toEqual([]);
  });

  it("takes bids apart and says what to do, never just 'reads' them", () => {
    expect(page.filter((l) => /\bread(s)? (each|every)( one| bid)|bid, read\b/i.test(l))).toEqual([]);
    expect(STEPS[2].line).toMatch(/what to do/);
  });

  it("names no other product, and never calls anything a chatbot", () => {
    expect(page.filter((l) => /chatgpt|claude\b|gemini/i.test(l))).toEqual([]);
    expect(WHY.friend).toMatch(/your house, your quote and your contractor's record/);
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

describe("homepage, thirteenth pass: come for your home's history, stay for the decisions", () => {
  it("leads with curiosity, then shows the briefing before any price", () => {
    expect(HERO.title).toBe("Meet your permit pal.");
    expect(HERO.button).toBe("Show me my house");
    expect(BRIEFING.stand.title).toBe("What stands out");
    expect([BRIEFING.stand.title, BRIEFING.means.title, BRIEFING.next.title, BRIEFING.record.title]).toEqual(["What stands out", "What it means", "What to do next", "What's on record"]);
    expect(CLOSE.title).toBe("Come for your home's history.");
  });

  it("labels the sample briefing as made up, and its read as ours", () => {
    expect(BRIEFING.label).toMatch(/made-up/i);
    expect(BRIEFING.badges).toEqual({ record: "Public record", ours: "Our read" });
    expect(BRIEFING.means.line).toMatch(/doesn't mean the work was bad/);
  });

  it("keeps the fifteenth-pass homepage to one action per screen: the address, then the project", () => {
    expect(BRAND.role).toBe("Permit Pal");
    expect(HERO.sample).toBeTruthy();
    expect(NEXT.card.button).toBe("Help me hire");
  });

  it("answers fair questions with the catalog's price, never a typed one", () => {
    expect(FAIR.items[0].a("$4.99")).toMatch(/\$4\.99\.$/);
    expect(FAIR.items.flatMap((i) => [i.q, i.a("PRICE")]).filter((l) => /\$\d/.test(l))).toEqual([]);
  });

  it("sends each decision to a page that exists", () => {
    expect(DECIDE.items.map((i) => i.href)).toEqual(["/?for=buy", "/?for=project", "/house"]);
    expect(HIRE.steps.map((s) => s.href)).toEqual(["/?for=project", "/shortlist", "/roast"]);
    expect(HIRE.pro.href).toBe("/pro");
  });

  it("labels the made-up contractor as made up, and never rates them", () => {
    expect(HIRE.label).toMatch(/Made-up/);
    expect(all(HIRE).filter((l) => /\b(stars?)\b/i.test(l))).toEqual([HIRE.title]);
  });

  it("never says Haleo vets or endorses anyone", () => {
    expect(page.filter((l) => /\b(vet|vets|endorse|recommend(ed)?)\b/i.test(l))).toEqual([]);
  });
});

describe("homepage, the next step (the founder's pricing mocks)", () => {
  it("charges only what the catalog charges: $49 to hire, the permit check and the history from the catalog", () => {
    expect(PRICE.amount).toBe(priceLabel("project"));
    expect(all(NEXT).filter((l) => /\$\d/.test(l))).toEqual([]);
    expect(NEXT.pieces.items.map((i) => i.href)).toEqual(["/permit-check", "/house"]);
    expect(priceLabel("permit")).toBe("$19");
  });

  it("keeps the refund line only while the offer makes it", () => {
    expect(Boolean(CONCIERGE.guarantee)).toBe(true);
    expect(NEXT.card.refund("$49")).toBe("If none of them come out, the $49 comes back. Without asking.");
  });

  it("says contractors can't pay to be on the list, which is true: they pay only to unlock a lead", () => {
    expect(NEXT.promise).toMatch(/can't pay to be on your list/);
  });
});

describe("homepage claims match what the product shows", () => {
  it("never claims a contractor's sign-offs: the city publishes no finished permits (docs/contractor-city-record.md)", () => {
    expect(page.filter((l) => /signed off/i.test(l) && !/before the city signed off/i.test(l))).toEqual([]);
  });
});
