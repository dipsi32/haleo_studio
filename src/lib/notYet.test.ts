import { beforeEach, describe, expect, it } from "vitest";
import {
  askedAt,
  markAsked,
  markCheckoutStarted,
  NOT_YET,
  quiet,
  REASONS,
  reasonsFor,
  takeCheckoutLeft,
} from "./notYet";

describe("not-yet ask", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it("offers the account reason only after sign-in, the payment one only after Stripe", () => {
    expect(reasonsFor({ trigger: "dwell", signInStep: false })).not.toContain(
      "account",
    );
    expect(reasonsFor({ trigger: "dwell", signInStep: true })).toContain(
      "account",
    );
    expect(reasonsFor({ trigger: "checkout", signInStep: false })).toContain(
      "broke",
    );
    expect(reasonsFor({ trigger: "exit", signInStep: false }).at(-1)).toBe(
      "later",
    );
  });

  it("stays quiet for 30 days once asked", () => {
    const now = Date.UTC(2026, 11, 29);
    expect(quiet(askedAt(), now)).toBe(false);
    markAsked(now);
    expect(quiet(askedAt(), now + 29 * 864e5)).toBe(true);
    expect(quiet(askedAt(), now + 31 * 864e5)).toBe(false);
  });

  it("knows they backed out of checkout, once", () => {
    const now = Date.now();
    markCheckoutStarted("5343 Lenora Ave", "95124", now);
    expect(takeCheckoutLeft("5343 lenora ave", "95124", now + 60_000)).toBe(
      true,
    );
    expect(takeCheckoutLeft("5343 Lenora Ave", "95124", now + 60_000)).toBe(
      false,
    );
    markCheckoutStarted("5343 Lenora Ave", "95124", now);
    expect(takeCheckoutLeft("5343 Lenora Ave", "95124", now + 3 * 36e5)).toBe(
      false,
    );
  });

  it("reads like a person: no hype, no 'free'", () => {
    const all = [
      ...Object.values(NOT_YET).flatMap((v) =>
        typeof v === "string" ? [v] : Object.values(v),
      ),
      ...Object.values(REASONS),
    ].join(" ");
    expect(all).not.toMatch(
      /seamless|unlock|game-changer|peace of mind|\bfree\b|valued|feedback is important/i,
    );
  });
});
