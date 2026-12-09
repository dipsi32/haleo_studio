import { describe, expect, it } from "vitest";
import { readTeaser, streetName, teaserFacts, teaserHeadline, teaserMessage, teaserParams } from "./cardArrival";

const now = new Date("2026-12-09");

describe("streetName", () => {
  it("drops the house number and tidies case", () => {
    expect(streetName("5343  LENORA AVE")).toBe("Lenora Ave");
    expect(streetName("12b Main st")).toBe("Main St");
  });
});

describe("readTeaser", () => {
  const q = (o: Record<string, string>) => new URLSearchParams(o);
  it("round-trips through the link", () => {
    const t = { on: "Lenora Ave", permits: 14, since: 1960, open: 2 };
    expect(readTeaser(q(teaserParams(t)), now)).toEqual(t);
  });
  it("needs ref=card", () => {
    expect(readTeaser(q({ on: "Lenora Ave", p: "3" }), now)).toBeNull();
  });
  it("drops an edited or odd link", () => {
    expect(readTeaser(q({ ref: "card", on: "<script>", p: "3" }), now)).toBeNull();
    expect(readTeaser(q({ ref: "card", on: "5343 Lenora Ave", p: "3" }), now)).toBeNull();
    expect(readTeaser(q({ ref: "card", on: "Lenora Ave", p: "lots" }), now)).toBeNull();
    expect(readTeaser(q({ ref: "card", on: "Lenora Ave", p: "3", y: "3020", u: "9" }), now)).toEqual({ on: "Lenora Ave", permits: 3, since: null, open: 0 });
  });
});

describe("teaser words", () => {
  it("says the facts plainly", () => {
    expect(teaserFacts({ on: "Lenora Ave", permits: 14, since: 1960, open: 0 })).toBe("14 permits on file, back to 1960");
    expect(teaserFacts({ on: "Lenora Ave", permits: 3, since: 1998, open: 1 })).toBe("three permits on file, back to 1998. One never got a final sign-off");
    expect(teaserFacts({ on: "Lenora Ave", permits: 1, since: 2015, open: 0 })).toBe("one permit on file, from 2015");
    expect(teaserFacts({ on: "Lenora Ave", permits: 0, since: null, open: 0 })).toBe("no permits on file");
  });
  it("turns it into the friend's question", () => {
    expect(teaserHeadline({ on: "Lenora Ave", permits: 14, since: 1960, open: 0 })).toEqual({ lead: "A home on Lenora Ave: 14 permits on file, back to 1960.", turn: "What's on file for yours?" });
  });
  it("writes the sender's message in their voice", () => {
    expect(teaserMessage({ on: "Lenora Ave", permits: 14, since: 1960, open: 0 }, "5343 Lenora Ave", "https://haleo.studio/house?x")).toBe(
      "Just looked up the city's file on 5343 Lenora Ave: 14 permits back to 1960, every one signed off. Took a minute, free. What's on file for yours? https://haleo.studio/house?x",
    );
    expect(teaserMessage({ on: "Lenora Ave", permits: 2, since: 1998, open: 1 }, "Lenora Ave", "L")).toBe(
      "Just looked up the city's file on Lenora Ave: two permits back to 1998, and one never got a final sign-off. Took a minute, free. What's on file for yours? L",
    );

    expect(teaserMessage({ on: "Lenora Ave", permits: 3, since: 2010, open: 0 }, "Lenora Ave", "L", 2)).toBe(
      "Just looked up the city's file on Lenora Ave: three permits back to 2010. Took a minute, free. What's on file for yours? L",
    );
  });
});
