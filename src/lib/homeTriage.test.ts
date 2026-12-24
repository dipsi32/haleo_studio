import { describe, expect, it } from "vitest";
import type { RecordRow, RecordState } from "./homeRecord";
import { easyCloseout, ranked, rankedTitle, TIER_LABELS, tierFor, INTENTS, permitNote, planFor, plainScope, standing, systemsOf, triage } from "./homeTriage";

const GENERIC = "Plumbing, electrical or mechanical work only (no structural changes).";
const row = (o: { permit: string; year: number; what: string; state: RecordState; scope?: string | null; issued?: string; finaled?: string; expires?: string; label?: string }): RecordRow => ({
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
  detail: { type: null, description: o.scope ?? null, issued: o.issued ?? null, finaled: o.finaled ?? null, valuation: null, inspections: [], applied: o.issued ?? null, expires: o.expires ?? null },
});

// 5343 Lenora Ave, San José 95124, as the city's portal has it.
const LENORA: RecordRow[] = [
  row({
    permit: "2024-112485 RS",
    year: 2025,
    what: "Addition And Alterations",
    state: "finaled",
    issued: "2025-01-22",
    finaled: "2025-11-12",
    scope:
      "SCOPE OF WORK:\n-CONSTRUCT (N)  92 SQ. FT. FRONT ADDITION FOR (N) FOYER WITH ONE (N) SKYLIGHT, AND (N) COAT CLOSET. \n-CONSTRUCT (N) 38 SQ. FT. FRONT COVERED PORCH.\n-MAJOR KITCHEN REMODEL AND ENLARGE KITCHEN TO INCLUDE ADDING (N) ISLAND. (N) PANTRY CLOSET.\n-DEMO (E) FIREPLACE BETWEEN (E) DINING ROOM AND (E) MASTER BEDROOM. \n-REMODEL AND CONVERT (E) UTILITY ROOM INTO (N) MUDROOM AND (N) LAUNDRY ROOM. \n-DEMO THREE CLOSETS TO CREATE (N) WALK-IN CLSOET AND (N) MASTER BATHROOM. \n-REMOVE (E) FAU. (N) FAU IN ATTIC ACCESS ON HALLWAY.",
  }),
  row({ permit: "2024-111519 RS", year: 2024, what: "Additions/Alterations", state: "cancelled" }),
  row({ permit: "2021-033792 RS", year: 2021, what: "EV Charger And Service", state: "expired", issued: "2021-06-11", expires: "2024-01-15", scope: GENERIC }),
  row({ permit: "2016-104140 RS", year: 2016, what: "ReRoof", state: "expired", issued: "2016-02-03", expires: "2016-08-01" }),
  row({ permit: "2015-103609 SI", year: 2015, what: "Solar", state: "finaled", issued: "2015-12-04", finaled: "2016-02-19", scope: "INSTALL 4.24 KW ROOF MOUNT PV SYSTEM." }),
  row({ permit: "2009-042494 RS", year: 2009, what: "Mechanical work", state: "expired", issued: "2009-12-14", expires: "2010-06-12", scope: GENERIC }),
  row({ permit: "1989-094277 BD", year: 1989, what: "Building Permit", state: "unknown", label: "Closed, no final on record" }),
  row({ permit: "1988-076796 BD", year: 1988, what: "Building Permit", state: "finaled", finaled: "1989-03-29" }),
  row({ permit: "1960-033896 BD", year: 1960, what: "Building Permit", state: "unknown", label: "Closed, no final on record" }),
];
const NOW = new Date("2026-12-22T12:00:00Z");
const PLACE = "5343 Lenora Ave, San José 95124";

describe("plainScope", () => {
  it("turns the city's all-caps scope into one plain line, biggest things first", () => {
    expect(plainScope(LENORA[0])).toBe("Front foyer addition, kitchen and primary bath remodel, new furnace in the attic, plus 4 smaller changes");
  });
  it("reads solar size from the scope", () => {
    expect(plainScope(LENORA[4])).toBe("4.24 kW rooftop solar");
  });
  it("never reads trades into the city's generic sub-trades line", () => {
    expect(plainScope(LENORA[5])).toBe("Mechanical (heating, cooling or vents) work");
    expect(plainScope(LENORA[2])).toBe("EV charger and electrical service");
  });
  it("says when the file doesn't say what a permit was for", () => {
    expect(plainScope(LENORA[6])).toMatch(/doesn't say/);
  });
});

describe("triage", () => {
  const t = triage(LENORA, NOW);
  it("leads with the good news, then the three never signed off", () => {
    expect(t.headline).toBe("Good news: your 2025 addition and remodel is signed off. Three older permits never got a final sign-off.");
    expect(t.watch.map((r) => r.year)).toEqual([2021, 2016, 2009]);
  });
  it("tucks pre-2000 permits away and leaves cancelled ones out", () => {
    expect(t.older).toHaveLength(3);
    expect(t.olderSpan).toEqual([1960, 1989]);
    expect([...t.watch, ...t.recent, ...t.older].some((r) => r.state === "cancelled")).toBe(false);
  });
  it("notices the roof and the solar on the same roof, from the file's dates", () => {
    expect(t.patterns[0]).toBe(
      "Your 2016 reroof permit came two months after the 2015 solar permit, on the same roof. The solar got its final sign-off; the roof never did. If anyone works on the roof or the panels, mention both.",
    );
  });
  it("is calm when everything recent is signed off", () => {
    const clean = triage([LENORA[0], LENORA[4]], NOW);
    expect(clean.watch).toHaveLength(0);
    expect(clean.headline).toBe("Every permit since 2000 got its final sign-off.");
  });
});

describe("systemsOf", () => {
  it("groups what's installed by system, with age and standing", () => {
    const g = systemsOf(LENORA, NOW);
    expect(g.map((x) => x.title)).toEqual(["Roof & solar", "Electrical & EV", "Heating & cooling", "Structure & layout"]);
    const roof = g[0].items;
    expect(roof.map((i) => [i.label, i.year, i.age, i.loose])).toEqual([
      ["Reroof", 2016, 10, true],
      ["4.24 kW rooftop solar", 2015, 11, false],
    ]);
    expect(g[2].items[0].label).toBe("New furnace in the attic");
  });
});

describe("standing", () => {
  it("says what the city's file says, with the date", () => {
    expect(standing(LENORA[2])).toBe("Expired Jan 2024, no final");
    expect(standing(LENORA[0])).toBe("Signed off Nov 2025");
  });
});

describe("easyCloseout", () => {
  it("offers only a recent swap-in-place job the file names exactly", () => {
    // The EV charger, yes. Not the 2016 reroof (the inspector can't see under the shingles) or the 2009 work the file doesn't describe.
    expect(LENORA.filter((r) => easyCloseout(r, NOW)).map((r) => r.year)).toEqual([2021]);
    expect(easyCloseout(row({ permit: "w", year: 2022, what: "Water Heater", state: "expired" }), NOW)).toBe(true);
    expect(easyCloseout(row({ permit: "w", year: 2012, what: "Water Heater", state: "expired" }), NOW)).toBe(false);
    expect(easyCloseout(row({ permit: "x", year: 2020, what: "Addition And Alterations", state: "expired", scope: "FRONT ADDITION FOR (N) FOYER" }))).toBe(false);
    expect(easyCloseout(LENORA[4])).toBe(false);
  });
});

describe("planFor", () => {
  const t = triage(LENORA, NOW);
  const all = INTENTS.map((i) => planFor(i.key, t, PLACE, "Dec 22, 2026"));
  it("tells someone who just bought that these are paperwork gaps, and hands them to a pro", () => {
    const p = planFor("bought", t, PLACE, "x");
    expect(p.title).toMatch(/paperwork gaps, not findings/i);
    expect(p.primary).toMatchObject({ kind: "find" });
  });
  it("writes the remodel brief from the house's own permits", () => {
    const p = planFor("remodel", t, PLACE, "x");
    expect(p.primary).toMatchObject({ kind: "copy" });
    expect(p.primary.kind === "copy" && p.primary.text).toBe(
      [
        "Heads up on 5343 Lenora Ave, San José 95124: three permits on file have no final sign-off.",
        "",
        "○ 2021 · EV charger and electrical service",
        "○ 2016 · Reroof",
        "○ 2009 · Mechanical (heating, cooling or vents) work",
        "",
        "Can we check whether any need closing out before or during the new work?",
        "From the City of San José's permit records.",
      ].join("\n"),
    );
    expect(p.secondary.kind).toBe("find");
  });
  it("writes the agent summary to read in one glance", () => {
    const p = planFor("selling", t, PLACE, "Dec 22, 2026");
    expect(p.primary.kind === "copy" && p.primary.text).toBe(
      [
        "Permits on file · 5343 Lenora Ave, San José 95124",
        "City of San José records, read Dec 22, 2026",
        "",
        "Signed off:",
        "✓ 2025 · Front foyer addition and remodel",
        "✓ 2015 · 4.24 kW rooftop solar",
        "",
        "No final sign-off on record:",
        "○ 2021 · EV charger and electrical service",
        "○ 2016 · Reroof",
        "○ 2009 · Mechanical (heating, cooling or vents) work",
      ].join("\n"),
    );
  });
  it("lists each system on its own line for the tech", () => {
    const p = planFor("repair", t, PLACE, "x");
    const text = p.primary.kind === "copy" ? p.primary.text : "";
    expect(text).toContain("○ Roof & solar: Reroof, 2016 (no final sign-off)");
    expect(text).toContain("✓ Heating & cooling: New furnace in the attic, 2025");
  });
  it("puts what's installed first for a quick repair", () => {
    expect(planFor("repair", t, PLACE, "x").order[0]).toBe("systems");
  });
  it("never claims more than the file says", () => {
    const words = all.flatMap((p) => [p.title, p.body, p.primary.label, "text" in p.primary ? p.primary.text : ""]).join("\n");
    expect(words).not.toMatch(/violation|unsafe|illegal|guarantee|disclosure-ready|emergency|free/i);
  });
  it("captions every chip in six words or fewer", () => {
    for (const i of INTENTS) expect(i.why.split(" ").length).toBeLessThanOrEqual(6);
  });
});

describe("permitNote", () => {
  it("is ready to send as is", () => {
    expect(permitNote(LENORA[2], PLACE)).toBe(
      [
        "Hi, can you check this permit at 5343 Lenora Ave, San José 95124 while you're here?",
        "",
        "○ 2021 · EV charger and electrical service",
        "Permit 2021-033792 RS · Expired Jan 2024, no final inspection",
        "",
        "Can it be closed out?",
        "From the City of San José's permit records.",
      ].join("\n"),
    );
  });
});

describe("what to do first", () => {
  const t = triage(LENORA, NOW);
  it("puts the wiring and the roof first for a sale, the furnace after", () => {
    const list = ranked(t, "selling");
    expect(list.map((x) => [x.r.year, x.tier])).toEqual([
      [2021, 1],
      [2016, 1],
      [2009, 2],
    ]);
    expect(rankedTitle(list, "selling")).toBe("Two to close out before you list, one to have an answer ready.");
  });
  it("puts what a tech touches first for a repair", () => {
    const tiers = Object.fromEntries(t.watch.map((r) => [r.year, tierFor(r, "repair")]));
    expect(tiers).toEqual({ 2021: 1, 2016: 2, 2009: 1 });
  });
  it("gives a reason from what the work was, nothing more", () => {
    const list = ranked(t, "bought");
    expect(list.find((x) => x.r.year === 2016)?.why).toBe("On the roof, where nobody sees it day to day.");
    expect(list.find((x) => x.r.year === 2021)?.why).toBe("Electrical work, mostly inside the walls.");
  });
  it("says so when nothing's open", () => {
    expect(rankedTitle([], "selling")).toBe("Nothing to close out before you list.");
  });
});
