import { describe, expect, it } from "vitest";
import { SAMPLE_HOME, SAMPLE_ROWS } from "./sampleHistory";

describe("the sample home", () => {
  it("has a made-up address and no real links", () => {
    expect(SAMPLE_HOME.place).toBe("123 Sample St");
    expect(SAMPLE_ROWS.flatMap((r) => r.docs).every((d) => d.url === "")).toBe(true);
  });
  it("labels every named contractor as a sample", () => {
    expect(SAMPLE_ROWS.map((r) => r.contractor).filter(Boolean).every((c) => c!.endsWith("(sample)"))).toBe(true);
  });
  it("holds the 2016 reroof that never got its final, which the page points to", () => {
    expect(SAMPLE_ROWS.find((r) => r.year === 2016)).toMatchObject({ what: "Reroof", state: "expired" });
  });
});
