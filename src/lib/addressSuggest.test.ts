import { describe, expect, it } from "vitest";
import { matchSuggestions, portalSuggestions, typedNumber } from "../../supabase/functions/_shared/addressSuggest";

// Made-up streets, shaped like the city portal's records.
const rec = (street: string, streetType: string, zipcode: string | null, streetPrefix: string | null = null, status = "ACTIVE") => ({
  address: { houseNumber: "123", street, streetType, streetPrefix, zipcode },
  status,
});

const list = portalSuggestions([
  rec("SAMPLE", "ST", "95124-1234"),
  rec("SAMPLE", "ST", "95124"), // a unit of the same address
  rec("SAMPLER", "AV", "95125"),
  rec("ST EXAMPLE", "DR", "95118"),
  rec("MAPLE LEAF", "WY", null),
  rec("OAK", "CT", "95120", "N"),
  rec("RETIRED", "LN", "95120", null, "INACTIVE"),
]);

describe("portalSuggestions", () => {
  it("writes each address the way people do, once, with its five-digit ZIP", () => {
    expect(list).toEqual([
      { street: "123 Sample St", zip: "95124" },
      { street: "123 Sampler Ave", zip: "95125" },
      { street: "123 St Example Dr", zip: "95118" },
      { street: "123 Maple Leaf Way", zip: "" },
      { street: "123 N Oak Ct", zip: "95120" },
    ]);
  });
});

describe("typedNumber", () => {
  it("waits until the number is clearly done", () => {
    expect(typedNumber("12")).toBeNull();
    expect(typedNumber("123 ")).toBe("123");
    expect(typedNumber("  123 Sa")).toBe("123");
    expect(typedNumber("Sample St")).toBeNull();
  });
});

describe("matchSuggestions", () => {
  it("narrows by the street as they type, best match first", () => {
    expect(matchSuggestions(list, "123 sam").map((s) => s.street)).toEqual(["123 Sample St", "123 Sampler Ave"]);
    expect(matchSuggestions(list, "123 sample st").map((s) => s.street)).toEqual(["123 Sample St"]);
    expect(matchSuggestions(list, "123 exa").map((s) => s.street)).toEqual(["123 St Example Dr"]);
    expect(matchSuggestions(list, "123 oak").map((s) => s.street)).toEqual(["123 N Oak Ct"]);
  });

  it("shows nothing before a letter, or for another house number", () => {
    expect(matchSuggestions(list, "123 ")).toEqual([]);
    expect(matchSuggestions(list, "124 sam")).toEqual([]);
  });
});
