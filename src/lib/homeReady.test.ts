import { describe, expect, it } from "vitest";
import { coverRead, CRAWL_ANSWER, EBB, isRetrofit, quakeRead, QUAKE_SHARE } from "./homeReady";
import { homeRecord, type RecordRow } from "./homeRecord";
import { fromCity, type CityPermit } from "./cityRecord";
import type { GroundRow } from "./houseReport";
import sample from "./fixtures/cityRecordSample.json";

// A real San José record (numbers and names removed): 17 permits since 1960, and a
// Brace & Bolt retrofit permit that was cancelled.
const NOW = new Date("2026-12-20");
const real = homeRecord((sample as CityPermit[]).map(fromCity), [], NOW).rows;

const g = (id: GroundRow["id"], status: GroundRow["status"], title = ""): GroundRow => ({ id, map: id, status, title, meaning: "", source: id === "seismic" ? "California Geological Survey" : id === "flood" ? "FEMA" : "CAL FIRE", href: "" });
const clear = [g("fire", "clear", "Not in a fire hazard zone"), g("flood", "clear", "Minimal flood risk (zone X)"), g("seismic", "clear", "No liquefaction or landslide zone")];

const row = (what: string, year: number | null, state: RecordRow["state"], type: string | null = null): RecordRow => ({
  permit: null,
  year,
  what,
  state,
  stateLabel: "",
  contractor: null,
  signoffs: [],
  contractors: [],
  docs: [],
  detail: { type, description: null, issued: null, finaled: null, valuation: null, inspections: [], applied: null, expires: null },
});

describe("quakeRead", () => {
  it("reads a cancelled Brace & Bolt permit on a real record as no retrofit, and says so", () => {
    expect(real.filter(isRetrofit)).toHaveLength(1);
    const q = quakeRead({ rows: real, ground: clear, zip: "95124" })!;
    expect(q.status).toBe("none");
    expect(q.oldest).toBe(1960);
    expect(q.sub).toMatch(/^Its oldest permit is from 1960, and none of its \d+ permits is an earthquake retrofit\. A 2021 retrofit permit was started and then cancelled\.$/);
    expect(q.facts.map((f) => f.value)).toEqual(["1960", "Cancelled, 2021", "No"]);
    expect(q.ebbZip).toBe(true);
  });

  it("raises it only for a house we know is older than 1980", () => {
    expect(quakeRead({ rows: [row("Kitchen remodel", 1985, "finaled")], ground: clear, zip: "95124" })).toBeNull();
    expect(quakeRead({ rows: [row("New house", 1979, "finaled")], ground: clear, zip: "95124" })).toBeNull();
    expect(quakeRead({ rows: [], ground: clear, zip: "95124" })).toBeNull();
    expect(quakeRead({ rows: [row("Kitchen remodel", 1978, "finaled")], ground: clear, zip: "95124" })?.status).toBe("none");
  });

  it("thanks a signed-off retrofit and points at the insurer, whatever the house's age", () => {
    const q = quakeRead({ rows: [row("Seismic retrofit", 2019, "finaled"), row("Roof", 2020, "finaled")], ground: clear, zip: "95124" })!;
    expect(q.status).toBe("done");
    expect(q.title).toBe("Tell your insurer about your 2019 retrofit");
    expect(q.ebbZip).toBeNull();
  });

  it("knows a retrofit by its plan set, and flags one that never got its final", () => {
    const q = quakeRead({ rows: [row("Building permit", 2015, "expired", "Brace & Bolt Std. Plan Set A")], ground: clear, zip: "95124" })!;
    expect(q.status).toBe("unfinished");
    expect(q.title).toBe("Finish the 2015 earthquake retrofit permit");
  });

  it("leaves a retrofit underway to the permit watch", () => {
    expect(quakeRead({ rows: [row("Seismic retrofit", 2026, "in_progress"), row("Roof", 1970, "finaled")], ground: clear, zip: "95124" })).toBeNull();
  });

  it("checks the ZIP against Brace + Bolt's own list, and never calls an unread map clear", () => {
    expect(EBB.zips.has("95137")).toBe(false);
    const q = quakeRead({ rows: [row("Roof", 1970, "finaled")], ground: [g("seismic", "unchecked")], zip: "95137" })!;
    expect(q.ebbZip).toBe(false);
    expect(q.facts.at(-1)).toMatchObject({ value: "Not checked", source: { kind: "unchecked" } });
  });
});

describe("coverRead", () => {
  it("never claims to know their policy, and asks about the retrofit discount when it fits", () => {
    const q = quakeRead({ rows: real, ground: clear, zip: "95124" });
    const c = coverRead({ ground: clear, quake: q });
    expect(c.facts.at(-1)).toMatchObject({ label: "Your current policy", source: { kind: "unchecked" } });
    expect(c.facts.map((f) => f.value)).toEqual(["No", "Minimal risk (zone X)", "No", "Ask your insurer"]);
    expect(c.questions).toHaveLength(3);
    expect(c.questions[2]).toMatch(/retrofit/);
  });

  it("asks about flood insurance for a lot in a FEMA flood zone", () => {
    const c = coverRead({ ground: [g("flood", "zone", "In a FEMA flood zone (AE)")], quake: null });
    expect(c.questions[2]).toMatch(/FEMA flood zone/);
    expect(c.facts.find((f) => f.label === "Flood zone")?.value).toBe("Yes, zone AE");
    expect(c.facts.find((f) => f.label === "Wildfire zone")?.value).toBe("Not checked");
  });
});

describe("voice", () => {
  it("never calls a house safe or earthquake-proof, and quotes no premium", () => {
    const words = [QUAKE_SHARE, ...Object.values(CRAWL_ANSWER), ...[real].flatMap(() => {
      const q = quakeRead({ rows: real, ground: clear, zip: "95124" })!;
      return [q.title, q.sub, ...coverRead({ ground: clear, quake: q }).questions];
    })].join(" ");
    expect(words).not.toMatch(/earthquake-proof|is safe|guarantee|\$\d+ a (month|year)/i);
  });
});
