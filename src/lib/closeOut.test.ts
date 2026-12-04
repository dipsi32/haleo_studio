import { describe, expect, it } from "vitest";
import { closeOut, closeOutNote, partForKind } from "./closeOut";
import { homeRecord, type RecordPermitIn } from "./homeRecord";

const now = new Date("2026-12-03T12:00:00Z");
const permit = (p: Partial<RecordPermitIn>): RecordPermitIn => ({
  permit_number: "2019-100001-RS",
  description: "KITCHEN REMODEL",
  contractor: "BAY BUILDERS & REMODELING",
  issued_date: "2019-05-01",
  status: "Expired",
  is_open: false,
  is_expired_without_final: true,
  ...p,
});
const rowsOf = (...ps: Partial<RecordPermitIn>[]) => homeRecord(ps.map(permit), [], now).rows;
const base = { street: "5343 Lenora Ave", zip: "95124", now: new Date("2021-06-01T12:00:00Z") };

describe("closeOut", () => {
  it("says nothing when every permit is closed or underway", () => {
    const rows = rowsOf({ is_expired_without_final: false, status: "Finaled", final_date: "2019-09-01" });
    expect(closeOut({ ...base, rows, reader: "owner" })).toBeNull();
  });

  it("gives an owner a ready text to the contractor who pulled it, and a way to find someone else", () => {
    const c = closeOut({ ...base, rows: rowsOf({}), reader: "owner" })!;
    expect(c.headline[0]).toMatch(/^Your kitchen remodel from 2019$/i);
    expect(c.ask?.to).toBe("contractor");
    expect(c.ask?.label).toBe("Text Bay Builders & Remodeling");
    expect(c.ask?.text).toContain("5343 Lenora Ave");
    expect(c.ask?.text).toContain("permit 2019-100001-RS");
    expect(c.find.label).toMatch(/someone else/);
    expect(c.find.href).toBe("/find?street=5343+Lenora+Ave&zip=95124&job=kitchen&from=closeout");
    expect(c.known).toBe(true);
  });

  it("with no contractor on file, finding someone is the move", () => {
    const c = closeOut({ ...base, rows: rowsOf({ contractor: null }), reader: "owner" })!;
    expect(c.ask).toBeNull();
    expect(c.find.label).toBe("Find someone to close it out");
  });

  it("gives a buyer a note for the seller, never a text to the contractor", () => {
    const c = closeOut({ ...base, rows: rowsOf({}), reader: "deal", as: "buyer" })!;
    expect(c.ask?.to).toBe("seller");
    expect(c.ask?.text).toMatch(/before we close/);
    expect(c.headline[0]).toMatch(/^The kitchen remodel/i);
    expect(c.meaning).toMatch(/seller/);
  });

  it("tells a seller why it's worth closing before listing, as a reason, not a rule", () => {
    const c = closeOut({ ...base, rows: rowsOf({}), reader: "deal", as: "seller" })!;
    expect(c.ask?.to).toBe("contractor");
    expect(c.meaning).toMatch(/negotiation/);
    expect(c.meaning).not.toMatch(/must|required|illegal|code/i);
  });

  it("leads with the newest and counts the rest", () => {
    const c = closeOut({
      ...base,
      rows: rowsOf(
        { permit_number: "2011-1-RS", description: "REROOF", issued_date: "2011-02-01" },
        { permit_number: "2014-1-RS", description: "BATH REMODEL", issued_date: "2014-02-01" },
        {},
      ),
      reader: "owner",
    })!;
    expect(c.count).toBe(3);
    expect(c.title).toMatch(/^Kitchen/);
    expect(c.more).toBe("And 2 more, the oldest from 2011. The full history lists each one.");
  });
});

describe("closeOut, for old work", () => {
  it("leads with finding someone once the work is more than five years old, and keeps the text as a fallback", () => {
    const c = closeOut({ ...base, now, rows: rowsOf({ permit_number: "2004-1-RS", issued_date: "2004-03-01" }), reader: "owner" })!;
    expect(c.lead).toBe("find");
    expect(c.find.label).toBe("Find someone to close it out");
    expect(c.ask?.to).toBe("contractor");
    expect(c.meaning).not.toMatch(/fresh/);
  });

  it("says 'while the work is fresh' only when it is", () => {
    const c = closeOut({ ...base, now: new Date("2020-06-01T12:00:00Z"), rows: rowsOf({}), reader: "owner" })!;
    expect(c.lead).toBe("ask");
    expect(c.meaning).toMatch(/while the work is fresh/);
  });

  it("a buyer's note to the seller leads, however old the permit", () => {
    const c = closeOut({ ...base, now, rows: rowsOf({ issued_date: "2004-03-01" }), reader: "deal", as: "buyer" })!;
    expect(c.lead).toBe("ask");
  });
});

describe("partForKind", () => {
  it("maps the city's kinds of work to a /find job, and anything else to other", () => {
    expect(partForKind("Water heater")).toBe("plumbing");
    expect(partForKind("EV charger or panel")).toBe("electrical");
    expect(partForKind("Heating and cooling")).toBe("hvac");
    expect(partForKind("Pool or spa")).toBe("other");
  });
});

describe("closeOutNote", () => {
  it("keeps the reason in view on /find", () => {
    expect(closeOutNote(rowsOf({}))).toMatch(/^Closing out the kitchen remodel from 2019\./i);
    expect(closeOutNote([])).toBeNull();
  });
});
