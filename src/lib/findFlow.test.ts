import { describe, expect, it } from "vitest";
import { findUrl, historyCounts, intakeFor, MADLIB, nameList, sentence, sizeOptions, vibeOf } from "./findFlow";
import { JOBS } from "./projectCrews";

describe("the sentence", () => {
  it("reads as one sentence for every job and every vibe", () => {
    for (const j of JOBS) for (const v of MADLIB[j.key].vibes) expect(sentence(j.key, v.key)).toMatch(/^I'd love [^.]+\.$/);
  });
  it("says it plainly", () => {
    expect(sentence("kitchen", "open")).toBe("I'd love my kitchen to feel more open.");
    expect(sentence("garage", "office")).toBe("I'd love to turn my garage into a home office.");
    expect(sentence("roof")).toBe("I'd love a roof.");
  });
  it("ignores a vibe from another job", () => {
    expect(vibeOf("roof", "spa")).toBeNull();
  });
});

describe("findUrl", () => {
  it("carries the address, the job and the vibe", () => {
    expect(findUrl({ street: " 5343  Lenora Ave ", zip: "95124", job: "kitchen", vibe: "open" })).toBe("/find?street=5343+Lenora+Ave&zip=95124&job=kitchen&vibe=open");
  });
});

describe("sizeOptions", () => {
  it("asks about the room, with a way out", () => {
    const k = sizeOptions("kitchen");
    expect(k.question).toBe("How big is the kitchen?");
    expect(k.options.map((o) => o.value)).toEqual(["small", "medium", "large", "xl", "unsure"]);
  });
  it("asks about the house for a roof, and the new space for an ADU", () => {
    expect(sizeOptions("roof").question).toBe("How big is the house?");
    expect(sizeOptions("adu").options[0]).toMatchObject({ label: "Studio" });
  });
});

describe("intakeFor", () => {
  it("turns the taps into the brief", () => {
    const d = intakeFor({ street: "5343 Lenora Ave", zip: "95124", job: "kitchen", vibe: "open", size: "medium", start: "1-3", fixes: ["Too dark"], note: "  " });
    expect(d).toMatchObject({ room: "kitchen", rooms: ["kitchen"], goalNote: "I'd love my kitchen to feel more open.", roomSize: { bucket: "medium" }, timeline: "1-3", painPoints: ["Too dark"], media: [] });
    expect(d.address).toMatchObject({ street: "5343 Lenora Ave", zip: "95124", city: "San Jose" });
    expect(d.notes).toBeUndefined();
  });
  it("files an ADU as an addition and a roof as a job", () => {
    expect(intakeFor({ street: "1 A St", zip: "95124", job: "adu" }).room).toBe("addition");
    expect(intakeFor({ street: "1 A St", zip: "95124", job: "roof" })).toMatchObject({ room: "other", goals: ["roof"] });
  });
});

it("historyCounts says only what the record holds", () => {
  expect(historyCounts({ permits: 17, inspections: 4, docs: 36, since: 1960 })).toBe("17 permits · 4 inspections · 36 city documents, back to 1960");
  expect(historyCounts({ permits: 1, inspections: 0, docs: 0, since: null })).toBe("1 permit");
  expect(historyCounts({ permits: 0, inspections: 0, docs: 0, since: 1990 })).toBe("");
});

it("nameList joins names the way a person would", () => {
  expect(nameList(["A", "B", "C"])).toBe("A, B and C");
  expect(nameList(["A"])).toBe("A");
});
