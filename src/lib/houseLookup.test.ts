import { describe, expect, it } from "vitest";
import { cleanStreet, houseAddress, houseUrl, isSanJoseZip, looksLikeStreet } from "@/lib/houseLookup";

describe("house lookup", () => {
  it("takes a San Jose street and ZIP", () => {
    expect(looksLikeStreet("1553 Ilikai Ave")).toBe(true);
    expect(looksLikeStreet("Ilikai Ave")).toBe(false);
    expect(isSanJoseZip("95125")).toBe(true);
    expect(isSanJoseZip("94301")).toBe(false);
    expect(houseAddress("  1553  Ilikai Ave ", "95125")).toEqual({ street: "1553 Ilikai Ave", city: "San Jose", state: "CA", zip: "95125" });
  });

  it("builds a link that reopens the same lookup", () => {
    expect(houseUrl("1553 Ilikai Ave", "95125")).toBe("/house?street=1553+Ilikai+Ave&zip=95125");
  });
});

describe("cleanStreet", () => {
  it("takes the city, state and ZIP off a pasted address", () => {
    expect(cleanStreet("5343 Lenora ave san jose")).toBe("5343 Lenora ave");
    expect(cleanStreet("5343 Lenora Ave San José CA 95124")).toBe("5343 Lenora Ave");
    expect(cleanStreet("5343 Lenora Ave, San Jose, CA 95124")).toBe("5343 Lenora Ave");
    expect(cleanStreet("  5343   Lenora Ave  SJ ")).toBe("5343 Lenora Ave");
    expect(cleanStreet("88 Elm St 95112-1234")).toBe("88 Elm St");
  });
  it("leaves a street that's just a street alone", () => {
    expect(cleanStreet("5343 Lenora Ave")).toBe("5343 Lenora Ave");
    expect(cleanStreet("123 San Jose Ave")).toBe("123 San Jose Ave");
    expect(cleanStreet("1691 Merrill Loop")).toBe("1691 Merrill Loop");
  });
  it("never strips a street down to only its number", () => {
    expect(cleanStreet("12 San Jose")).toBe("12 San Jose");
  });
  it("is what the lookup and the link use", () => {
    expect(houseAddress("5343 Lenora ave san jose", "95124").street).toBe("5343 Lenora ave");
    expect(houseUrl("5343 Lenora ave san jose", "95124")).toBe("/house?street=5343+Lenora+ave&zip=95124");
  });
});

describe("cleanStreet, units", () => {
  it("drops an apartment or unit", () => {
    expect(cleanStreet("1136 Ribisi Cl Apt 2")).toBe("1136 Ribisi Cl");
    expect(cleanStreet("88 Elm St #12, San Jose")).toBe("88 Elm St");
    expect(cleanStreet("88 Elm St Unit B 95112")).toBe("88 Elm St");
  });
});

describe("cleanStreet, bare unit numbers", () => {
  it("drops a unit number after the street type, never the house number", () => {
    expect(cleanStreet("165 Lewis Rd 11")).toBe("165 Lewis Rd");
    expect(cleanStreet("1649 Virginia Pl 2, San Jose 95116")).toBe("1649 Virginia Pl");
    expect(cleanStreet("100 Highway 9")).toBe("100 Highway 9");
  });
});

describe("cleanStreet, letter units", () => {
  it("drops a single-letter unit after the street type", () => {
    expect(cleanStreet("1515 Alta Glen Dr B")).toBe("1515 Alta Glen Dr");
  });
});
