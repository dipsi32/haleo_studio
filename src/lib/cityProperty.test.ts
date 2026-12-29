import { describe, expect, it } from "vitest";
import {
  homeRecords,
  parseStreet,
} from "../../supabase/functions/_shared/cityProperty";

const rec = (
  rsn: string,
  o: {
    unit?: string | null;
    apn?: string | null;
    type?: string;
    zip?: string;
    description?: string;
  } = {},
) => ({
  rsn,
  apn: o.apn === undefined ? "44231009" : o.apn,
  description: o.description ?? (o.unit ? "Addtl Address" : "Lot"),
  address: {
    houseNumber: "1849",
    street: "POTRERO",
    streetType: o.type ?? "DR",
    unit: o.unit ?? null,
    zipcode: o.zip ?? "95124",
  },
});

// The rsns of the records that are this home, or why there are none.
const ids = (...a: Parameters<typeof homeRecords>) => {
  const m = homeRecords(...a);
  return "records" in m ? m.records.map((p) => p.rsn) : m.miss;
};

describe("homeRecords", () => {
  // The city's own records for 1849 Potrero Dr, in the order it lists them: the JADU's address first.
  const potrero = [
    rec("493209", { unit: "3", apn: null }),
    rec("484876", { unit: "2" }),
    rec("90315", { zip: "95124-1754" }),
  ];

  it("reads the lot and its ADU addresses together, the lot first", () => {
    expect(ids(potrero, "95124", "DR")).toEqual(["90315", "493209", "484876"]);
  });
  it("does the same when they didn't type the street type", () => {
    expect(ids(potrero, "95124", null)).toEqual(["90315", "493209", "484876"]);
  });
  it("never merges a unit on another parcel: a condo is a different home", () => {
    const condo = [
      rec("1"),
      rec("2", { unit: "A", apn: "99999999", description: "Lot" }),
      rec("3", { unit: "B", apn: "99999998" }),
    ];
    expect(ids(condo, "95124", "DR")).toEqual(["1"]);
  });
  it("won't guess between two lots with the same number and street name", () => {
    expect(
      ids(
        [rec("1", { type: "DR" }), rec("2", { type: "CT", apn: "2" })],
        "95124",
        null,
      ),
    ).toBe("ambiguous");
  });
  it("picks the right street when they typed its type", () => {
    expect(
      ids(
        [rec("1", { type: "DR" }), rec("2", { type: "CT", apn: "2" })],
        "95124",
        "CT",
      ),
    ).toEqual(["2"]);
  });
  it("never shows another street type's record", () => {
    expect(ids([rec("1", { type: "CT" })], "95124", "DR")).toBe("none");
  });
  it("never shows a house in another ZIP", () => {
    expect(
      ids(
        [rec("1", { zip: "95125" }), rec("2", { zip: "95126", apn: "2" })],
        "95124",
        "DR",
      ),
    ).toBe("none");
  });
  it("reads a parcel the city filed twice as one home (1150 Meredith Av)", () => {
    expect(ids([rec("79579"), rec("79522")], "95124", "DR")).toEqual([
      "79579",
      "79522",
    ]);
  });
  it("won't guess between units when there's no lot record", () => {
    expect(
      ids([rec("1", { unit: "A" }), rec("2", { unit: "B" })], "95124", "DR"),
    ).toBe("ambiguous");
  });
});

describe("parseStreet", () => {
  it("reads the number, the street's name and its type", () => {
    expect(parseStreet("1849 Potrero Dr San Jose CA 95124")).toEqual({
      num: "1849",
      street: "POTRERO",
      type: "DR",
    });
    expect(parseStreet("165 N 1st St Apt 2")).toEqual({
      num: "165",
      street: "1ST",
      type: "ST",
    });
  });
});
