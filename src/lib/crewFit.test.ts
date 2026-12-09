import { describe, expect, it } from "vitest";
import { workKind } from "./houseReport";
import { bare, checkTally, crewChecks, crewGlance, forContractor, headsUps, leadLine, onThisHome, rankSteps, recordHook, recordLead, signoffs, type CrewCheck, type HomeWork, recordStat } from "./crewFit";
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

describe("crewChecks", () => {
  const [c] = crewsForJob([crew({ name: "Bay Builders & Remodeling", kindCounts: { Kitchen: 7, Electrical: 2 }, lastYear: 4 })], kitchen, null, 6, now);
  const value = (id: string, o: Parameters<typeof crewChecks>[3] = { now }) => crewChecks(c, kitchen, "95124", o).find((x) => x.id === id);
  it("asks the same five things of every crew, in the same order", () => {
    expect(crewChecks(c, kitchen, "95124", { now }).map((x) => x.label)).toEqual([
      "Have they done this kind of job?",
      "Do they work near you?",
      "Are they active lately?",
      "Does their work pass inspection?",
      "Is their license active?",
    ]);
  });
  it("says the job count with the related trade, the streets and how recent", () => {
    expect(value("job")).toMatchObject({ value: "7 kitchen permits in 95124 · 2 electrical", mark: "good" });
    expect(value("near")).toMatchObject({ value: "In 95124: Curtner Ave", mark: "plain" });
    expect(value("recent")).toMatchObject({ value: "Latest Sep 2026 · 4 permits this past year", mark: "good" });
  });
  it("says a stale crew is stale, not current", () => {
    const [old] = crewsForJob([crew({ kindLatest: { Kitchen: "2019-01-01" }, latest: "2019-01-01" })], kitchen, null, 6, now);
    expect(crewChecks(old, kitchen, "95124", { now }).find((x) => x.id === "recent")).toMatchObject({ value: "Last one in 2019", mark: "note" });
  });
  it("never shows sign-offs or a license as fine before anyone has checked", () => {
    expect(value("signoffs")).toMatchObject({ mark: "unknown" });
    expect(value("signoffs", { now, checking: true })).toMatchObject({ value: "Asking the city…", mark: "checking" });
    expect(value("license")).toMatchObject({ value: "No license matched by name yet. Ask for their number; it takes them seconds.", mark: "unknown" });
    expect(value("license", { now, license: undefined })).toMatchObject({ mark: "checking" });
    const insp = [
      { folder_number: "1", found: true, lifecycle: "closed" as const, approvals: [{ code: "b", label: "Building", status: "complete" as const }, { code: "e", label: "Electrical", status: "complete" as const }] },
      { folder_number: "2", found: true, lifecycle: "in_inspection" as const, approvals: [] },
      { folder_number: "3", found: false },
    ];
    expect(signoffs(insp)).toEqual({ checked: 2, signoffs: 2, finaled: 1 });
    expect(value("signoffs", { now, inspections: insp })).toMatchObject({ value: "2 sign-offs on their latest 2 permits · 1 closed out", mark: "good" });
  });
  it("labels a general remodeler as one", () => {
    const [g] = crewsForJob([crew({ name: "Gen", kindCounts: { Remodel: 5 }, kindLatest: { Remodel: "2026-01-01" } })], kitchen, null, 6, now);
    expect(g.general).toBe(true);
    expect(crewChecks(g, kitchen, "95124", { now })[0]).toMatchObject({ value: "5 remodel permits in 95124; the room isn't named", mark: "plain" });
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
    expect(h[0].why).toContain("electrical panel");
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

describe("how we ranked them", () => {
  it("matches the real order, and leaves the judging to them", () => {
    const r = rankSteps(kitchen);
    expect(r.order).toEqual([
      "Anyone who has worked on your street.",
      "Who is still doing this work: a permit in the last three years.",
      "Who has the most kitchen permits in your ZIP.",
    ]);
    expect(r.yours).toMatch(/license number and proof of insurance/);
    expect(r.yours).toMatch(/don't review or endorse/);
  });
  it("adds breadth when they named several rooms", () => {
    expect(rankSteps({ ...kitchen, kinds: ["Kitchen", "Bathroom"], permits: "kitchen and bathroom permits" }).order[1]).toBe(
      "Who has done more of the kinds of work your project needs.",
    );
  });
});

it("says we read the whole record before saying what matters", () => {
  expect(recordLead({ permits: 14, since: 1978, address: "5343 Lenora Ave", project: "kitchen remodel", count: 1 })).toBe(
    "We read all 14 permits on file for 5343 Lenora Ave, back to 1978. One thing matters for your kitchen remodel:",
  );
  expect(recordLead({ permits: 1, since: 2020, address: null, project: "", count: 2 })).toBe("We read the one permit on file for your home. Two things matter for your project:");
});

it("recordHook shows the digging, then what matters", () => {
  expect(recordHook({ permits: 14, since: 1978, project: "kitchen remodel", count: 1 })).toEqual({ lead: "We dug through all 14 permits on your home, back to 1978.", turn: "One of them matters for your kitchen remodel." });
  expect(recordHook({ permits: 1, since: 2020, project: "", count: 1 })).toEqual({ lead: "We dug through the one permit on your home.", turn: "It matters for your project." });
  expect(recordHook({ permits: 9, since: null, project: "roof", count: 2 }).turn).toBe("Two of them matter for your roof.");
});

describe("crewGlance", () => {
  const row = (id: CrewCheck["id"], value: string, mark: CrewCheck["mark"] = "good"): CrewCheck => ({ id, label: id, value, mark });
  it("says the job and how lately, in one line", () => {
    expect(crewGlance([row("job", "1 kitchen permit in 95124"), row("near", "In 95124: Hilary Dr", "plain"), row("recent", "Latest Nov 2026")])).toBe("1 kitchen permit in 95124 · latest Nov 2026");
  });
  it("keeps only the date from how recent", () => {
    expect(crewGlance([row("job", "2 remodel permits in 95124"), row("recent", "Latest Nov 2026 · 3 permits this past year")])).toBe("2 remodel permits in 95124 · latest Nov 2026");
  });
  it("leaves out what it doesn't have", () => {
    expect(crewGlance([row("job", "2 bathroom permits in 95124")])).toBe("2 bathroom permits in 95124");
  });
  it("counts what lines up and what's worth asking", () => {
    expect(checkTally([row("job", "x"), row("near", "x", "plain"), row("recent", "x"), row("license", "x", "unknown"), row("signoffs", "x", "note")])).toEqual({ good: 2, ask: 2 });
  });
});

describe("recordStat", () => {
  it("says it as a share of the record", () => {
    expect(recordStat({ permits: 14, since: 1960, count: 2, project: "ADU or addition" })).toEqual({ big: "2 of 14", small: "permits on your home matter for your ADU or addition" });
    expect(recordStat({ permits: 1, since: 2016, count: 1, project: "" })).toEqual({ big: "1 permit", small: "on your home matters for this job" });
  });
});
