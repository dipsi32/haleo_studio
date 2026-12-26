import { describe, expect, it } from "vitest";
import type { RecordRow } from "./homeRecord";
import type { GroundRow } from "./houseReport";
import { homeFacts, homeStory, schoolLine } from "./homeStory";

const row = (year: number, what: string, state: RecordRow["state"], description: string | null = null): RecordRow =>
  ({
    permit: `${year}-1`,
    year,
    what,
    state,
    stateLabel: state,
    contractor: null,
    signoffs: [],
    detail: { type: null, description, issued: `${year}-01-01`, finaled: state === "finaled" ? `${year}-06-01` : null, expires: null },
    docs: [],
  }) as unknown as RecordRow;

const rows = [
  row(1960, "Building Permit", "unknown"),
  row(2016, "Reroof", "expired", "REROOF"),
  row(2021, "Electrical", "expired", "EV CHARGER"),
  row(2025, "Addition", "finaled", "FRONT ADDITION FOR (N) FOYER, KITCHEN REMODEL"),
];
const facts = [
  { label: "Lot size", value: "7,858 sq ft" },
  { label: "Soil", value: "Clay Loam" },
  { label: "Groundwater depth", value: "10 to 20 ft." },
  { label: "Near a park or trail", value: "Yes" },
  { label: "School district", value: "Union Elementary School District, Campbell Union High School District" },
  { label: "Part of San José since", value: "Jun 9, 1955" },
];
const clear = (id: GroundRow["id"], source: string): GroundRow => ({ id, map: "", status: "clear", title: "", meaning: "", source, href: "" });

describe("homeStory", () => {
  const s = homeStory({ street: "5343 Lenora Ave", rows, facts, ground: [clear("fire", "CAL FIRE"), clear("seismic", "California Geological Survey")], now: new Date("2026-12-23") });

  it("opens with how long the city has kept notes, not a guessed build year", () => {
    expect(s.title).toBe("Your house has been keeping notes since 1960.");
    expect(s.paras.join(" ")).not.toMatch(/built/i);
  });
  it("places the house from the lot's own record", () => {
    expect(s.paras[0]).toBe(
      "It's been part of San José since 1955, and it sits on a 7,858 sq ft lot, close to a park or trail. It's in the Union Elementary and Campbell Union High school districts.",
    );
  });
  it("names the latest work, newest first, and says signed off only when it was", () => {
    expect(s.paras[1]).toContain("4 permits in 66 years.".replace("4", "Four"));
    expect(s.paras[1]).toContain("2025 front foyer addition and remodel, signed off; 2021 EV charger; 2016 reroof");
  });
  it("says only what the hazard maps cleared", () => {
    expect(s.paras[2]).toBe("Underneath: clay loam soil and groundwater 10 to 20 ft down. On the state and federal hazard maps: no fire hazard zone and no liquefaction or landslide zone.");
    expect(s.paras[2]).not.toMatch(/flood/);
    expect(s.sources).toContain("CAL FIRE");
  });
  it("leaves out what it doesn't have", () => {
    const bare = homeStory({ street: "1 A St", rows: [] });
    expect(bare.title).toBe("Here's what the city knows about 1 A St.");
    expect(bare.paras).toEqual(["The city's online file has no permits on it."]);
  });
});

describe("schoolLine", () => {
  it("drops the boilerplate", () => {
    expect(schoolLine("San Jose Unified School District")).toBe("San Jose Unified school district");
  });
});


describe("home facts, at a glance", () => {
  it("cuts the story into small true pieces, and leaves out what we don't have", () => {
    const f = homeFacts({
      rows: [row(1956, "Building permit", "finaled"), row(2016, "Reroof", "finaled")],
      facts: [{ label: "Lot size", value: "7,858 sq. ft." }],
      ground: [],
      now: new Date("2026-12-24"),
    });
    expect(f[0]).toEqual({ label: "On file", value: "2 permits", note: "since 1956, 70 years" });
    expect(f[1]).toMatchObject({ label: "Latest work", note: "signed off" });
    expect(f.find((x) => x.label === "Lot")?.value).toBe("7,858 sq ft");
    expect(f.some((x) => x.label === "Schools" || x.label === "Hazard maps")).toBe(false);
  });
});
