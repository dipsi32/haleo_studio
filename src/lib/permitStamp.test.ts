import { describe, expect, it } from "vitest";
import type { RecordRow, RecordState } from "./homeRecord";
import { groupOf, stampLead, stampOf, tallyOf } from "./permitStamp";

const row = (o: { permit: string; year: number; what: string; state: RecordState; scope?: string | null; finaled?: string; expires?: string; label?: string }): RecordRow => ({
  permit: o.permit,
  year: o.year,
  what: o.what,
  state: o.state,
  stateLabel: o.label ?? o.state,
  contractor: null,
  contractors: [],
  signoffs: [],
  docs: [],
  rsn: null,
  detail: { type: null, description: o.scope ?? null, issued: null, finaled: o.finaled ?? null, valuation: null, inspections: [], applied: null, expires: o.expires ?? null },
});

const ev = row({ permit: "2021-1", year: 2021, what: "EV charger", state: "expired", scope: "Install EV charger and upgrade electrical service", expires: "2024-01-10" });
const hvac = row({ permit: "2009-1", year: 2009, what: "Mechanical", state: "expired", scope: "Replace furnace", expires: "2010-06-01" });
const solar = row({ permit: "2015-1", year: 2015, what: "Solar", state: "finaled", scope: "4.24 kW rooftop solar", finaled: "2015-09-01" });
const gone = row({ permit: "2024-1", year: 2024, what: "Addition", state: "cancelled", label: "Cancelled" });
const now = row({ permit: "2026-1", year: 2026, what: "Reroof", state: "in_progress" });
const tree = row({ permit: "2013-1", year: 2013, what: "Tree removal", state: "unknown", label: "City status: Approved" });
const old = row({ permit: "1985-1", year: 1985, what: "Building", state: "unknown", label: "Closed, no final on record" });

describe("stampOf", () => {
  it("grades a missing final by what the work touches: wiring first, a furnace after", () => {
    expect(stampOf(ev)).toMatchObject({ kind: "first", label: "Tie up first", why: "Electrical work, mostly inside the walls." });
    expect(stampOf(ev).city).toMatch(/^Expired Jan 2024/);
    expect(stampOf(hvac)).toMatchObject({ kind: "close", label: "Loose end" });
  });
  it("says signed off, underway, nothing to do and on file plainly, and never asks anything of them", () => {
    expect(stampOf(solar)).toMatchObject({ kind: "sealed", label: "Closed out", city: "Signed off Sep 2015", why: null });
    expect(stampOf(now).kind).toBe("underway");
    expect(stampOf(gone)).toMatchObject({ kind: "none", label: "Cancelled" });
    expect(stampOf(tree)).toMatchObject({ kind: "record", label: "On file", city: "City status: Approved" });
    expect(stampOf(old)).toMatchObject({ kind: "record", label: "Closed", city: "No final on record" });
    expect([now, gone, tree, solar].map((r) => groupOf(stampOf(r).kind))).toEqual(["rest", "rest", "rest", "sealed"]);
  });
});

describe("tally and lead", () => {
  it("counts each kind", () => {
    expect(tallyOf([ev, hvac, solar, gone, now, tree])).toEqual({ first: 1, close: 1, sealed: 1, underway: 1, none: 1, record: 1, total: 6 });
  });
  it("leads with the count and where to start, in one line", () => {
    expect(stampLead([solar, hvac, ev, old])).toBe("Two loose ends. Start with the 2021 EV charger and electrical service.");
    expect(stampLead([solar, hvac])).toBe("One loose end. Start with the 2009 new furnace.");
  });
  it("only says closed out when nothing is loose", () => {
    expect(stampLead([solar, gone, old])).toBe("No loose ends. Every permit that went ahead was closed out.");
    expect(stampLead([gone])).toBe("No loose ends on file.");
  });
});
