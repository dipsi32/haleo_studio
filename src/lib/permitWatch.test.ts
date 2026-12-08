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
    expect(standing(snap, now)).toEqual({ done: ["Piers, Sep 23"], open: ["Building Final"], changes: [] });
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

describe("plan review alerts", () => {
  // Permit 2026-128256-DW, as the portal showed it in plan review.
  const review = (over: Record<string, unknown> = {}, status = "Under Review") => ({
    folder: { issueDate: null, finalDate: null, expiryDate: null, ...over },
    validStatus: { description: status },
  });
  const steps = (check: string, extra: Record<string, unknown>[] = []) => [
    { name: "Building Application Received", status: "Closed", endDate: "07/20/2026" },
    { name: "Application Completeness Check (DW)", status: check, startDate: "07/22/2026", endDate: null, assignedUser: "Renzel Balance", assignedUserEmail: "renzel.balance@sanjoseca.gov" },
    { name: "Refund Processing", status: "Closed", endDate: "07/21/2026" },
    { name: "Address Assignment", status: "Closed", endDate: "07/21/2026" },
    ...extra,
  ];
  const before = snapshotOf(review(), steps("Routed For Review"));

  it("tells them the day a review asks for changes, names the reviewer, and links the city's page", () => {
    const d = diffWatch(before, snapshotOf(review(), steps("Waiting for Resubmittal")), now, false);
    expect(d.changes).toHaveLength(1);
    expect(d.changes[0].kind).toBe("corrections");
    expect(d.changes[0].line).toBe(
      "The city's application completeness check is waiting for changes (open since Jul 22). The reviewer is Renzel Balance, renzel.balance@sanjoseca.gov. Whoever filed the plans, usually your contractor or designer, gets the city's comments. Worth asking them today.",
    );
    const e = updateEmail({ what: "Deck", street: "123 Main St", permit: "2026-128256-DW" }, d, { stop: "s", house: "h", find: "f", city: "https://permits.sanjoseca.gov/public-portal/permit?folderRSN=2196777" });
    expect(e.subject).toBe("The city asked for changes: your deck permit");
    expect(e.html).toContain("See it on the city's page");
    expect(e.html).toContain("folderRSN=2196777");
  });

  it("doesn't repeat itself while the review still waits", () => {
    const waiting = snapshotOf(review(), steps("Waiting for Resubmittal"));
    expect(diffWatch(waiting, waiting, now, false).changes).toEqual([]);
  });

  it("says when the city received the changes", () => {
    const d = diffWatch(snapshotOf(review(), steps("Waiting for Resubmittal")), snapshotOf(review(), steps("Resubmittal Received")), now, false);
    expect(d.changes.map((c) => c.kind)).toEqual(["resubmitted"]);
  });

  it("never calls a paperwork step on an unissued permit an inspection", () => {
    const d = diffWatch(before, snapshotOf(review(), steps("Routed For Review", [{ name: "PW Development Clearance", status: "Closed", endDate: "12/02/2026" }, { name: "Piers", status: "Closed", endDate: "12/02/2026" }])), now, false);
    expect(d.changes).toEqual([]);
  });

  it("says ready to issue, then issued", () => {
    const ready = snapshotOf(review({}, "Ready to Issue"), steps("Closed"));
    expect(diffWatch(before, ready, now, false).changes.map((c) => c.kind)).toEqual(["ready"]);
    const issued = snapshotOf(review({ issueDate: "12/02/2026", expiryDate: "12/02/2027" }, "Permit(s) Issued"), steps("Closed"));
    const d = diffWatch(ready, issued, now, false);
    expect(d.changes.map((c) => c.kind)).toEqual(["issued"]);
    expect(updateEmail({ what: "Deck", street: "123 Main St", permit: "x" }, d, { stop: "s", house: "h", find: "f" }).subject).toBe("Issued: your deck permit");
  });

  it("stops watching a cancelled permit", () => {
    const d = diffWatch(before, snapshotOf(review({}, "Cancelled"), steps("Routed For Review")), now, false);
    expect(d.stop).toBe("cancelled");
  });

  it("the first email for a permit in review says so, and which reviews wait on changes", () => {
    const e = firstEmail({ what: "Deck", street: "123 Main St", permit: "x" }, snapshotOf(review(), steps("Waiting for Resubmittal")), now, { confirm: "c", stop: "s", house: "h" });
    expect(e.text).toContain("It's with the city for plan review (the city's status: Under Review).");
    expect(e.text).toContain("Waiting for changes: application completeness check.");
    expect(e.text).toContain("a review asking for changes");
    expect(standing(snapshotOf(review(), steps("Waiting for Resubmittal")), now).done).toEqual([]);
  });
});
