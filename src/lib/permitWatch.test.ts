import { describe, expect, it } from "vitest";
import { diffWatch, firstEmail, isInspection, snapshotOf, standing, stepWords, updateEmail, type Snapshot } from "../../supabase/functions/_shared/permitWatch";

const now = new Date("2026-12-03T18:00:00Z");
// The portal's own shapes, trimmed from permit 2026-123611-RS.
const folder = (over: Record<string, unknown> = {}) => ({
  folder: { issueDate: "09/09/2026", finalDate: null, expiryDate: "03/22/2027", ...over },
  validStatus: { description: "Under Inspection" },
});
const procs = (extra: { name: string; status: string; endDate?: string | null }[] = []) => [
  { name: "Building Application Received", status: "Closed", endDate: "07/06/2026" },
  { name: "RS Building Review", status: "Closed", endDate: "09/02/2026" },
  { name: "Piers", status: "Closed", endDate: "09/23/2026" },
  { name: "Building Final", status: "Open", endDate: null },
  ...extra,
];

describe("snapshotOf", () => {
  it("reads the portal's dates and steps", () => {
    const s = snapshotOf(folder(), procs());
    expect(s.issued).toBe("2026-09-09");
    expect(s.expires).toBe("2027-03-22");
    expect(s.steps.find((x) => x.name === "Piers")?.end).toBe("2026-09-23");
  });
});

describe("isInspection", () => {
  it("keeps visits to the house, drops paperwork", () => {
    expect(isInspection("Piers")).toBe(true);
    expect(isInspection("U/F Plumbing")).toBe(true);
    expect(isInspection("RS Building Review")).toBe(false);
    expect(isInspection("Building Completeness Check")).toBe(false);
  });
});

describe("diffWatch", () => {
  const prev: Snapshot = snapshotOf(folder(), procs());

  it("says nothing when nothing moved", () => {
    expect(diffWatch(prev, snapshotOf(folder(), procs()), now, false)).toEqual({ changes: [], warnedExpiry: false, stop: null });
  });

  it("says an inspection was marked done, in plain words, never 'passed'", () => {
    const d = diffWatch(prev, snapshotOf(folder(), procs([{ name: "U/F Plumbing", status: "Closed", endDate: "12/02/2026" }])), now, false);
    expect(d.changes).toEqual([{ kind: "done", line: "The city marked the underfloor plumbing inspection done on Dec 2." }]);
    expect(d.changes[0].line).not.toMatch(/passed/);
  });

  it("ignores paperwork steps", () => {
    const d = diffWatch(prev, snapshotOf(folder(), procs([{ name: "Issuance Review", status: "Closed", endDate: "12/02/2026" }])), now, false);
    expect(d.changes).toEqual([]);
  });

  it("stops watching once the final is done", () => {
    const next = snapshotOf(folder(), procs().map((p) => (p.name === "Building Final" ? { ...p, status: "Closed", endDate: "12/03/2026" } : p)));
    const d = diffWatch(prev, next, now, false);
    expect(d.stop).toBe("finaled");
    expect(d.changes[0].line).toMatch(/^Finaled\. The city marked the final inspection done on Dec 3\./);
  });

  it("warns once when the permit expires within 30 days with no final", () => {
    const soon = snapshotOf(folder({ expiryDate: "12/20/2026" }), procs());
    const first = diffWatch(prev, soon, now, false);
    expect(first.changes[0].kind).toBe("expiring");
    expect(first.changes[0].line).toMatch(/expires on Dec 20, in 17 days/);
    expect(first.warnedExpiry).toBe(true);
    expect(diffWatch(soon, soon, now, true).changes).toEqual([]);
  });

  it("stops watching when it expires without a final", () => {
    const d = diffWatch(prev, snapshotOf(folder({ expiryDate: "11/30/2026" }), procs()), now, true);
    expect(d.stop).toBe("expired");
  });
});

describe("emails", () => {
  const w = { what: "Foundation repair", street: "1060 Terra Noble Wy", permit: "2026-123611-RS" };
  const snap = snapshotOf(folder(), procs());

  it("the first email says where it stands, and asks a guest to confirm", () => {
    expect(standing(snap, now)).toEqual({ done: ["Piers, Sep 23"], open: ["Building Final"] });
    const e = firstEmail(w, snap, now, { confirm: "https://x/confirm", stop: "https://x/stop", house: "https://x/house" });
    expect(e.subject).toMatch(/^Confirm/);
    expect(e.text).toContain("Done so far: Piers, Sep 23.");
    expect(e.html).toContain("Keep me posted");
    expect(e.html).toContain("doesn't inspect or vouch");
  });

  it("a signed-in member is set straight away", () => {
    const e = firstEmail(w, snap, now, { confirm: null, stop: "s", house: "h" });
    expect(e.text).toMatch(/You're set/);
  });

  it("an expired permit's email offers to find someone to close it out", () => {
    const d = diffWatch(snap, snapshotOf(folder({ expiryDate: "11/30/2026" }), procs()), now, true);
    const e = updateEmail(w, d, { stop: "s", house: "h", find: "https://x/find" });
    expect(e.html).toContain("Find someone to close it out");
    expect(e.text).toContain("That's the last email about this permit.");
  });

  it("escapes what goes into the HTML", () => {
    const e = updateEmail({ ...w, what: "<b>x</b>" }, { changes: [], warnedExpiry: false, stop: null }, { stop: "s", house: "h", find: "f" });
    expect(e.html).not.toContain("<b>x</b>");
  });
});

describe("stepWords", () => {
  it("says the city's shorthand in words", () => {
    expect(stepWords("U/G Plumbing/Sewer/Storm")).toBe("underground plumbing/sewer/storm");
  });
});
