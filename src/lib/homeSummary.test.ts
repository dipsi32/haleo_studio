import { describe, expect, it } from "vitest";
import { homeRecord, type RecordPermitIn, type RecordRow } from "./homeRecord";
import { homeSummary, plainName, sizeOf } from "./homeSummary";
import { coverRead, quakeRead } from "./homeReady";
import type { GroundRow } from "./houseReport";

const now = new Date("2026-12-08T12:00:00Z");
const P = (description: string, issued: string, state: "done" | "expired" | "underway", contractor: string | null = null): RecordPermitIn => ({
  permit_number: `${issued.slice(0, 4)}-1${Math.abs(description.length * 7919).toString().slice(0, 5)}-RS`,
  description,
  contractor,
  issued_date: issued,
  final_date: state === "done" ? issued : null,
  status: state === "done" ? "Finaled" : state === "expired" ? "Expired" : "Under Inspection",
  is_open: state === "underway",
  is_expired_without_final: state === "expired",
});
const rowsOf = (...ps: RecordPermitIn[]) => homeRecord(ps, [], now).rows;

const roof = P("REROOF 28 SQ TEAR OFF, CLASS A COMP SHINGLE", "2019-08-02", "done", "TOP NOTCH ROOFING");
const solar = P("INSTALL 5.2 KW ROOF MOUNTED PV SYSTEM", "2016-03-21", "done", "SUNRUN INSTALLATION SERVICES");
const heater = P("REPLACE 50 GAL WATER HEATER", "2009-11-03", "expired");
const kitchen = P("KITCHEN REMODEL, REMOVE NON-BEARING WALL, NEW LIGHTING", "2026-05-14", "underway", "BRIGHT HOME BUILDERS INC");

describe("plainName", () => {
  it("says the city's shorthand the way a homeowner would", () => {
    expect(plainName("REROOF 28 SQ TEAR OFF, CLASS A COMP SHINGLE")).toBe("New roof");
    expect(plainName("INSTALL 5.2 KW ROOF MOUNTED PV SYSTEM")).toBe("Solar panels");
    expect(plainName("REPLACE 50 GAL WATER HEATER")).toBe("New water heater");
    expect(plainName("FAMILY ROOM ADDITION 320 SF")).toBe("Addition");
    expect(plainName("NEW DETACHED ADU 800 SF")).toBe("ADU (backyard home)");
    expect(plainName("SEISMIC RETROFIT, BOLT FOUNDATION")).toBe("Seismic retrofit");
  });
  it("keeps the size when the city wrote it down", () => {
    expect(sizeOf("INSTALL 5.2 KW ROOF MOUNTED PV SYSTEM")).toBe("5.2 kW");
    expect(sizeOf("FAMILY ROOM ADDITION 320 SF")).toBe("320 sq ft");
    expect(sizeOf("REROOF")).toBeNull();
  });
});

describe("homeSummary", () => {
  it("leads with the one thing worth a closer look, then what to do about it", () => {
    const s = homeSummary({ rows: rowsOf(kitchen, roof, solar, heater), reader: "owner" });
    expect(s.headline).toBe("One thing worth a closer look.");
    expect(s.meaning).toMatch(/doesn't mean the work was bad/);
    expect(s.sub).toBe("The permit for the 2009 water heater was never signed off by the city. Everything else that finished is signed off.");
    expect(s.steps.map((x) => x.id)).toEqual(["close", "watch"]);
    expect(s.steps[0].title).toBe("Get the 2009 water heater permit signed off");
    expect(s.steps[1].title).toBe("Get an email when the city moves the 2026 kitchen remodel permit");
    expect(s.facts).toEqual([
      { label: "Permits since 2009", value: "4", status: "total" },
      { label: "Signed off", value: "2", status: "done" },
      { label: "Underway", value: "1", status: "underway" },
      { label: "Never signed off", value: "1", status: "unfinished" },
    ]);
  });

  it("lists every permit in plain words, with one status word each and the city's words kept", () => {
    const s = homeSummary({ rows: rowsOf(kitchen, roof, solar, heater), reader: "owner" });
    expect(s.items.map((i) => `${i.year} ${i.name} · ${i.statusWord}`)).toEqual([
      "2026 Kitchen remodel · Underway",
      "2019 New roof · Signed off",
      "2016 Solar panels · Signed off",
      "2009 New water heater · Never signed off",
    ]);
    expect(s.items[2].size).toBe("5.2 kW");
    expect(s.items[2].by).toBe("Sunrun Installation Services");
    expect(s.items[1].cityWords).toMatch(/REROOF 28 SQ/);
  });

  it("asks a buyer to raise it with the seller", () => {
    const s = homeSummary({ rows: rowsOf(roof, heater), reader: "deal", buyer: true });
    expect(s.steps[0].title).toBe("Ask the seller about the 2009 water heater permit");
  });

  it("all clear says so, and what to do with it", () => {
    const s = homeSummary({ rows: rowsOf(roof, solar), reader: "owner" });
    expect(s.headline).toBe("All clear on paper.");
    expect(s.steps.map((x) => x.id)).toEqual(["keep"]);
  });

  it("work underway isn't a problem", () => {
    const s = homeSummary({ rows: rowsOf(kitchen, roof), reader: "owner" });
    expect(s.headline).toBe("All clear, with work underway.");
  });

  it("nothing found is said plainly, never as clear, and points to the city's archive", () => {
    const s = homeSummary({ rows: [], reader: "owner" });
    expect(s.headline).toBe("No permits found.");
    expect(s.sub).not.toMatch(/clear|clean/i);
    expect(s.steps.map((x) => x.id)).toEqual(["check"]);
    expect(s.facts).toEqual([{ label: "Permits on file", value: "0", status: "total" }]);
  });
});

describe("names the job the way the city labelled it", () => {
  it("calls an EV charger permit an EV charger, not heating and cooling (5343 Lenora Ave, Dec 2026)", () => {
    const row = {
      permit: "2021-033792 RS",
      year: 2021,
      what: "EV Charger And Service",
      state: "expired",
      stateLabel: "Expired, never signed off",
      contractor: null,
      signoffs: [],
      docs: [],
      detail: { description: "Plumbing, electrical or mechanical work only (no structural changes).", type: "1 & 2 Family Detached Dwellings", inspections: [] },
    } as unknown as RecordRow;
    const s = homeSummary({ rows: [row], reader: "owner" });
    expect(s.sub).toMatch(/EV charger/);
    expect(s.sub).not.toMatch(/heating/);
  });
});

describe("homeSummary with the house-ready cards", () => {
  const row = (what: string, year: number, state: RecordRow["state"]): RecordRow => ({
    permit: null, year, what, state, stateLabel: "", contractor: null, signoffs: [], contractors: [], docs: [],
    detail: { type: null, description: null, issued: null, finaled: null, valuation: null, inspections: [], applied: null, expires: null },
  });
  const ground: GroundRow[] = [{ id: "seismic", map: "", status: "clear", title: "No liquefaction or landslide zone", meaning: "", source: "California Geological Survey", href: "" }];

  it("leads with the quake, then the unfinished permit, then the insurance gap: never more than three", () => {
    const rows = [row("Bathroom remodel", 2009, "expired"), row("Building permit", 1960, "finaled"), row("Water heater", 2020, "in_progress")];
    const quake = quakeRead({ rows, ground, zip: "95124" });
    const s = homeSummary({ rows, reader: "owner", ready: { quake, cover: coverRead({ ground, quake }) } });
    expect(s.steps.map((x) => x.id)).toEqual(["quake", "close", "watch"]);
    const calm = [row("Building permit", 1960, "finaled")];
    const q2 = quakeRead({ rows: calm, ground, zip: "95124" });
    expect(homeSummary({ rows: calm, reader: "owner", ready: { quake: q2, cover: coverRead({ ground, quake: q2 }) } }).steps.map((x) => x.id)).toEqual(["quake", "cover"]);
  });

  it("says an unfinished retrofit once, as the close-out", () => {
    const rows = [row("Seismic retrofit", 2015, "expired"), row("Building permit", 1960, "finaled")];
    const quake = quakeRead({ rows, ground, zip: "95124" });
    expect(quake?.status).toBe("unfinished");
    expect(homeSummary({ rows, reader: "owner", ready: { quake, cover: null } }).steps.map((x) => x.id)).toEqual(["close"]);
  });
});

describe("homeSummary, partial record", () => {
  it("never counts a partial read as the whole history", () => {
    const rows = rowsOf(P("ReRoof", "2016-02-03", "expired"), P("Sub-Trades Only", "2021-06-11", "expired"));
    const s = homeSummary({ rows, reader: "owner", partial: true });
    expect(s.headline).toMatch(/only read part/);
    expect(s.sub).toMatch(/not the whole history/);
    expect(s.facts).toEqual([{ label: "Read so far", value: String(rows.length), status: "total" }]);
    expect(`${s.headline} ${s.sub} ${s.meaning}`).not.toMatch(/All clear|Every permit on file|covers the work/);
  });
});
