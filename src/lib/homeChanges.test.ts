import { describe, expect, it } from "vitest";
import {
  changeKey,
  changeText,
  changesEmail,
  changesSince,
  shortDate,
  sinceLine,
  snapshotOf,
  type SnapPermit,
} from "../../supabase/functions/_shared/homeChanges";

const snap = (p: Partial<SnapPermit> & { permit: string }): SnapPermit => ({
  what: "Reroof",
  status: "Issued",
  finaled: null,
  docs: 2,
  ...p,
});

describe("snapshotOf", () => {
  it("keeps only the few facts we compare, never the record", () => {
    const s = snapshotOf([
      {
        permit: "2016-1-B",
        what: "Reroof",
        status: "Issued",
        finaled: null,
        docs: [{}, {}],
        contractors: ["Acme"],
      } as never,
    ]);
    expect(s).toEqual([
      {
        permit: "2016-1-B",
        what: "Reroof",
        status: "Issued",
        finaled: null,
        docs: 2,
        filed: null,
      },
    ]);
  });
});

describe("changesSince", () => {
  it("says nothing when nothing changed", () => {
    expect(
      changesSince([snap({ permit: "a" })], [snap({ permit: "a" })]),
    ).toEqual([]);
  });
  it("leads with a final sign-off, then new permits, then documents", () => {
    const before = [
      snap({ permit: "a" }),
      snap({ permit: "b", what: "Water heater" }),
    ];
    const now = [
      snap({ permit: "a", status: "Finaled", finaled: "2027-03-03", docs: 3 }),
      snap({ permit: "b", what: "Water heater" }),
      snap({ permit: "c", what: "Solar", status: "Plan check" }),
    ];
    expect(changesSince(before, now).map((c) => c.kind)).toEqual([
      "final",
      "new",
      "docs",
    ]);
  });
  it("quotes the city's status words when they change without a sign-off", () => {
    const [c] = changesSince(
      [snap({ permit: "a", status: "Issued" })],
      [snap({ permit: "a", status: "Expired" })],
    );
    expect(changeText(c)).toBe(
      "Reroof: the city now lists it as “Expired”, where before it said “Issued”.",
    );
  });
  it("tells a permit filed before they last looked apart from a new one", () => {
    const [c] = changesSince(
      [],
      [snap({ permit: "a", what: "New second unit", filed: "2020-06-22" })],
      "2027-03-03T18:00:00Z",
    );
    expect(c).toMatchObject({ kind: "new", earlier: true });
    expect(changeText(c)).toBe(
      "Now in your history: new second unit, filed Jun 22, 2020.",
    );
    const [d] = changesSince(
      [],
      [snap({ permit: "b", what: "Solar", filed: "2027-04-01" })],
      "2027-03-03T18:00:00Z",
    );
    expect(d).toMatchObject({ kind: "new", earlier: false });
  });
  it("ignores a permit that's no longer listed rather than guess why", () => {
    expect(changesSince([snap({ permit: "a" })], [])).toEqual([]);
  });
});

describe("words", () => {
  it("dates without time zones", () => {
    expect(shortDate("2027-03-03T18:00:00Z")).toBe("Mar 3, 2027");
  });
  it("says when they last looked, and the quiet version", () => {
    expect(sinceLine("2027-03-03", 2)).toBe(
      "Since you last looked, on Mar 3, 2027",
    );
    expect(sinceLine("2027-03-03", 0)).toBe(
      "Nothing new in the city's file since you last looked, on Mar 3, 2027.",
    );
  });
  it("names the sign-off plainly", () => {
    expect(
      changeText({
        kind: "final",
        permit: "a",
        what: "reroof",
        date: "2027-03-03",
      }),
    ).toBe("Reroof: the city gave it its final sign-off on Mar 3, 2027.");
  });
  it("keys each change so it's emailed once", () => {
    expect(
      changeKey({ kind: "final", permit: "a", what: "x", date: "2027-03-03" }),
    ).toBe("final:a:2027-03-03");
  });
});

describe("changesEmail", () => {
  const e = changesEmail({
    street: "5343 Lenora Ave",
    changes: [
      { kind: "final", permit: "a", what: "Reroof", date: "2027-03-03" },
    ],
    page: "https://haleo.studio/house/history?x",
    stop: "https://haleo.studio/house/history?stop=t",
  });
  it("puts the news in the subject", () => {
    expect(e.subject).toBe("5343 Lenora Ave: a permit got its final sign-off");
  });
  it("always carries a way to stop, and never claims to vet anyone", () => {
    expect(e.text).toContain(
      "Stop these emails: https://haleo.studio/house/history?stop=t",
    );
    expect(e.html).toContain("doesn't vet, endorse or rate anyone");
  });
});
