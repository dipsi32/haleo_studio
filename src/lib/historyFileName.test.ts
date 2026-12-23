import { describe, expect, it } from "vitest";
import { historyFileName } from "./historyFileName";

describe("historyFileName", () => {
  it("names the file after the address", () => {
    expect(historyFileName("123 willow st", "95125")).toBe("Haleo - Your home history - 123 Willow St, San José CA 95125");
  });
  it("tidies spacing and drops characters a file name can't hold", () => {
    expect(historyFileName("  88  ELM AVE / UNIT 2 ", "95112")).toBe("Haleo - Your home history - 88 Elm Ave Unit 2, San José CA 95112");
  });
  it("leaves out a ZIP that isn't one", () => {
    expect(historyFileName("5 Oak Ct", "")).toBe("Haleo - Your home history - 5 Oak Ct, San José CA");
  });
  it("falls back when there's no street", () => {
    expect(historyFileName("", "95125")).toBe("Haleo - Your home history");
  });
});
