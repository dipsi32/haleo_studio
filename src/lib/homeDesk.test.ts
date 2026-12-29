import { describe, expect, it } from "vitest";
import { addEntry, deskLine, midSentence, onDay, EMPTY_DESK, fromLocal, jobsLine, leftOff, names, readDesk, shortDay, type Desk, type DeskEntry } from "./homeDesk";
import type { JobItem } from "./jobList";

const job = (key: string, title: string, suggested = true): JobItem => ({ key, kind: "replace", title, detail: "", trade: "plumber", kinds: [], suggested });
const now = new Date("2026-12-30T18:00:00Z");

describe("addEntry", () => {
  it("replaces the same thing on the same day, keeps it on another day", () => {
    const a: DeskEntry = { kind: "note", at: "2026-12-12T10:00:00Z", what: "permit_note", about: "the 2016 reroof", via: "copy", permit: "16-1" };
    let log = addEntry([], a);
    log = addEntry(log, { ...a, at: "2026-12-12T11:00:00Z", via: "share" });
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({ via: "share" });
    log = addEntry(log, { ...a, at: "2026-12-14T09:00:00Z" });
    expect(log).toHaveLength(2);
    // A note about another permit is its own entry.
    log = addEntry(log, { ...a, at: "2026-12-14T09:30:00Z", permit: "19-2", about: "the 2019 solar" });
    expect(log).toHaveLength(3);
  });
  it("keeps at most 200", () => {
    let log: DeskEntry[] = [];
    for (let i = 0; i < 210; i++) log = addEntry(log, { kind: "pdf", at: new Date(Date.UTC(2026, 0, 1 + i)).toISOString() });
    expect(log).toHaveLength(200);
    expect(log[0].at.startsWith("2026-01-11")).toBe(true);
  });
});

describe("words", () => {
  it("names crews plainly", () => {
    expect(names([{ id: "1", name: "Acme" }])).toBe("Acme");
    expect(names([{ id: "1", name: "Acme" }, { id: "2", name: "Bay" }])).toBe("Acme and Bay");
    expect(names([{ id: "1", name: "Acme" }, { id: "2", name: "Bay" }, { id: "3", name: "Cal" }, { id: "4", name: "Dee" }])).toBe("Acme, Bay and 2 more");
  });
  it("dates without the year this year, with it otherwise", () => {
    expect(shortDay("2026-12-12T20:00:00Z", now)).toBe("Dec 12");
    expect(shortDay("2025-06-02T20:00:00Z", now)).toBe("Jun 2, 2025");
  });
  it("says today and yesterday in a sentence, and keeps acronyms", () => {
    expect(onDay("2026-12-30T17:00:00Z", now)).toBe("today");
    expect(onDay("2026-12-12T20:00:00Z", now)).toBe("on Dec 12");
    expect(midSentence("EV charger")).toBe("EV charger");
    expect(midSentence("Reroof")).toBe("reroof");
  });
  it("names the job list's jobs", () => {
    expect(jobsLine([])).toBeNull();
    expect(jobsLine([job("a", "Water heater: replace it")])).toBe("1 job on your job list: water heater");
    expect(jobsLine([job("a", "Water heater: replace it"), job("b", "Roof: tune it up"), job("c", "Close out the 2016 reroof")])).toBe(
      "3 jobs on your job list: water heater, roof and 1 more",
    );
  });
});

describe("leftOff", () => {
  it("is nothing on a first visit, and nothing for a list they haven't touched", () => {
    expect(leftOff(EMPTY_DESK, now)).toBeNull();
    expect(leftOff({ ...EMPTY_DESK, jobs: [job("a", "Water heater: replace it")], jobsSeeded: true }, now)).toBeNull();
  });
  it("lists the job list, then what they did, newest first, and points back to the list", () => {
    const d: Desk = {
      jobs: [job("a", "Water heater: replace it", false)],
      jobsSeeded: true,
      intent: null,
      log: [
        { kind: "pdf", at: "2026-12-10T10:00:00Z" },
        { kind: "asked", at: "2026-12-12T10:00:00Z", job: "a few jobs, done together", who: [{ id: "1", name: "Acme Builders" }, { id: "2", name: "Bay Roofing" }] },
        { kind: "note", at: "2026-12-14T10:00:00Z", what: "permit_note", about: "the 2016 reroof", via: "share" },
      ],
    };
    const l = leftOff(d, now)!;
    expect(l.lines.map((x) => [x.when, x.text])).toEqual([
      [null, "1 job on your job list: water heater"],
      ["Dec 14", "You sent the note about the 2016 reroof"],
      ["Dec 12", "You asked Acme Builders and Bay Roofing about a few jobs, done together"],
      ["Dec 10", "You downloaded the whole history"],
    ]);
    expect(l.next).toEqual({ label: "Your job list and who you asked", to: "#job-list" });
  });
  it("asks them to pick the list up when no one's been asked", () => {
    const l = leftOff({ ...EMPTY_DESK, jobs: [job("a", "Roof: replace it", false)] }, now)!;
    expect(l.next?.label).toBe("Pick up your job list");
  });
});

describe("deskLine", () => {
  it("says the list, the last ask and the weekly check", () => {
    const d = { jobs: [job("a", "x"), job("b", "y")], log: [{ kind: "asked", at: "2026-12-12T10:00:00Z", job: null, who: [{ id: "1", name: "A" }, { id: "2", name: "B" }] }] as DeskEntry[] };
    expect(deskLine(d, true, now)).toBe("2 jobs on your list · asked 2 crews Dec 12 · weekly check on");
    expect(deskLine({ jobs: [], log: [] }, false, now)).toBeNull();
  });
});

describe("saved data", () => {
  it("brings over what this browser kept before", () => {
    expect(fromLocal(null, null)).toBeNull();
    const d = fromLocal({ items: [job("a", "x")], seeded: true }, { job: "a reroof", sent: [{ id: "1", name: "Acme" }], at: "2026-12-01T00:00:00Z" })!;
    expect(d.jobs).toHaveLength(1);
    expect(d.jobsSeeded).toBe(true);
    expect(d.log).toEqual([{ kind: "asked", at: "2026-12-01T00:00:00Z", job: "a reroof", who: [{ id: "1", name: "Acme" }] }]);
  });
  it("drops anything malformed instead of throwing", () => {
    const d = readDesk({ jobs: [null, { key: "a", title: "x" }, { nope: 1 }], jobs_seeded: true, intent: 5, log: [{ kind: "pdf", at: "2026-01-01" }, { kind: "asked" }, "x"] })!;
    expect(d.jobs).toHaveLength(1);
    expect(d.intent).toBeNull();
    expect(d.log).toHaveLength(1);
  });
});
