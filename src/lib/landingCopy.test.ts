import { describe, expect, it } from "vitest";
import { ALL_LANDING_COPY, CLOSING, DOCK, FAQ, HOW, KIT, LANDING_HERO, OFFER, OFFER_COPY, SAMPLE, STORY_LIST_PRICE, STORY_PRICE, houseLink, splitAddress } from "./landingCopy";

const all = ALL_LANDING_COPY.join("\n");

describe("landing copy", () => {
  it("never offers anything free", () => {
    expect(all).not.toMatch(/\bfree\b/i);
    expect(all).not.toMatch(/no account needed/i);
  });

  it("makes no money-back promises", () => {
    expect(all).not.toMatch(/comes back|refund|without asking|money back/i);
  });

  it("never claims contractors don't pay Haleo at all", () => {
    // Contractors can pay to unlock leads; what they can't buy is a place on your list.
    expect(all).not.toMatch(/nobody but you pays|only you pay|no\. you are/i);
    expect(KIT.sponsors).toMatch(/can't pay to be on your list/);
  });

  it("doesn't claim checks we don't run", () => {
    expect(all).not.toMatch(/lawsuit/i);
    expect(all).not.toMatch(/line by line/i);
    expect(all).not.toMatch(/clean bill of health/i);
  });

  it("calls the deliverable the Home Dossier, never a report or a black box", () => {
    expect(all).not.toMatch(/\breport\b|\bbriefing\b|black box/i);
    expect(all).toMatch(/Home Dossier/);
  });

  it("has one address box: the closing and the steps send them back to it", () => {
    expect(all.match(/Read my house/g)?.length).toBe(2); // the hero button, and the sample page's own
    expect(CLOSING.button).not.toMatch(/Read my house/);
  });

  it("keeps em dashes out of the $4.99 offer", () => {
    expect(OFFER_COPY.join(" ")).not.toMatch(/—|–| - /);
  });

  it("says the $4.99 is per home, a promo cut from $10.99", () => {
    const priced = [LANDING_HERO.terms, OFFER.aside, HOW.steps[1].title].join(" ");
    expect(priced).not.toMatch(/\bonce\b/);
    expect(LANDING_HERO.terms).toBe(`${STORY_PRICE} per home`);
    expect(OFFER.aside).toMatch(/per home/);
    expect(HOW.steps[1].body).toContain(STORY_LIST_PRICE);
    expect(OFFER.receipt.map(([k]) => k)).toContain("regular price");
  });

  it("sells the story at $4.99 and only there", () => {
    expect(OFFER.cta).toContain(STORY_PRICE);
    expect(DOCK.button).toBe(`Start · ${STORY_PRICE}`);
    expect(KIT.button).toBe("Help me hire");
  });

  it("never claims to find work done without a permit", () => {
    // The city's file only holds permits that were filed; unpermitted work isn't in it.
    expect(all).not.toMatch(/no permit|unpermitted|without a permit|nobody pulled/i);
  });

  it("labels the sample as made up", () => {
    expect(SAMPLE.eyebrow).toMatch(/sample/i);
    expect(SAMPLE.sub).toMatch(/made-up/i);
    expect(SAMPLE.rows.filter((r) => !r.ok)).toHaveLength(2);
  });

  it("has five fair questions", () => {
    expect(FAQ.items).toHaveLength(5);
  });
});

describe("splitAddress", () => {
  it("splits street and ZIP", () => {
    expect(splitAddress("123 Willow St, San José, CA 95125")).toEqual({ street: "123 Willow St", zip: "95125" });
    expect(splitAddress("  88 Elm Ave 95112-1234 ")).toEqual({ street: "88 Elm Ave", zip: "95112" });
  });
  it("keeps the street when there's no ZIP", () => {
    expect(splitAddress("123 Willow St, San José")).toEqual({ street: "123 Willow St", zip: "" });
  });
  it("doesn't mistake a house number for a ZIP", () => {
    expect(splitAddress("12345")).toEqual({ street: "", zip: "12345" });
    expect(splitAddress("12345 Main St")).toEqual({ street: "12345 Main St", zip: "" });
  });
  it("builds the house link", () => {
    expect(houseLink("123 Willow St, 95125")).toBe("/house?street=123+Willow+St&zip=95125");
    expect(houseLink("")).toBe("/house");
  });
});
