import { describe, expect, it } from "vitest";
import { homeRecord } from "@/lib/homeRecord";

const p = (over: Record<string, unknown>) => ({
  permit_number: "1", description: "Kitchen remodel · Single-Family", issued_date: "2021-04-01", status: "Finaled", final_date: "2021-09-01",
  is_open: false, is_expired_without_final: false, ...over,
});

describe("the home's record", () => {
  it("lists permits newest first with what the city signed off", () => {
    const r = homeRecord(
      [p({ permit_number: "A", issued_date: "2018-02-01", description: "Reroof" }), p({ permit_number: "B" })],
      [{ folder_number: "B", found: true, lifecycle: "closed", approvals: [{ label: "Building", status: "complete" }, { label: "Electrical", status: "complete" }, { label: "Plumbing", status: "pending" }] }],
    );
    expect(r.rows.map((x) => x.permit)).toEqual(["B", "A"]);
    expect(r.rows[0]).toMatchObject({ what: "Kitchen remodel", state: "finaled", signoffs: ["Building", "Electrical"], year: 2021 });
    expect(r.headline).toBe("2 permits on file since 2018, none left unfinished.");
  });

  it("calls out unfinished work plainly, and doesn't alarm about work in progress", () => {
    const now = new Date("2026-11-19");
    const r = homeRecord([
      p({ permit_number: "X", final_date: null, status: "Expired", is_expired_without_final: true }),
      p({ permit_number: "Y", final_date: null, status: "Active", is_open: true }),
      p({ permit_number: "Z", final_date: null, status: "Active", is_open: true, issued_date: "2026-10-01" }),
    ], [], now);
    expect(r.rows.map((x) => x.stateLabel)).toEqual(["Work in progress", "Expired, never signed off", "Open for over two years"]);
    expect(r.headline).toBe("3 permits on file since 2021. 1 expired without a sign-off, 1 open for over two years.");
    expect(homeRecord([p({ final_date: null, status: "Active", is_open: true, issued_date: "2026-10-01" })], [], now).headline).toBe("1 permit on file since 2026, all in progress with the city.");
  });

  it("says city jargon in plain words", () => {
    expect(homeRecord([p({ description: "Single-Family — Sub-Trades Only" })]).rows[0].what).toBe("Plumbing, electrical or mechanical work");
  });

  it("says so when there's nothing on file", () => {
    expect(homeRecord([]).headline).toBe("No permits on file for this address.");
  });
});

describe("approvals and records the city doesn't inspect", () => {
  const city = (over: Record<string, unknown>) => p({ contractors: [], issued_date: "2013-12-27", final_date: null, ...over });
  it("never reads an approval with no final as unfinished (a 2013 tree removal)", () => {
    const r = homeRecord([city({ status: "Approved", inspected: false })] as never).rows[0];
    expect(r.state).toBe("unknown");
    expect(r.stateLabel).toBe("City status: Approved");
  });
  it("still reads inspected work with no final as open", () => {
    const r = homeRecord([city({ status: "Issued", inspected: true, issued_date: "2015-01-01" })] as never).rows[0];
    expect(r.state).toBe("open");
  });
});
