import { describe, expect, it } from "vitest";
import { findContactHref, nextSend, personalize, prettyPhone, reachFor, requestMessage, requestSubject, shareSummary, swapLine, TIMING, withoutLink } from "./quoteRequest";

const base = { contractorName: "Jon R Crase", job: "kitchen remodel", street: "Lenora Ave", zip: "95124", timing: null, note: "", record: null } as const;

describe("requestMessage", () => {
  it("opens with Haleo, so the contractor sees where the lead came from", () => {
    const m = requestMessage(base);
    expect(m.split("\n")[0]).toBe("Quote request via Haleo: Kitchen remodel, Lenora Ave, San José");
    expect(m).toContain("I found you on Haleo.");
  });
  it("ends with their record on Haleo, when we have it", () => {
    expect(requestMessage({ ...base, profileUrl: "https://haleo.studio/contractors/c1" })).toMatch(/Your record on Haleo: https:\/\/haleo\.studio\/contractors\/c1$/);
    expect(requestMessage(base)).not.toContain("Your record on Haleo");
  });
  it("is written in the homeowner's voice, honest about how we found them", () => {
    const m = requestMessage(base);
    expect(m).toMatch(/\nHi Jon,\n/);
    expect(m).toContain("I'm planning a kitchen remodel at my home on Lenora Ave in San José (95124).");
    expect(m).toContain("San José's permit records");
    expect(m).not.toMatch(/recommended/i);
    expect(m).toContain("CSLB license number");
  });
  it("never includes a house number", () => {
    expect(requestMessage({ ...base, street: "Lenora Ave" })).not.toMatch(/\d{3,5} Lenora/);
  });
  it("greets a company by its name", () => {
    expect(requestMessage({ ...base, contractorName: "Aria Build & Construction" })).toMatch(/\nHi Aria Build & Construction,\n/);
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
    expect(requestMessage({ ...base, job: null }).split("\n")[0]).toBe("Quote request via Haleo: Home project, Lenora Ave, San José");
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
    expect(requestSubject("kitchen remodel", "Lenora Ave")).toBe("Quote request via Haleo: Kitchen remodel on Lenora Ave");
    const s = shareSummary({ job: "kitchen remodel", street: "Lenora Ave", sent: [{ name: "Jon R Crase", url: "https://haleo.studio/contractors/1" }], origin: "https://haleo.studio" });
    expect(s).toContain("- Jon R Crase: https://haleo.studio/contractors/1");
    expect(s).toContain("https://haleo.studio/house");
  });
});

describe("nextSend", () => {
  const picked = [
    { id: "a", name: "Jon R Crase" },
    { id: "b", name: "Aria Build & Construction" },
    { id: "c", name: "Joe Wetzel" },
  ];
  const contacts = { a: { phone: "4085550134" }, b: { email: "hi@aria.co" }, c: {} };
  it("walks through them in order, each the easiest way", () => {
    expect(nextSend(picked, {}, contacts)).toMatchObject({ person: { id: "a" }, via: "sms", index: 1, total: 3 });
    expect(nextSend(picked, { a: "sms" }, contacts)).toMatchObject({ person: { id: "b" }, via: "email", index: 2 });
    expect(nextSend(picked, { a: "sms", b: "email" }, contacts)).toMatchObject({ person: { id: "c" }, via: "copy", index: 3 });
  });
  it("is done when everyone has it", () => {
    expect(nextSend(picked, { a: "sms", b: "email", c: "copy" }, contacts)).toBeNull();
  });
  it("skips anyone already sent out of order", () => {
    expect(nextSend(picked, { b: "email" }, contacts)).toMatchObject({ person: { id: "a" }, index: 2 });
  });
  it("finds a contact by name in San José", () => {
    expect(findContactHref("Joe Wetzel")).toContain("Joe%20Wetzel%20contractor%20San%20Jose%20CA");
  });
});

describe("a request for several jobs at once", () => {
  it("lists every job and asks for them together", () => {
    const m = requestMessage({ contractorName: "Super Brothers Plumbing", job: "2 jobs at once", street: "Hallbrook Dr", zip: "95124", timing: null, note: "", record: null, list: ["Water heater: replace it (18 years old, from 2008)", "Furnace: replace it (18 years old, from 2008)"] });
    expect(m).toContain("I'd like a quote on these 2 jobs at my home on Hallbrook Dr in San José (95124), done together if you can:");
    expect(m).toContain("• Water heater: replace it (18 years old, from 2008)\n• Furnace: replace it (18 years old, from 2008)");
    expect(m).not.toContain("I'm planning");
  });
});

describe("a crew's part of a bigger job", () => {
  it("adds what else is happening at the house", () => {
    const m = requestMessage({ ...base, job: "a few jobs, done together", list: ["Roof: replace it (20 years old, from 2006)"], also: "I'm also lining up the water heater for the same stretch, so the work could overlap." });
    expect(m).toContain("I'd like a quote on this at my home");
    expect(m).toContain("• Roof: replace it (20 years old, from 2006)\n\nI'm also lining up the water heater");
  });
});

describe("one editable note, per contractor", () => {
  const base = { job: "a few jobs, done together", street: "Lenora Ave", zip: "95124", timing: null, note: "", record: null } as const;
  const a = requestMessage({ ...base, contractorName: "Tesla Energy Operations", list: ["Replace the water heater", "Close out the 2021 EV charger permit"], also: null, profileUrl: "https://haleo.studio/contractors/a" });
  const b = requestMessage({ ...base, contractorName: "Jon R Crase", list: ["Replace the water heater"], also: "I'm also lining up a permit closeout for the same stretch, so the work could overlap.", profileUrl: "https://haleo.studio/contractors/b" });

  it("keeps their words and swaps name, list, also and link", () => {
    const edited = a.replace("Thanks!", "We have a dog, so please text before you come.\n\nThanks!");
    const out = personalize(edited, b);
    expect(out).toContain("Hi Jon,");
    expect(out).not.toContain("Tesla");
    expect(out).toContain("We have a dog");
    expect(out).toContain("• Replace the water heater");
    expect(out).not.toContain("EV charger permit");
    expect(out).toContain("I'm also lining up");
    expect(out.trim().endsWith("https://haleo.studio/contractors/b")).toBe(true);
  });

  it("unedited, it's exactly the fresh message", () => {
    expect(personalize(a, b)).toBe(b);
  });

  it("swaps the timing line in place, before the ask", () => {
    const lines = TIMING.map((t) => t.line);
    const once = swapLine(a, lines, TIMING[0].line);
    expect(once).toContain(TIMING[0].line);
    const twice = swapLine(once, lines, TIMING[2].line);
    expect(twice).not.toContain(TIMING[0].line);
    expect(twice.indexOf(TIMING[2].line)).toBeLessThan(twice.indexOf("If it's a fit"));
    expect(swapLine(twice, lines, null)).toBe(a);
  });

  it("formats a phone", () => {
    expect(prettyPhone("1-408-555-0134")).toBe("(408) 555-0134");
    expect(prettyPhone("555")).toBeNull();
  });
});

describe("greeting", () => {
  it("keeps a business whole, greets a person by first name", () => {
    const m = (n: string) => requestMessage({ ...base, contractorName: n }).split("\n")[2];
    expect(m("Fast Water Heater")).toBe("Hi Fast Water Heater,");
    expect(m("Tesla Energy Operations")).toBe("Hi Tesla Energy Operations,");
    expect(m("Atlas Trillo Heating & Airco")).toBe("Hi Atlas Trillo Heating & Airco,");
    expect(m("Jon R Crase")).toBe("Hi Jon,");
  });
});

describe("withoutLink", () => {
  it("drops the record link, and personalize puts it back last", () => {
    const m = requestMessage({ ...base, profileUrl: "https://haleo.studio/contractors/x" });
    const shown = withoutLink(m) + "\n\nWe have a dog.";
    expect(shown).not.toContain("contractors/x");
    const out = personalize(shown, m);
    expect(out.indexOf("We have a dog.")).toBeLessThan(out.indexOf("Your record on Haleo"));
  });
});
