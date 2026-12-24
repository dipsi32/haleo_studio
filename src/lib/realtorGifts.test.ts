import { describe, expect, it, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { giftError, giftMessage, giftStatus, mailtoHref, smsHref } from "./realtorGifts";

describe("realtor gifts", () => {
  it("says where each gift stands", () => {
    expect(giftStatus({ opened_at: null, claimed_at: null }).label).toBe("Sent");
    expect(giftStatus({ opened_at: "2026-12-24", claimed_at: null }).label).toBe("Opened");
    expect(giftStatus({ opened_at: "2026-12-24", claimed_at: "2026-12-24" }).label).toBe("Claimed");
  });
  it("writes the text in the realtor's voice, first names only", () => {
    expect(giftMessage({ client: "Sam Lee", realtor: "Pat Realtor", street: "5343 Lenora Ave", url: "https://haleo.studio/gift/abc" })).toBe(
      "Hi Sam! I got you something for 5343 Lenora Ave: its whole permit history, in plain words. Open it here: https://haleo.studio/gift/abc\nPat",
    );
  });
  it("builds text and email links that open with the message", () => {
    expect(smsHref("Hi & bye")).toBe("sms:?&body=Hi%20%26%20bye");
    expect(mailtoHref("sam@x.com", "5343 Lenora Ave", "Hi there")).toBe("mailto:sam%40x.com?subject=A%20little%20something%20for%205343%20Lenora%20Ave&body=Hi%20there");
  });
  it("turns database refusals into next steps", () => {
    expect(giftError(new Error("no_credits"))).toMatch(/used your free gifts/);
    expect(giftError({ message: "already_claimed" })).toMatch(/already claimed/);
    expect(giftError("boom")).toMatch(/Try again/);
  });
});
