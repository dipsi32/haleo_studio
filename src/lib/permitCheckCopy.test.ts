import { describe, expect, it } from "vitest";
import { PERMIT_CHECK } from "./permitCheckCopy";
import { NEVER } from "./homeCopy";

const all = (v: unknown): string[] =>
  typeof v === "string" ? [v] : typeof v === "function" ? [v("PRICE"), v("Whoever filed it")] : Array.isArray(v) ? v.flatMap(all) : v && typeof v === "object" ? Object.values(v).flatMap(all) : [];
const page = all(PERMIT_CHECK);

describe("/permit-check copy", () => {
  it("never overclaims or sounds like an ad", () => {
    for (const word of NEVER) expect(page.filter((l) => new RegExp(`\\b${word}\\b`, "i").test(l)), word).toEqual([]);
  });

  it("never types the price: it comes from the catalog", () => {
    expect(page.filter((l) => /\$\d/.test(l))).toEqual([]);
    expect(PERMIT_CHECK.offer.button("$19")).toBe("Get the full check · $19");
  });

  it("never says a step passed: the city marks steps done", () => {
    expect(page.filter((l) => /\bpass(ed)?\b|approved/i.test(l))).toEqual([]);
  });

  it("keeps the free alerts in view next to the paid check", () => {
    expect(PERMIT_CHECK.offer.alerts).toMatch(/free/i);
  });
});
