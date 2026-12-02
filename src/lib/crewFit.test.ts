import { describe, expect, it } from "vitest";
import { workKind } from "./houseReport";
import { bare, crewFacts, forContractor, headsUps, leadLine, onThisHome, orderNote, signoffs, type HomeWork } from "./crewFit";
import { crewsForJob, jobOf } from "./projectCrews";
import type { AreaCrew } from "./areaContractors";

const now = new Date("2026-12-01");
const crew = (o: Partial<AreaCrew>): AreaCrew => ({
  id: o.name ?? "x",
  name: "Crew",
  count: 10,
  lastYear: 1,
  latest: "2026-09-14",
  kinds: ["Kitchen"],
  kindCounts: { Kitchen: 4 },
  kindLatest: { Kitchen: "2026-09-14" },
  streets: [{ name: "Curtner Ave", count: 2 }],
  ...o,
});
const kitchen = jobOf("kitchen")!;
const home: HomeWork[] = [
  { kind: "EV charger or panel", what: "EV charger", year: 2021, contractor: "Volt Bros Electric", open: true, words: "EV charger install" },
  { kind: "Solar", what: "Solar", year: 2019, contractor: null, open: false, words: "Rooftop solar PV" },
  { kind: "Roof", what: "New roof", year: 2016, contractor: "BAY BUILDERS & REMODELING, INC.", open: false, words: "Reroof" },
];

describe("crewsForJob ordering", () => {
  it("puts crews doing this lately ahead of a bigger crew that stopped", () => {
    const stale = crew({ name: "Old Hand", kindCounts: { Kitchen: 12 }, kindLatest: { Kitchen: "2018-03-01" }, latest: "2018-03-01" });
    const fresh = crew({ name: "Fresh Co", kindCounts: { Kitchen: 3 }, kindLatest: { Kitchen: "2026-06-01" } });
    expect(crewsForJob([stale, fresh], kitchen, null, 6, now).map((c) => c.name)).toEqual(["Fresh Co", "Old Hand"]);
  });
  it("still puts your street first", () => {
    const street = crew({ name: "Next Door", kindCounts: { Kitchen: 1 }, streets: [{ name: "Lenora Ave", count: 1 }] });
    const big = crew({ name: "Big", kindCounts: { Kitchen: 9 } });
    expect(crewsForJob([big, street], kitchen, "Lenora Ave", 6, now)[0].name).toBe("Next Door");
  });
});

describe("crewFacts", () => {
  const [c] = crewsForJob([crew({ name: "Bay Builders & Remodeling", kindCounts: { Kitchen: 7, Electrical: 2 }, lastYear: 4 })], kitchen, null, 6, now);
  it("says the job count, how recent, the streets and the related trade", () => {
    const f = crewFacts(c, kitchen, "95124", { now });
    expect(f.map((x) => x.text)).toEqual(["7 kitchen permits in 95124", "Latest Sep 2026, 4 permits this past year", "Worked on Curtner Ave", "Also pulls electrical permits (2)"]);
  });
  it("notices when they've worked on this very home", () => {
    expect(crewFacts(c, kitchen, "95124", { now, home })[0]).toMatchObject({ id: "home", text: "Worked on your home in 2016 (new roof)", tone: "good" });
  });
  it("says a stale crew is stale, not current", () => {
    const [old] = crewsForJob([crew({ kindLatest: { Kitchen: "2019-01-01" }, latest: "2019-01-01" })], kitchen, null, 6, now);
    expect(crewFacts(old, kitchen, "95124", { now }).find((x) => x.id === "recent")).toMatchObject({ text: "Last one 2019", tone: "note" });
  });
  it("shows sign-offs only once the city answers, and never as fine before", () => {
    expect(crewFacts(c, kitchen, "95124", { now }).some((x) => x.id === "signoffs")).toBe(false);
    expect(crewFacts(c, kitchen, "95124", { now, checking: true }).find((x) => x.id === "signoffs")?.text).toBe("Checking city sign-offs…");
    const insp = [
      { folder_number: "1", found: true, lifecycle: "closed" as const, approvals: [{ code: "b", label: "Building", status: "complete" as const }, { code: "e", label: "Electrical", status: "complete" as const }] },
      { folder_number: "2", found: true, lifecycle: "in_inspection" as const, approvals: [] },
      { folder_number: "3", found: false },
    ];
    expect(signoffs(insp)).toEqual({ checked: 2, signoffs: 2, finaled: 1 });
    expect(crewFacts(c, kitchen, "95124", { now, inspections: insp }).find((x) => x.id === "signoffs")?.text).toBe("2 city sign-offs on their latest 2 · 1 closed out");
  });
  it("labels a general remodeler as one", () => {
    const [g] = crewsForJob([crew({ name: "Gen", kindCounts: { Remodel: 5 }, kindLatest: { Remodel: "2026-01-01" } })], kitchen, null, 6, now);
    expect(g.general).toBe(true);
    expect(crewFacts(g, kitchen, "95124", { now })[0].text).toBe("5 remodel permits in 95124, room not named");
  });
});

describe("leadLine", () => {
  it("leads with the reasons, in one sentence", () => {
    const ranked = crewsForJob(
      [crew({ name: "A", kindCounts: { Kitchen: 7 }, streets: [{ name: "Lenora Ave", count: 1 }] }), crew({ name: "B", kindCounts: { Kitchen: 3 } })],
      kitchen,
      "Lenora Ave",
      6,
      now,
    );
    expect(leadLine(ranked[0], ranked, kitchen, "95124", { street: "Lenora Ave", now })).toBe(
      "They worked on Lenora Ave, have the most kitchen permits in 95124 (7) and pulled one as recently as Sep 2026.",
    );
  });
  it("doesn't say 'the most' on a tie", () => {
    const ranked = crewsForJob([crew({ name: "A", kindCounts: { Kitchen: 1 } }), crew({ name: "B", kindCounts: { Kitchen: 1 } })], kitchen, null, 6, now);
    expect(leadLine(ranked[0], ranked, kitchen, "95124", { now })).toBe("They have 1 kitchen permit in 95124 and pulled one as recently as Sep 2026.");
  });
  it("doesn't say 'the most' when they're not", () => {
    const ranked = crewsForJob(
      [crew({ name: "A", kindCounts: { Kitchen: 2 }, streets: [{ name: "Lenora Ave", count: 1 }] }), crew({ name: "B", kindCounts: { Kitchen: 9 } })],
      kitchen,
      "Lenora Ave",
      6,
      now,
    );
    expect(leadLine(ranked[0], ranked, kitchen, "95124", { now })).not.toContain("the most");
  });
});

describe("headsUps", () => {
  it("connects an EV charger to a kitchen's electrical load", () => {
    const h = headsUps(kitchen, home);
    expect(h[0]).toMatchObject({ id: "panel", fact: "An EV charger went in (2021)." });
    expect(h[0].ask).toContain("panel capacity");
  });
  it("connects solar to a new roof, and the old roof to a repair question", () => {
    expect(headsUps(jobOf("roof"), home).map((x) => x.id)).toEqual(["solar", "roof"]);
  });
  it("tells the contractor the same thing, in their terms", () => {
    expect(forContractor(headsUps(kitchen, home))).toBe("An EV charger went in (2021), so please check panel capacity; an earlier permit never got a final sign-off.");
    expect(forContractor([])).toBeNull();
  });
  it("says nothing it can't tie to the record", () => {
    expect(headsUps(kitchen, [])).toEqual([]);
    expect(headsUps(jobOf("other"), home)).toEqual([]);
  });
  it("matches a crew to this home's own permits by name", () => {
    expect(onThisHome({ name: "Bay Builders & Remodeling" }, home)?.year).toBe(2016);
    expect(onThisHome({ name: "Bay Area Roofing" }, home)).toBeNull();
  });
});

it("reads the city's catch-all 'Additions/Alterations' as a remodel, not an addition", () => {
  expect(workKind({ description: "Water heater swap · Single-Family — Additions/Alterations" })).toBe("Water heater");
  expect(workKind({ description: "Reconfigure interior · Single-Family — Additions/Alterations" })).toBe("Remodel");
  expect(workKind({ description: "Addition / alterations · Single-Family — Additions/Alterations" })).toBe("ADU or addition");
  expect(bare("Urban Pacific Builders Inc.")).toBe("Urban Pacific Builders Inc");
});

it("orderNote says how, and that it isn't a rating", () => {
  expect(orderNote(kitchen)).toBe("Your street first, then crews doing this lately, then the most kitchen permits. Counts from the city, not ratings.");
});
