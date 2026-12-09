import { describe, expect, it } from "vitest";
import type { AreaCrew } from "./areaContractors";
import { crewsForJob, jobOf, JOBS } from "./projectCrews";
import { scopeJob } from "./projectScope";
import { leadLine } from "./crewFit";

const crew = (id: string, kindCounts: Record<string, number>, streets: string[] = ["Elm St"], count?: number): AreaCrew => ({
  id,
  name: id,
  count: count ?? Object.values(kindCounts).reduce((a, b) => a + b, 0),
  lastYear: 0,
  latest: "2026-01-01",
  kinds: Object.keys(kindCounts),
  kindCounts,
  streets: streets.map((name) => ({ name, count: 1 })),
});

describe("jobOf", () => {
  it("reads every job and nothing else", () => {
    for (const j of JOBS) expect(jobOf(j.key)).toBe(j);
    expect(jobOf("pool")).toBeNull();
    expect(jobOf(null)).toBeNull();
  });
});

describe("crewsForJob", () => {
  const roof = jobOf("roof")!;
  const kitchen = jobOf("kitchen")!;

  it("only shows crews with permits for the job, most first", () => {
    const out = crewsForJob([crew("a", { Roof: 2 }), crew("b", { Solar: 9 }), crew("c", { Roof: 5 })], roof, null);
    expect(out.map((c) => c.id)).toEqual(["c", "a"]);
    expect(out[0].jobPermits).toBe(5);
  });

  it("puts anyone who has worked on their street first", () => {
    const out = crewsForJob([crew("a", { Roof: 9 }), crew("b", { Roof: 1 }, ["Lenora Ave"])], roof, "Lenora Ave");
    expect(out[0].id).toBe("b");
    expect(out[0].mine).toBe(true);
  });

  it("fills a thin kitchen list with general remodelers, labelled, never as kitchen permits", () => {
    const out = crewsForJob([crew("k", { Kitchen: 1 }), crew("r", { Remodel: 4 }), crew("s", { Solar: 3 })], kitchen, null);
    expect(out.map((c) => [c.id, c.general])).toEqual([
      ["k", false],
      ["r", true],
    ]);
    expect(out[1].jobPermits).toBe(4);
  });

  it("never pads a roof list with remodelers", () => {
    expect(crewsForJob([crew("r", { Remodel: 4 })], roof, null)).toEqual([]);
  });

  it("garage conversions match ADU and addition permits", () => {
    expect(crewsForJob([crew("a", { "ADU or addition": 2 })], jobOf("garage")!, null)).toHaveLength(1);
  });

  it("before a project is named, builders lead, not installers", () => {
    const out = crewsForJob(
      [crew("solar", { Solar: 40 }), crew("heater", { "Water heater": 30 }), crew("b1", { Remodel: 3 }), crew("b2", { Kitchen: 1, Roof: 2 }), crew("b3", { "ADU or addition": 1 })],
      jobOf("other")!,
      null,
    );
    expect(out.map((c) => c.id)).toEqual(["b1", "b2", "b3"]);
    expect(out[1].jobPermits).toBe(3);
  });

  it("falls back to everyone when few builders filed nearby", () => {
    const out = crewsForJob([crew("solar", { Solar: 4 }), crew("b1", { Remodel: 1 })], jobOf("other")!, null);
    expect(out.map((c) => c.id)).toEqual(["b1", "solar"]);
  });

  it("for a few rooms, crews who've done all of them lead, and the line counts each", () => {
    const job = scopeJob([{ key: "kitchen" }, { key: "bathroom" }]);
    const out = crewsForJob([crew("k", { Kitchen: 9 }), crew("both", { Kitchen: 2, Bathroom: 1 }), crew("b", { Bathroom: 4 })], job, null);
    expect(out.map((c) => c.id)).toEqual(["both", "k", "b"]);
    expect(out[0].breadth).toBe(2);
    expect(leadLine(out[0], out, job, "95124", { now: new Date("2026-06-01") })).toBe("They have 2 kitchen and 1 bathroom permit in 95124 and pulled one as recently as Jan 2026.");
  });
});

describe("installers never pass as remodelers", () => {
  it("leaves a solar company with one stray remodel permit out of a kitchen's remodel fill", () => {
    const tesla = crew("solar-co", { Solar: 58, "EV charger or panel": 1, Remodel: 1 }, ["Elm St"], 67);
    const out = crewsForJob([crew("k", { Kitchen: 2 }), crew("r", { Remodel: 3 }), tesla], jobOf("kitchen")!, null);
    expect(out.map((c) => c.id)).toEqual(["k", "r"]);
  });

  it("leaves installers out of 'who's built near you'", () => {
    const other = jobOf("other")!;
    const out = crewsForJob([crew("a", { Remodel: 2 }), crew("b", { Kitchen: 1 }), crew("c", { Roof: 4 }), crew("solar-co", { Solar: 40, Remodel: 1 })], other, null);
    expect(out.map((c) => c.id)).not.toContain("solar-co");
  });
});
