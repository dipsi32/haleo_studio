import { describe, expect, it } from "vitest";
import { aJob, contractorScript, homeownerEmail, homeownerUpdate, paymentMessage, scorecard, waited } from "../../supabase/functions/_shared/concierge";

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
        { name: "B Co", stage: "interested" },
        { name: "C Inc", stage: "no_answer" },
        { name: "D LLC", stage: "passed" },
      ],
    });
    expect(u).toContain("Hi Pat");
    expect(u).toContain("Visit booked: A Builders.");
    expect(u).toContain("Wants to see it: B Co.");
    expect(u).toContain("Still waiting to hear from C Inc.");
    expect(u).toContain("D LLC can't take it on this time.");
  });

  it("states the fee as conditional on a booked visit", () => {
    const e = homeownerEmail({ name: "Pat", project: "Kitchen remodel", contractors: ["A", "B", "C"] });
    expect(e.text).toContain("only if a visit gets booked");
    expect(e.text).toContain("you pay nothing");
    expect(e.html).not.toContain("<script");
    expect(paymentMessage({ contractor: "A Builders", link: "https://buy.stripe.com/x" })).toContain("now that a visit is set");
  });

  it("scorecard counts how far each request got", () => {
    expect(
      scorecard([
        { paid: true, stages: ["visit_booked", "passed", "contacted"] },
        { paid: false, stages: ["interested", "to_contact", "to_contact"] },
        { paid: false, stages: ["to_contact", "to_contact", "to_contact"] },
      ]),
    ).toEqual({ requests: 3, reached: 2, interested: 2, visits: 1, paid: 1 });
  });

  it("says how long a request has waited", () => {
    const now = new Date("2026-12-05T12:00:00Z");
    expect(waited("2026-12-05T11:30:00Z", now)).toBe("30m");
    expect(waited("2026-12-05T07:00:00Z", now)).toBe("5h");
    expect(waited("2026-12-02T12:00:00Z", now)).toBe("3 days");
  });
});
