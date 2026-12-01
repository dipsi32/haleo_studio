import { describe, expect, it } from "vitest";
import { INTENTS, INTENT_COPY, intentDestination, parseIntent, READER_FOR } from "./homeIntent";

const at = (url: string) => new URLSearchParams(url.split("?")[1]);

describe("parseIntent", () => {
  it("reads the four answers and nothing else", () => {
    expect(INTENTS.map(parseIntent)).toEqual(INTENTS);
    expect(parseIntent("remodel")).toBeNull();
    expect(parseIntent(null)).toBeNull();
    expect(parseIntent("")).toBeNull();
  });
});

describe("intentDestination", () => {
  it("sends a project to the project view, with the address", () => {
    const q = at(intentDestination("project", "5343 Lenora Ave", "95124"));
    expect(q.get("street")).toBe("5343 Lenora Ave");
    expect(q.get("zip")).toBe("95124");
    expect(q.get("for")).toBe("project");
    expect(q.get("as")).toBeNull();
  });

  it("sends a buyer to the deal view, marked as a buyer", () => {
    const q = at(intentDestination("buy", "5343 Lenora Ave", "95124"));
    expect(q.get("for")).toBe("deal");
    expect(q.get("as")).toBe("buyer");
  });

  it("never sends a seller to the deal view, whose notes are written to the seller", () => {
    expect(READER_FOR.sell).not.toBe("deal");
    const q = at(intentDestination("sell", "5343 Lenora Ave", "95124"));
    expect(q.get("for")).toBe("owner");
    expect(q.get("as")).toBe("seller");
  });

  it("carries the project's job, and only for a project", () => {
    expect(at(intentDestination("project", "5343 Lenora Ave", "95124", "kitchen")).get("job")).toBe("kitchen");
    expect(at(intentDestination("buy", "5343 Lenora Ave", "95124", "kitchen")).get("job")).toBeNull();
  });

  it("the curious land on the plain owner view", () => {
    const q = at(intentDestination("look", "5343 Lenora Ave", "95124"));
    expect(q.get("for")).toBe("owner");
    expect(q.get("as")).toBeNull();
  });

  it("always lands on the house page", () => {
    for (const i of INTENTS) expect(intentDestination(i, "1 Main St", "95112").startsWith("/house?")).toBe(true);
  });
});

describe("INTENT_COPY", () => {
  it("never says 'your home' to a buyer", () => {
    expect(Object.values(INTENT_COPY.buy).join(" ")).not.toMatch(/your home/i);
  });
  it("gives every answer a headline, a button and a sample line", () => {
    for (const i of INTENTS) {
      const c = INTENT_COPY[i];
      expect(c.headline && c.cta && c.sampleLine && c.sampleLink && c.placeholder).toBeTruthy();
    }
  });
});
