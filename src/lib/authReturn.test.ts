import { describe, expect, it } from "vitest";
import { isMember, oauthError, oauthReturn, safeNext } from "./authReturn";

describe("isMember", () => {
  it("treats the guest session from sending a brief as signed out", () => {
    expect(isMember({ is_anonymous: true })).toBe(false);
    expect(isMember({ is_anonymous: false })).toBe(true);
    expect(isMember(null)).toBe(false);
  });
});

describe("safeNext", () => {
  it("keeps paths on this site and drops anything else", () => {
    expect(safeNext("/house?street=1", "/account")).toBe("/house?street=1");
    expect(safeNext("//evil.com", "/account")).toBe("/account");
    expect(safeNext("https://evil.com", "/account")).toBe("/account");
    expect(safeNext(null, "/account")).toBe("/account");
  });
});

describe("oauthReturn", () => {
  it("comes back through the sign-in page with where they were going", () => {
    expect(oauthReturn("https://haleo.studio", "/login", "/house?street=1 A&zip=95124")).toBe(
      "https://haleo.studio/login?next=%2Fhouse%3Fstreet%3D1+A%26zip%3D95124",
    );
  });
});

describe("oauthError", () => {
  it("is quiet when nothing went wrong", () => {
    expect(oauthError("?next=%2Faccount", "#access_token=x")).toBeNull();
    expect(oauthError("?error=not_contractor", "")).toBeNull();
  });

  it("says a cancel plainly", () => {
    expect(oauthError("", "#error=access_denied&error_description=The+user+denied")).toMatch(/cancelled/);
  });

  it("passes on what Google or Supabase said otherwise", () => {
    const m = oauthError("?error=server_error&error_description=Unable+to+exchange+external+code", "");
    expect(m).toContain("Unable to exchange external code");
    expect(m).toContain("hello@haleo.studio");
  });
});
