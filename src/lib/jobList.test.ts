import { describe, expect, it } from "vitest";
import type { RecordRow } from "./homeRecord";
import { houseAge, tuneupFor } from "./houseAge";
import {
  askFor,
  bundleNote,
  closeoutItem,
  coverLine,
  crewsForList,
  defaultPicks,
  listSub,
  listTitle,
  oneCrew,
  replaceItem,
  requestLines,
  startingList,
  tuneItem,
} from "./jobList";
import type { JobItem } from "./jobList";

const row = (
  year: number,
  what: string,
  state: RecordRow["state"],
  description: string | null = null,
  permit = `${year}-1`,
): RecordRow =>
  ({
    permit,
    year,
    what,
    state,
    stateLabel: state,
    contractor: null,
    signoffs: [],
    detail: {
      type: null,
      description,
      issued: `${year}-01-01`,
      finaled: state === "finaled" ? `${year}-06-01` : null,
      valuation: null,
      inspections: [],
      applied: null,
      expires: state === "expired" ? `${year}-08-01` : null,
    },
    contractors: [],
    docs: [],
  }) as RecordRow;

const NOW = new Date("2026-12-24T12:00:00Z");
// Hallbrook-shaped: an 18-year-old furnace and water heater on one expired permit, a 2006 reroof.
const furnaceWh = row(
  2008,
  "Mechanical",
  "expired",
  "REPLACE FURNACE AND WATER HEATER",
  "2007-043929 RS",
);
const reroof = row(2006, "Reroof", "finaled", "REROOF COMP SHINGLE", "2006-1");
const addition = row(
  2012,
  "Building",
  "expired",
  "REAR ADDITION FOR (N) FAMILY ROOM",
  "2012-9",
);
const ROWS = [
  row(1961, "Building permit", "finaled", "NEW SFD"),
  furnaceWh,
  reroof,
  addition,
];
const { parts } = houseAge(ROWS, NOW);
const by = Object.fromEntries(parts.map((p) => [p.part.key, p]));

describe("the job list starts with what's due, and the open permits the same crew can close", () => {
  it("adds what's past or near its end, and only the open permits in those trades", () => {
    const list = startingList(parts, [furnaceWh, addition]);
    expect(list.map((i) => i.key)).toEqual([
      "replace:water-heater",
      "replace:roof",
      "replace:furnace",
      "closeout:2007-043929 RS",
    ]);
    // The addition is a different crew's work: theirs to add.
    expect(list.some((i) => i.key === "closeout:2012-9")).toBe(false);
  });

  it("starts empty when nothing is due: tune-ups and closeouts are theirs to add", () => {
    const young = houseAge(
      [
        row(2024, "Reroof", "finaled", "REROOF"),
        row(2023, "Plumbing", "finaled", "WATER HEATER"),
      ],
      NOW,
    ).parts;
    expect(startingList(young, [addition])).toEqual([]);
  });

  it("writes each item plainly, for the page and for the request", () => {
    expect(replaceItem(by["water-heater"])).toMatchObject({
      title: "Water heater: replace it",
      detail: "18 years old, from 2008",
      trade: "plumber",
    });
    expect(tuneItem(by.roof, tuneupFor(by.roof)!)).toMatchObject({
      title: "Roof: clear the gutters, check the flashing",
      detail: "Every fall, before the rains",
    });
    expect(closeoutItem(furnaceWh)).toMatchObject({
      title: "Close out the 2008 new furnace permit",
      detail: "Permit 2007-043929 RS, expired Aug 2008, no final inspection",
    });
    expect(
      requestLines([replaceItem(by["water-heater"]), closeoutItem(furnaceWh)]),
    ).toEqual([
      "Water heater: replace it (18 years old, from 2008)",
      "Close out the 2008 new furnace permit (permit 2007-043929 RS, expired Aug 2008, no final inspection)",
    ]);
  });
});

describe("a crew for every part of the list", () => {
  const crew = (
    name: string,
    kindCounts: Record<string, number>,
    latest = "2026-05-01",
    streets: string[] = [],
  ) => ({
    id: name,
    name,
    count: Object.values(kindCounts).reduce((a, b) => a + b, 0),
    lastYear: 2026,
    latest,
    kinds: Object.keys(kindCounts),
    kindCounts,
    kindLatest: Object.fromEntries(
      Object.keys(kindCounts).map((k) => [k, latest]),
    ),
    streets: streets.map((n) => ({ name: n, count: 1 })),
  });
  const items = [
    replaceItem(by["water-heater"]),
    replaceItem(by.furnace),
    closeoutItem(furnaceWh),
    replaceItem(by.roof),
  ];
  const crews = [
    crew("Pipe Only", { "Water heater": 12, Plumbing: 3 }, "2026-05-01", [
      "Hallbrook Dr",
    ]),
    crew("Pipe Two", { "Water heater": 30 }),
    crew("Air Co", { "Heating and cooling": 30 }),
    crew("Big Roofer", { Roof: 40 }),
    crew("Kitchen Co", { Kitchen: 9 }),
  ];

  it("covers every item before adding a second opinion, and never pads with crews who've done none of it", () => {
    const list = crewsForList(crews, items, "Hallbrook Dr", 5, NOW);
    expect(list.filter((x) => x.fills).map((x) => x.crew.name)).toEqual([
      "Pipe Only",
      "Big Roofer",
      "Air Co",
    ]);
    expect(list.some((x) => x.crew.name === "Kitchen Co")).toBe(false);
    expect(defaultPicks(list).map((x) => x.crew.name)).toEqual([
      "Pipe Only",
      "Big Roofer",
      "Air Co",
    ]);
    expect(oneCrew(list, items)).toBe(false);
    expect(coverLine(list[0], items.length)).toBe(
      "Permits for 2 of your 4: water heater, permit closeout",
    );
  });

  it("asks each crew for their part, and tells them what else is happening", () => {
    const list = crewsForList(crews, items, null, 5, NOW);
    const roofer = askFor(
      list.find((x) => x.crew.name === "Big Roofer"),
      items,
    );
    expect(roofer.lines).toEqual([
      "Roof: replace it (20 years old, from 2006)",
    ]);
    expect(roofer.also).toBe(
      "I'm also lining up the water heater, the furnace and the open 2008 permit for the same stretch, so the work could overlap.",
    );
    expect(bundleNote(items, list, "95124")).toMatch(
      /^No one in 95124 has permits for all of it/,
    );
  });

  it("says one crew out loud when one has done all of it", () => {
    const all = crew("Super Brothers", {
      "Water heater": 2,
      "Heating and cooling": 5,
      Roof: 1,
    });
    const list = crewsForList([...crews, all], items, null, 5, NOW);
    expect(list[0].crew.name).toBe("Super Brothers");
    expect(oneCrew(list, items)).toBe(true);
    expect(defaultPicks(list)).toHaveLength(3);
    expect(askFor(list[0], items).also).toBeNull();
    expect(bundleNote(items, list, "95124")).toMatch(
      /^Super Brothers has pulled permits for all of it/,
    );
    expect(bundleNote([items[0]], list, "95124")).toBeNull();
    expect(listTitle(4)).toBe("Four jobs to consider");
    expect(listTitle(1)).toBe("One job to consider");
  });
});

describe("listSub", () => {
  const it1: JobItem = {
    key: "a",
    kind: "replace",
    title: "Water heater: replace it",
    detail: "",
    trade: "plumber",
    kinds: [],
  };
  it("says who started it, and that they're in charge", () => {
    expect(listSub([{ ...it1, suggested: true }])).toMatch(
      /^We started it with the one thing your records point to\. Keep what matters/,
    );
    expect(
      listSub([
        { ...it1, suggested: true },
        { ...it1, key: "b", suggested: true },
      ]),
    ).toMatch(/^We started it with the two things/);
    expect(
      listSub([
        { ...it1, suggested: true },
        { ...it1, key: "b" },
      ]),
    ).toMatch(/^Some of these came from your records/);
    expect(listSub([{ ...it1, suggested: false }])).toMatch(
      /^Everything here, you added\./,
    );
    expect(listSub([it1])).toMatch(/^This list is yours\./);
    expect(listSub([it1])).toMatch(
      /Nothing goes to anyone until you send it\.$/,
    );
  });
});
