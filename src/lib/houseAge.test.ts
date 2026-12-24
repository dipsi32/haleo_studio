import { describe, expect, it } from "vitest";
import type { RecordRow } from "./homeRecord";
import { ageHeadline, askFor, houseAge, proLine, prosFor, tuneupFor } from "./houseAge";

const row = (year: number, what: string, state: RecordRow["state"], description: string | null = null): RecordRow =>
  ({
    permit: `${year}-${what.length}`,
    year,
    what,
    state,
    stateLabel: state,
    contractor: null,
    signoffs: [],
    detail: { type: null, description, issued: `${year}-01-01`, finaled: state === "finaled" ? `${year}-06-01` : null, valuation: null, inspections: [], applied: null, expires: null },
    contractors: [],
    docs: [],
  }) as RecordRow;

const NOW = new Date("2026-12-24T12:00:00Z");
const ROWS = [
  row(1956, "Building permit", "finaled", "NEW SINGLE FAMILY DWELLING"),
  row(2010, "Plumbing work", "finaled", "REPLACE WATER HEATER 50 GAL"),
  row(2016, "Mechanical", "expired", "REPLACE FAU IN ATTIC"),
  row(2024, "Reroof", "finaled", "REROOF COMP SHINGLE"),
  row(2025, "Building and Electrical work", "finaled", "ROOF MOUNT 7.2 KW SOLAR"),
];

describe("how old is everything", () => {
  const { parts, since, attention } = houseAge(ROWS, NOW);
  const by = Object.fromEntries(parts.map((p) => [p.part.key, p]));

  it("dates each part from its newest permit, against a typical life", () => {
    expect(by["water-heater"]).toMatchObject({ status: "past", age: 16, year: 2010 });
    expect(by["water-heater"].next).toMatch(/^Most last 8 to 12 years, so yours is past that/);
    expect(by.furnace).toMatchObject({ status: "ok", age: 10, noFinal: true });
    expect(by.roof).toMatchObject({ status: "ok", age: 2 });
    expect(by.roof.next).toBe("Most last 20 to 30 years. No replacing it for about 18 years.");
    expect(by.solar).toMatchObject({ status: "ok", age: 1 });
  });

  it("never calls a part with no permit fine", () => {
    expect(by.panel).toMatchObject({ status: "unknown", year: null, line: "No permit on file since 1956" });
    expect(by.panel.next).toMatch(/the file can't say/);
    // Optional parts with no permit (AC, battery) stay off the card.
    expect(by.cooling).toBeUndefined();
    expect(by.battery).toBeUndefined();
    expect(since).toBe(1956);
  });

  it("puts what needs attention first, and says so in the headline", () => {
    expect(parts[0].part.key).toBe("water-heater");
    expect(parts.map((p) => p.status)).toEqual(["past", "unknown", "ok", "ok", "ok"]);
    expect(attention).toBe(1);
    expect(ageHeadline(parts)).toBe("Your water heater is 16 years old.");
  });

  it("counts a part in its last stretch", () => {
    const { parts: p } = houseAge([row(2016, "Plumbing work", "finaled", "WATER HEATER"), row(2000, "Mechanical", "finaled", "NEW FURNACE")], NOW);
    expect(p.map((x) => [x.part.key, x.status])).toEqual([
      ["furnace", "past"],
      ["water-heater", "due"],
      ["roof", "unknown"],
      ["panel", "unknown"],
    ]);
    expect(ageHeadline(p)).toBe("Your furnace is 26 years old. 1 more part is getting there too.");
  });

  it("writes the quote request in their words", () => {
    expect(askFor(by["water-heater"])).toBe("Replace my water heater (16 years old, from 2010)");
    expect(askFor(by.panel)).toBe("Upgrade my electrical panel");
  });

  it("is calm when nothing's old", () => {
    const { parts: p } = houseAge([row(2024, "Reroof", "finaled", "REROOF"), row(2022, "Plumbing", "finaled", "WATER HEATER"), row(2021, "Mech", "finaled", "NEW FURNACE"), row(2020, "Electrical", "finaled", "SERVICE UPGRADE 200A")], NOW);
    expect(ageHeadline(p)).toBe("Everything on file has plenty of life left.");
  });
});

describe("who's done it near you", () => {
  const crew = (id: string, kindCounts: Record<string, number>, kindLatest: Record<string, string>, streets: string[] = []) => ({
    id,
    name: id,
    count: Object.values(kindCounts).reduce((a, b) => a + b, 0),
    lastYear: 2026,
    latest: "2026-01-01",
    kinds: Object.keys(kindCounts),
    kindCounts,
    kindLatest,
    streets: streets.map((name) => ({ name, count: 1 })),
  });
  const crews = [
    crew("Remodel Co", { Remodel: 30 }, { Remodel: "2026-05-01" }),
    crew("Pipe Pros", { "Water heater": 4, Plumbing: 2 }, { "Water heater": "2026-03-10" }),
    crew("Tank Town", { "Water heater": 9 }, { "Water heater": "2021-02-01" }),
    crew("Next Door Plumbing", { "Water heater": 1 }, { "Water heater": "2025-11-02" }, ["Zinnia Ln"]),
  ];
  const wh = houseAge([row(2010, "Plumbing", "finaled", "WATER HEATER")], NOW).parts.find((p) => p.part.key === "water-heater")!.part;

  it("only lists crews with permits for that exact work, their street first, then current ones", () => {
    const list = prosFor(crews, wh, "Zinnia Ln", 3, NOW);
    expect(list.map((c) => c.name)).toEqual(["Next Door Plumbing", "Pipe Pros", "Tank Town"]);
    expect(list.some((c) => c.name === "Remodel Co")).toBe(false);
  });

  it("says what the count is, from the city", () => {
    const [, pipe] = prosFor(crews, wh, "Zinnia Ln", 3, NOW);
    expect(proLine(pipe, wh, "95124")).toBe("4 water heater permits in 95124 · latest Mar 2026");
  });
});

describe("reads the permit's own words for longer-lived kinds", () => {
  it("gives a tankless heater and a tile roof their longer lives", () => {
    const { parts } = houseAge([row(2010, "Plumbing", "finaled", "INSTALL TANKLESS WATER HEATER"), row(1995, "Reroof", "finaled", "REROOF CONCRETE TILE")], NOW);
    const wh = parts.find((p) => p.part.key === "water-heater")!;
    const roof = parts.find((p) => p.part.key === "roof")!;
    expect(wh).toMatchObject({ status: "due", life: [15, 20], lifeNote: null });
    expect(roof).toMatchObject({ status: "ok", age: 31, life: [40, 60] });
  });
  it("names the default's assumption when it applies", () => {
    const { parts } = houseAge([row(2010, "Plumbing", "finaled", "WATER HEATER")], NOW);
    expect(parts.find((p) => p.part.key === "water-heater")!.lifeNote).toBe("a tank water heater; tankless ones last longer");
  });
});

describe("the service sticker", () => {
  const solarAt = (year: number, desc: string) => houseAge([row(year, "Building and Electrical work", "finaled", desc)], NOW).parts.find((p) => p.part.key === "solar")!;

  it("puts a solar cleaning in kWh and dollars, with the math shown", () => {
    const a = solarAt(2015, "ROOF MOUNT 7.2 KW SOLAR");
    expect(a.kw).toBe(7.2);
    const t = tuneupFor(a)!;
    // 7.2 × 1450 = 10,440 kWh; 3–5% = 313–522 kWh; × 40¢ = $125–$209.
    expect(t.gain).toEqual({
      big: "About 310–520 kWh a year back",
      small: "Roughly $130–$210 a year at PG&E's ~40¢ a kWh",
      math: "7.2 kW × about 1,450 kWh per kW a year in San José × 3–5% lost to a dry summer's dust",
    });
    expect(t.extra).toMatch(/about 6% less than new.*inverter/);
  });

  it("gives no dollar figure under the post-2023 export rules, and no numbers without a size", () => {
    expect(tuneupFor(solarAt(2024, "ROOF MOUNT 5 KW SOLAR"))!.gain!.small).toBeNull();
    expect(tuneupFor(solarAt(2024, "SOLAR PANELS"))!.gain).toBeNull();
  });

  it("warns that flushing a very old tank can stir up a leak", () => {
    const { parts } = houseAge([row(2008, "Plumbing", "finaled", "WATER HEATER")], NOW);
    expect(tuneupFor(parts.find((p) => p.part.key === "water-heater")!)!.extra).toMatch(/stir up a leak/);
  });

  it("has a sticker for every part, and life left only where we can date it", () => {
    const { parts } = houseAge(ROWS, NOW);
    for (const a of parts) expect(tuneupFor(a)).not.toBeNull();
    const by = Object.fromEntries(parts.map((p) => [p.part.key, p]));
    expect(by.panel.left).toBeNull();
    expect(by["water-heater"].left).toBe(0);
    expect(by.roof.left).toBeCloseTo(1 - 2 / 30);
  });
});
