import { describe, expect, it } from "vitest";
import { reachFor, requestMessage, requestSubject, shareSummary } from "./quoteRequest";

const base = { contractorName: "Jon R Crase", job: "kitchen remodel", street: "Lenora Ave", zip: "95124", timing: null, note: "", record: null } as const;

describe("requestMessage", () => {
  it("is written in the homeowner's voice, honest about how we found them", () => {
    const m = requestMessage(base);
    expect(m).toMatch(/^Hi Jon,/);
    expect(m).toContain("I'm planning a kitchen remodel at my home on Lenora Ave in San José (95124).");
    expect(m).toContain("San José's permit records");
    expect(m).not.toMatch(/recommended/i);
    expect(m).toContain("CSLB license number");
  });
  it("never includes a house number", () => {
    expect(requestMessage({ ...base, street: "Lenora Ave" })).not.toMatch(/\d{3,5} Lenora/);
  });
  it("greets a company by its name", () => {
    expect(requestMessage({ ...base, contractorName: "Aria Build & Construction" })).toMatch(/^Hi Aria Build & Construction,/);
  });
  it("adds timing, their note and the home's record only when given", () => {
    const m = requestMessage({ ...base, timing: "asap", note: "Galley kitchen, want to open the wall.", record: "3 earlier permits never got a final sign-off." });
    expect(m).toContain("as soon as possible");
    expect(m).toContain("Galley kitchen, want to open the wall.");
    expect(m).toContain("Good to know before you quote: 3 earlier permits");
    expect(requestMessage(base)).not.toContain("Good to know");
  });
  it("works before they've named the job", () => {
    expect(requestMessage({ ...base, job: null })).toContain("I'm planning a project at my home");
  });
});

describe("reachFor", () => {
  it("offers a text and an email when we have them", () => {
    const r = reachFor({ phone: "(408) 555-0134", email: "jon@crase.co" }, "Hi", "Quote");
    expect(r.sms).toBe("sms:+14085550134?&body=Hi");
    expect(r.mail).toBe("mailto:jon@crase.co?subject=Quote&body=Hi");
  });
  it("offers nothing it can't do (then the app offers copy)", () => {
    expect(reachFor({ phone: null, email: "not-an-email" }, "Hi", "Q")).toEqual({ sms: null, mail: null });
  });
});

describe("requestSubject / shareSummary", () => {
  it("reads naturally", () => {
    expect(requestSubject("kitchen remodel", "Lenora Ave")).toBe("Quote request: Kitchen remodel on Lenora Ave");
    const s = shareSummary({ job: "kitchen remodel", street: "Lenora Ave", sent: [{ name: "Jon R Crase", url: "https://haleo.studio/contractors/1" }], origin: "https://haleo.studio" });
    expect(s).toContain("- Jon R Crase: https://haleo.studio/contractors/1");
    expect(s).toContain("https://haleo.studio/house");
  });
});
