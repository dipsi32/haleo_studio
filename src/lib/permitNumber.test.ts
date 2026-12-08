import { describe, expect, it } from "vitest";
import { permitNumber } from "./permitNumber";

describe("permitNumber", () => {
  it("reads it however it's typed", () => {
    expect(permitNumber("2026-128256-DW")).toBe("2026-128256-DW");
    expect(permitNumber(" 2026 128256 dw ")).toBe("2026-128256-DW");
    expect(permitNumber("2026–128256–rs")).toBe("2026-128256-RS");
  });
  it("refuses what isn't one", () => {
    expect(permitNumber("2026-128256")).toBeNull();
    expect(permitNumber("1553 Ilikai Ave")).toBeNull();
    expect(permitNumber("")).toBeNull();
  });
});
