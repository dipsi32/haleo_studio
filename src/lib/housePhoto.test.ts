import { describe, expect, it } from "vitest";
import { fitSize, photoKey } from "./housePhoto";

describe("photoKey", () => {
  it("is the same however the address is typed", () => {
    expect(photoKey("5343 Lenora Avenue", "95124")).toBe(photoKey("  5343 lenora ave. ", "95124"));
    expect(photoKey("12 Main Street", "95125")).toBe(photoKey("12 MAIN ST", "95125"));
  });
  it("keeps different homes apart", () => {
    expect(photoKey("5343 Lenora Ave", "95124")).not.toBe(photoKey("5345 Lenora Ave", "95124"));
    expect(photoKey("5343 Lenora Ave", "95124")).not.toBe(photoKey("5343 Lenora Ave", "95125"));
  });
});

describe("fitSize", () => {
  it("shrinks the longest side to the limit", () => {
    expect(fitSize(4032, 3024)).toEqual({ w: 1200, h: 900 });
    expect(fitSize(3024, 4032)).toEqual({ w: 900, h: 1200 });
  });
  it("never enlarges a small photo", () => {
    expect(fitSize(800, 600)).toEqual({ w: 800, h: 600 });
  });
  it("handles an empty image", () => {
    expect(fitSize(0, 0)).toEqual({ w: 0, h: 0 });
  });
});
