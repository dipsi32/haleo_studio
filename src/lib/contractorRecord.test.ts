import { describe, expect, it } from "vitest";
import { FRESH_DAYS, RECORD_LIMIT, contractorRecord, recordLines, recordQuestion, shareText, type RecordPermit } from "./contractorRecord";

const now = new Date("2026-12-10T12:00:00Z");
const seen = "2026-12-09T12:00:00Z";
const stale = new Date(now.getTime() - (FRESH_DAYS + 1) * 864e5).toISOString();
const p = (o: Partial<RecordPermit>): RecordPermit => ({
  issued_date: "2025-06-01",
  status: "Active",
  address: "100 Willow St",
  description: "Kitchen remodel",
  work_type: null,
  seen_at: seen,
  ...o,
});

describe("contractorRecord", () => {
  it("counts every permit and the first year", () => {
    const r = contractorRecord([p({ issued_date: "2016-03-01" }), p({ issued_date: "2024-01-01" }), p({ issued_date: null })], { now });
    expect(r.total).toBe(3);
    expect(r.since).toBe(2016);
    expect(r.latest).toBe("2024-01-01");
  });

  it("calls a job underway only when under inspection, recent, and seen lately", () => {
    const r = contractorRecord(
      [
        p({ status: "UnderInspection", issued_date: "2026-02-01" }),
        p({ status: "UnderInspection", issued_date: "2026-02-01", seen_at: stale }),
        p({ status: "UnderInspection", issued_date: "2026-02-01", seen_at: null }),
        p({ status: "Active", issued_date: "2026-02-01" }),
      ],
      { now },
    );
    expect(r.underway).toBe(1);
  });

  it("lists permits still under inspection after two years as long open", () => {
    const r = contractorRecord([p({ status: "UnderInspection", issued_date: "2021-04-01", address: "5 Elm Ave" })], { now });
    expect(r.underway).toBe(0);
    expect(r.longOpen).toEqual([{ street: "Elm Ave", kind: expect.any(String), year: 2021 }]);
  });

  it("only reports an expired permit we saw expired recently (it may have been reactivated and signed off)", () => {
    const r = contractorRecord([p({ status: "Expired", issued_date: "2019-05-01" }), p({ status: "Expired", seen_at: stale })], { now });
    expect(r.expired).toHaveLength(1);
    expect(r.expired[0].year).toBe(2019);
  });

  it("never says anything about status when nothing was seen lately", () => {
    const r = contractorRecord([p({ status: "Expired", seen_at: null }), p({ status: "UnderInspection", seen_at: null })], { now });
    expect(r.current).toBe(false);
    expect(recordLines(r)).toEqual(["2 permits in San José since 2025"]);
  });
});

describe("what it says", () => {
  const r = contractorRecord(
    [
      p({ status: "UnderInspection", issued_date: "2026-05-01" }),
      p({ status: "UnderInspection", issued_date: "2026-08-01" }),
      p({ status: "Expired", issued_date: "2019-05-01", address: "12 Elm Ave", description: "Bathroom remodel" }),
      p({ issued_date: "2016-01-01" }),
    ],
    { now },
  );

  it("says the facts in plain words", () => {
    expect(recordLines(r, { count: 3, word: "kitchens" })).toEqual([
      "4 permits in San José since 2016, 3 for kitchens",
      "2 jobs under city inspection right now",
      "1 permit expired before the city signed off",
    ]);
  });

  it("never claims a sign-off rate or a judgment", () => {
    const all = [...recordLines(r), RECORD_LIMIT, recordQuestion(r) ?? ""].join(" ");
    expect(all).not.toMatch(/%|rate|rated|reliable|trusted|best|vetted|signed off \d/i);
    expect(RECORD_LIMIT).toMatch(/not finished ones/);
  });

  it("writes the question for this contractor", () => {
    expect(recordQuestion(r)).toMatch(/^Ask them about the bathroom on Elm Ave, 2019 permit: it expired before the city signed off\./);
    expect(recordQuestion(contractorRecord([p({})], { now }))).toBeNull();
  });

  it("shares only the facts and the link", () => {
    expect(shareText("Acme Builders", r, "https://haleo.studio/contractors/1")).toBe(
      "Acme Builders, from San José's permit records: 4 permits in San José since 2016. 2 jobs under city inspection right now. 1 permit expired before the city signed off. https://haleo.studio/contractors/1",
    );
  });

  it("says nothing for someone we hold nothing on", () => {
    expect(recordLines(contractorRecord([], { now }))).toEqual([]);
  });
});
