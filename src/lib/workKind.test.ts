import { describe, expect, it } from "vitest";
import { specialtyOf, workKind } from "../../supabase/functions/_shared/workKind";

describe("workKind", () => {
  it("never reads the city's catch-all subtype alone as a remodel", () => {
    expect(workKind({ description: "749 colleen drive , san jose, california, 95123-4608, usa · Single-Family — Additions/Alterations" })).toBe("Other work");
    expect(workKind({ description: "Single-Family — Additions/Alterations" })).toBe("Other work");
    expect(workKind({ description: "Foundation repair · Single-Family — Additions/Alterations" })).toBe("Other work");
  });

  it("still reads real building work filed under it", () => {
    expect(workKind({ description: "Wall removal · Single-Family — Additions/Alterations" })).toBe("Remodel");
    expect(workKind({ description: "Main house add/alt · Single-Family — Additions/Alterations" })).toBe("Remodel");
    expect(workKind({ description: "Addition/alteration · Single-Family — Additions/Alterations" })).toBe("Remodel");
    expect(workKind({ description: "Reconfigure interior · Single-Family — Additions/Alterations" })).toBe("Remodel");
  });

  it("reads Tesla-style energy permits as solar, and the equipment as equipment", () => {
    expect(workKind({ description: "Solar roof · Single-Family — Additions/Alterations" })).toBe("Solar");
    expect(workKind({ description: "Ess,subpnl,pvsf,bbi · 1 & 2 Family Residential — Photovoltaic & Stationary Storage Battery" })).toBe("Solar");
    expect(workKind({ description: "Sc<=200,evcs · Single-Family — Sub-Trades Only" })).toBe("EV charger or panel");
    expect(workKind({ description: "Split system changeout · Condo — Additions/Alterations" })).toBe("Heating and cooling");
    expect(workKind({ description: "Meter center replacement · Condo — Additions/Alterations" })).toBe("Electrical");
  });
});

describe("specialtyOf", () => {
  it("is the kind most of their permits are for", () => {
    const solar = Array.from({ length: 58 }, () => ({ description: "Pvsf · 1 & 2 Family Residential — Photovoltaic" }));
    expect(specialtyOf([...solar, { description: "Single-Family — Additions/Alterations" }, { description: "Kitchen remodel" }])).toBe("Solar");
  });

  it("is General when nothing stands out or nothing can be read", () => {
    expect(specialtyOf([{ description: "Roof" }, { description: "Kitchen" }, { description: "Bath" }, { description: "Water heater" }])).toBe("General");
    expect(specialtyOf([{ description: "Single-Family — Additions/Alterations" }])).toBe("General");
  });
});
