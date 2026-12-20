import { describe, expect, it } from "vitest";
import { snapshotOf } from "../../supabase/functions/_shared/permitWatch";
import { permitCheck, preview } from "../../supabase/functions/_shared/permitCheck";

const now = new Date("2026-12-20T18:00:00Z");
const w = { permit: "2026-123611-RS", street: "100 Sample St" };
// The portal's own shapes, trimmed and made up (the names are placeholders).
const folder = (over: Record<string, unknown> = {}, status = "Under Inspection") => ({
  folder: { issueDate: "09/09/2026", finalDate: null, expiryDate: "03/22/2027", ...over },
  validStatus: { description: status },
});
type P = { name: string; status: string; endDate?: string | null; startDate?: string | null; assignedUser?: string; assignedUserEmail?: string };
const snap = (f: ReturnType<typeof folder>, procs: P[]) => snapshotOf(f, procs);

const inReview: P[] = [
  { name: "Building Application Received", status: "Closed", endDate: "11/02/2026" },
  { name: "RS Building Review", status: "Closed", endDate: "11/20/2026" },
  { name: "Planning Review", status: "Open", startDate: "11/21/2026" },
];

describe("preview: one line, and whose move it is", () => {
  it("in plan review: the city has it, with how many reviews are done", () => {
    const p = preview(snap(folder({ issueDate: null }, "Under Review"), inReview), now);
    expect(p).toMatchObject({ stage: "review", who: "city", headline: "It's with the city, in plan review" });
    expect(p.sub).toBe("1 of 2 reviews done. Nothing is waiting on you right now.");
  });

  it("every plan review done: the city's own paperwork after them isn't a review", () => {
    const procs = [...inReview.slice(0, 2), { name: "Planning Review", status: "Closed", endDate: "12/10/2026" }, { name: "Issuance Review", status: "Open", startDate: "12/18/2026" }];
    const p = preview(snap(folder({ issueDate: null }, "Tech Rev Complete"), procs), now);
    expect(p).toMatchObject({ stage: "review", who: "city", headline: "Plan review is done. The city is getting it ready to issue." });
    expect(p.sub).toBe("Both reviews are marked done. Nothing is waiting on you right now.");
  });

  it("a review sent back: the move is theirs, said with the date and the days", () => {
    const procs = [...inReview.slice(0, 2), { name: "Planning Review", status: "Waiting for Resubmittal", startDate: "12/05/2026", assignedUser: "Pat Reviewer", assignedUserEmail: "pat@example.gov" }];
    const p = preview(snap(folder({ issueDate: null }, "Under Review"), procs), now);
    expect(p).toMatchObject({ stage: "changes", who: "you" });
    expect(p.sub).toBe("The planning review asked for changes on Dec 5, 15 days ago. Whoever filed the plans has the city's comments.");
  });

  it("ready to issue, issued, inspections, finaled, expired, cancelled", () => {
    expect(preview(snap(folder({ issueDate: null }, "Ready to Issue"), inReview), now).stage).toBe("ready");
    expect(preview(snap(folder(), [{ name: "Piers", status: "Not Started" }]), now).headline).toBe("Issued. Next is the first inspection.");
    expect(preview(snap(folder(), [{ name: "Piers", status: "Closed", endDate: "09/23/2026" }, { name: "Building Final", status: "Open" }]), now).headline).toBe("1 inspection done. The final is still open.");
    expect(preview(snap(folder({ finalDate: "12/01/2026" }), []), now).stage).toBe("finaled");
    expect(preview(snap(folder({ expiryDate: "11/01/2026" }), []), now)).toMatchObject({ stage: "expired", who: "you" });
    expect(preview(snap(folder({}, "Cancelled"), []), now).who).toBe("nobody");
  });
});

describe("permitCheck: every step, the next move, a message already written", () => {
  it("names the reviewer the city lists, and never guesses at the corrections", () => {
    const procs = [...inReview.slice(0, 2), { name: "Planning Review", status: "Waiting for Resubmittal", startDate: "12/05/2026", assignedUser: "Pat Reviewer", assignedUserEmail: "pat@example.gov" }];
    const c = permitCheck(snap(folder({ issueDate: null }, "Under Review"), procs), now, w);
    expect(c.reviewer).toEqual({ name: "Pat Reviewer", email: "pat@example.gov" });
    expect(c.steps.map((s) => [s.name, s.label])).toEqual([
      ["Building application received", "Done"],
      ["Building review", "Done"],
      ["Planning review", "Waiting on changes"],
    ]);
    expect(c.message?.text).toBe("Hi, checking on permit 2026-123611-RS at 100 Sample St. The city's record shows the planning review waiting on changes since Dec 5. Do you have their comments, and when do you expect to send the changes back? Thanks!");
    expect(JSON.stringify(c)).not.toMatch(/passed|approved|guarantee|must|required by code/i);
  });

  it("a shared inbox is not a reviewer", () => {
    const procs = [{ name: "Planning Review", status: "Waiting for Resubmittal", startDate: "12/05/2026", assignedUser: "Permit Specialist" }];
    expect(permitCheck(snap(folder({ issueDate: null }, "Under Review"), procs), now, w).reviewer).toBeNull();
  });

  it("once issued: what's still open, and the expiry date only as the city lists it", () => {
    const procs = [
      { name: "Piers", status: "Closed", endDate: "09/23/2026" },
      { name: "U/F Plumbing", status: "Not Started" },
      { name: "Building Final", status: "Not Started" },
    ];
    const c = permitCheck(snap(folder(), procs), now, w);
    expect(c.next[0]).toBe("Still open on the city's record: underfloor plumbing and building final.");
    expect(c.next).toContain("The city lists an expiry date of Mar 22, 2027.");
    expect(c.message?.to).toBe("Your contractor");
  });

  it("nothing to ask once it's finaled", () => {
    expect(permitCheck(snap(folder({ finalDate: "12/01/2026" }), []), now, w).message).toBeNull();
  });
});
