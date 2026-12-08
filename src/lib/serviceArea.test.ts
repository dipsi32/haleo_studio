import { describe, expect, it } from "vitest";
import { areaForZip, placeOf } from "../../supabase/functions/_shared/serviceArea";

describe("areaForZip", () => {
  it("San José's own ZIPs are in", () => {
    for (const z of ["95118", "95124", "95002", "95148", "95112", "95101"]) expect(areaForZip(z)).toEqual({ inSanJose: true });
  });
  it("split ZIPs wait for the address", () => {
    for (const z of ["95008", "95014", "95032", "95051", "95070"]) expect(areaForZip(z)).toEqual({ inSanJose: null });
  });
  it("ZIPs that are never San José say whose they are", () => {
    expect(areaForZip("95060")).toEqual({ inSanJose: false, city: "Santa Cruz", county: false });
    expect(areaForZip("95054")).toEqual({ inSanJose: false, city: "Santa Clara", county: false });
    expect(areaForZip("95020")).toEqual({ inSanJose: false, city: "Gilroy", county: false });
  });
  it("outside 950/951 is outside, city unknown", () => {
    expect(areaForZip("94301")).toEqual({ inSanJose: false, city: null, county: false });
  });
  it("a 950/951 ZIP we don't know is never turned away", () => {
    expect(areaForZip("95049")).toEqual({ inSanJose: null });
  });
});

describe("placeOf", () => {
  const geo = (place: string | null, county = "Santa Clara") => ({
    "Incorporated Places": place ? [{ BASENAME: place, NAME: `${place} city` }] : [],
    Counties: [{ BASENAME: county, NAME: `${county} County` }],
  });
  it("reads the city from the Census answer", () => {
    expect(placeOf(geo("San Jose"))).toEqual({ inSanJose: true });
    expect(placeOf(geo("Campbell"))).toEqual({ inSanJose: false, city: "Campbell", county: false });
  });
  it("county land: not a city at all", () => {
    expect(placeOf(geo(null))).toEqual({ inSanJose: false, city: "Santa Clara County", county: true });
  });
  it("no answer is no evidence", () => {
    expect(placeOf(null)).toEqual({ inSanJose: null });
    expect(placeOf({})).toEqual({ inSanJose: null });
    expect(placeOf({ "Incorporated Places": [] })).toEqual({ inSanJose: null });
  });
});
