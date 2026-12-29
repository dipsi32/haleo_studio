import { describe, expect, it } from "vitest";
import { mergeContacts } from "./contractorContacts";

describe("mergeContacts", () => {
  it("uses their own phone, else the license phone, else none", () => {
    const out = mergeContacts(
      [
        { id: "a", phone: "408 555 0100", email: null },
        { id: "b", phone: null, email: "b@x.com", license_number: "1234567" },
        { id: "c", phone: null, email: null },
        { id: "d", phone: null, email: null },
      ],
      { c: "7654321" },
      { "1234567": "(408) 555-0101", "7654321": null },
    );
    expect(out.a).toMatchObject({ phone: "408 555 0100", phoneFrom: "haleo" });
    expect(out.b).toMatchObject({ phone: "(408) 555-0101", phoneFrom: "license", email: "b@x.com" });
    expect(out.c).toMatchObject({ phone: null, phoneFrom: null });
    expect(out.d.phone).toBeNull();
  });
});
