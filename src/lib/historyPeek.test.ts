import { describe, expect, it } from "vitest";
import { historyPeek } from "./historyPeek";
import { homeRecord, type RecordPermitIn } from "./homeRecord";

const now = new Date("2026-12-03T12:00:00Z");
const p = (year: number, open: boolean, docs = 0): RecordPermitIn => ({
  permit_number: `${year}-1-RS`,
  description: `WORK ${year}`,
  issued_date: `${year}-03-01`,
  final_date: open ? null : `${year}-09-01`,
  status: open ? "Expired" : "Finaled",
  is_open: false,
  is_expired_without_final: open,
  docs: Array.from({ length: docs }, (_, i) => ({ id: `${year}-${i}`, kind: "Permit", category: null, date: null, url: "#" })),
});
const rows = (...ps: RecordPermitIn[]) => homeRecord(ps, [], now).rows;

describe("historyPeek", () => {
  it("counts the home's record in its own numbers", () => {
    const h = historyPeek(rows(p(2025, false, 3), p(2021, true, 2), p(2016, true)));
    expect(h.counts).toBe("3 permits. 5 documents from the city's files.");
    expect(h.finding).toBe("2 never got a final sign-off.");
  });

  it("says nothing alarming when everything closed", () => {
    expect(historyPeek(rows(p(2025, false), p(2020, false))).finding).toBeNull();
  });

  it("pulls unfinished permits into view instead of hiding them behind finished ones", () => {
    const h = historyPeek(rows(p(2025, false), p(2024, false), p(2023, false), p(2022, false), p(2010, true)));
    expect(h.rows.map((r) => r.year)).toEqual([2025, 2024, 2010]);
    expect(h.rest).toBe("2 more permits");
  });

  it("keeps the newest permit in view beside the unfinished ones", () => {
    const h = historyPeek(rows(p(2025, false), p(2021, true), p(2016, true), p(2009, true), p(2005, false)));
    expect(h.rows.map((r) => r.year)).toEqual([2025, 2021, 2016]);
    expect(h.rest).toBe("2 more permits · 1 more never signed off");
  });

  it("counts the unfinished ones it couldn't show", () => {
    const h = historyPeek(rows(p(2025, true), p(2024, true), p(2023, true), p(2022, true), p(2021, false)));
    expect(h.rows.map((r) => r.year)).toEqual([2025, 2024, 2023]);
    expect(h.rest).toBe("2 more permits · 1 more never signed off");
  });

  it("says it plainly when every permit is unfinished", () => {
    expect(historyPeek(rows(p(2021, true), p(2016, true))).finding).toBe("None of them got a final sign-off.");
  });
});

describe("docsPhrase", () => {
  it("says what the documents are, not 'scans'", async () => {
    const { docsPhrase } = await import("./historyPeek");
    expect(docsPhrase(36, { inspections: 14, plans: 3 })).toBe("36 documents from the city's files (14 inspection notices, 3 sets of plans and the permit paperwork)");
    expect(docsPhrase(1, { inspections: 1, plans: 0 })).toBe("1 document from the city's files (1 inspection notice)");
    expect(docsPhrase(4, { inspections: 0, plans: 0 })).toBe("4 documents from the city's files");
  });
});
