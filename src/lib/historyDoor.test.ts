import { describe, expect, it } from "vitest";
import { historyDoor } from "./historyDoor";
import { homeRecord, type RecordPermitIn } from "./homeRecord";

const now = new Date("2026-12-03T12:00:00Z");
const p = (year: number, description: string, extra: Partial<RecordPermitIn> = {}): RecordPermitIn => ({
  permit_number: `${year}-1-RS`,
  description,
  issued_date: `${year}-03-01`,
  final_date: `${year}-09-01`,
  status: "Finaled",
  is_open: false,
  is_expired_without_final: false,
  ...extra,
});
const scans = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `d${i}`, kind: "Permit", category: null, date: null, url: "#" }));
const rows = (...ps: RecordPermitIn[]) => homeRecord(ps, [], now).rows;

describe("historyDoor", () => {
  it("shows what's inside that the page doesn't: scans and who did the work", () => {
    const d = historyDoor(
      rows(
        p(2021, "REPLACE 50 GAL WATER HEATER", { docs: scans(2), contractor: "ACME PLUMBING" }),
        p(1998, "REROOF 28 SQ TEAR OFF", { docs: scans(3), contractor: "Bay Roofing" }),
        p(2010, "KITCHEN REMODEL", { contractor: "OWNER BUILDER" }),
      ),
    );
    expect(d.inside).toEqual([
      { value: 5, label: "documents from the city's files" },
      { value: 2, label: "contractors, by name" },
    ]);
    expect(d.oldest).toBe("It goes back to 1998: a new roof.");
    expect(d.permits).toBe(3);
  });

  it("leaves out what we didn't read, instead of saying none", () => {
    const d = historyDoor(rows(p(2020, "INSTALL 5.2 KW ROOF MOUNTED PV SYSTEM")));
    expect(d.inside).toEqual([]);
    expect(d.oldest).toBe("It goes back to 2020: solar panels.");
  });

  it("skips cancelled applications", () => {
    const d = historyDoor(rows(p(2020, "NEW DETACHED ADU 800 SF"), p(1990, "DECK", { status: "Cancelled", final_date: null, contractors: [] })));
    expect(d.permits).toBe(1);
    expect(d.oldest).toBe("It goes back to 2020: an ADU (backyard home).");
  });
});
