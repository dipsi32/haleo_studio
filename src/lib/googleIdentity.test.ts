import { describe, expect, it } from "vitest";
import { buttonWidth, makeNonce, sha256Hex } from "./googleIdentity";

describe("googleIdentity", () => {
  it("hashes the nonce the way Google and Supabase expect (SHA-256, hex)", async () => {
    expect(await sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    const n = await makeNonce();
    expect(n.raw).toMatch(/^[a-zA-Z0-9]{20,}$/);
    expect(n.hashed).toBe(await sha256Hex(n.raw));
  });

  it("fits Google's button to its container, within Google's 200 to 400px", () => {
    expect(buttonWidth(330.6)).toBe(330);
    expect(buttonWidth(120)).toBe(200);
    expect(buttonWidth(900)).toBe(400);
  });
});
