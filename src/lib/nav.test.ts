import { describe, expect, it } from "vitest";
import { NAV, NAV_GROUPS, navForGateway, navHere } from "./nav";
import { GATEWAY } from "./homeGateway";

describe("nav", () => {
  it("every homepage tile has exactly one menu item, so the two never drift", () => {
    for (const g of GATEWAY) expect(navForGateway(g.id)?.gateway).toBe(g.id);
  });
  it("every item sits in exactly one group", () => {
    const ids = NAV_GROUPS.flatMap((g) => g.items.map((i) => i.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.sort()).toEqual(Object.keys(NAV).sort());
  });
  it("labels are unique", () => {
    const labels = Object.values(NAV).map((n) => n.label);
    expect(new Set(labels).size).toBe(labels.length);
  });
  it("lights the door they're behind, and only that one", () => {
    const lit = (path: string, search = "") => Object.values(NAV).filter((n) => navHere(n, path, search)).map((n) => n.id);
    expect(lit("/find", "?street=x&zip=95124&job=roof")).toEqual(["start"]);
    expect(lit("/", "?for=project")).toEqual(["start"]);
    expect(lit("/", "")).toEqual([]);
    expect(lit("/shortlist", "?one=1")).toEqual(["one"]);
    expect(lit("/shortlist", "")).toEqual(["names"]);
    expect(lit("/house", "?street=x&zip=95124&as=buyer")).toEqual(["buy"]);
    expect(lit("/house", "?street=x&zip=95124&as=seller")).toEqual(["sell"]);
    expect(lit("/house", "?street=x&zip=95124")).toEqual(["house"]);
    expect(lit("/house/history", "?street=x")).toEqual(["house"]);
    expect(lit("/proposal", "")).toEqual(["quote"]);
  });
  it("groups every card by what it gets done: hiring, the home, contractors", () => {
    expect(NAV_GROUPS.map((g) => g.label)).toEqual(["Hire a contractor", "Your home", "For contractors"]);
  });
});
