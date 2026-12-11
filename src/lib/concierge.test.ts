import { describe, expect, it } from "vitest";
import { aJob, CONCIERGE, contractorScript, homeownerEmail, homeownerUpdate, OFFER, scorecard, waited } from "../../supabase/functions/_shared/concierge";

describe("concierge words", () => {
  it("puts an article on the job", () => {
    expect(aJob("Kitchen remodel")).toBe("a kitchen remodel");
    expect(aJob("ADU")).toBe("an ADU");
    expect(aJob("Electrical work")).toBe("an electrical work");
    expect(aJob("")).toBe("a home project");
  });

  it("first message to a contractor: the job and why them, never the house or the person", () => {
    const s = contractorScript({ project: "Kitchen remodel", street: "Willow St", zip: "95125", visitTimes: ["Weekends", "Weekday evenings"], link: "https://haleo.studio/pro/acme/claim" });
    expect(s).toContain("A homeowner near Willow St in San José (95125) is planning a kitchen remodel");
    expect(s).toContain("permit records show you've done work like this nearby");
    expect(s).toContain("open to a visit on weekends and weekday evenings");
    expect(s).toContain("https://haleo.studio/pro/acme/claim");
    expect(s).not.toMatch(/\b(vetted|recommended|endorse|best)\b/i);
    expect(s).not.toMatch(/\d{3,} Willow/);
  });

  it("homeowner update groups contractors by where they stand", () => {
    const u = homeownerUpdate({
      name: "Pat",
      project: "Kitchen remodel",
      contacts: [
        { name: "A Builders", stage: "visit_booked" },
        { name: "E Remodel", stage: "bid_in" },
        { name: "B Co", stage: "interested" },
        { name: "C Inc", stage: "no_answer" },
        { name: "D LLC", stage: "passed" },
      ],
    });
    expect(u).toContain("Hi Pat");
    expect(u).toContain("Visit booked: A Builders.");
    expect(u).toContain("Bid in: E Remodel.");
    expect(u).toContain("Wants to see it: B Co.");
    expect(u).toContain("Still waiting to hear from C Inc.");
    expect(u).toContain("D LLC can't take it on this time.");
  });

  it("after paying: what happens now, the history link, and the promise", () => {
    const e = homeownerEmail({ name: "Pat", project: "Kitchen remodel", contractors: ["A", "B", "C"], history: "https://haleo.studio/house/history?street=1" });
    expect(e.text).toContain("Haleo will text your brief to A, B and C within one business day");
    // The app does the work: never a call, never a person, never a promise to compare side by side.
    expect(`${e.text} ${OFFER.map((o) => `${o.title} ${o.line}`).join(" ")}`).not.toMatch(/\b(call|calls|calling|we'll|our team)\b/i);
    expect(`${e.text} ${e.html}`).not.toMatch(/Deepa/);
    expect(e.text).toContain("takes each one apart");
    expect(e.text).toContain(CONCIERGE.guarantee);
    expect(e.html).toContain("Open your home's history");
    expect(e.html).not.toContain("<script");
    // No home key (no house number): no history line, no button.
    const bare = homeownerEmail({ project: "Kitchen remodel", contractors: [] });
    expect(bare.text).not.toContain("history is unlocked");
    expect(bare.html).not.toContain("Open your home");
  });

  it("the offer: four plain lines, never an endorsement", () => {
    expect(OFFER).toHaveLength(5);
    for (const o of OFFER) expect(`${o.title} ${o.line}`).not.toMatch(/\b(vetted|recommended|endorse|best|guaranteed)\b/i);
  });

  it("scorecard: checkouts started, paid, and how far each paid one got", () => {
    expect(
      scorecard([
        { paid: true, stages: ["visit_booked", "passed", "contacted"] },
        { paid: true, stages: ["bid_in", "to_contact", "to_contact"] },
        { paid: false, stages: ["interested", "to_contact", "to_contact"] },
        { paid: false, stages: ["to_contact", "to_contact", "to_contact"] },
      ]),
    ).toEqual({ started: 4, paid: 2, reached: 2, visits: 2, bids: 1 });
  });

  it("says how long a request has waited", () => {
    const now = new Date("2026-12-05T12:00:00Z");
    expect(waited("2026-12-05T11:30:00Z", now)).toBe("30m");
    expect(waited("2026-12-05T07:00:00Z", now)).toBe("5h");
    expect(waited("2026-12-02T12:00:00Z", now)).toBe("3 days");
  });
});
