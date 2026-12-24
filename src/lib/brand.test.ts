import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

// Consistency is the brand: one mark ("haleo." via <Wordmark />), one pair of
// fonts (Fraunces for headlines, Figtree for the rest). This fails the build if
// an old mark or a stray font creeps back in.
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.(tsx|ts|css)$/.test(f) && !/\.test\.ts$/.test(f) ? [p] : [];
  });
const src = files("src").map((p) => [p, readFileSync(p, "utf8")] as const);

describe("the brand, everywhere", () => {
  it("draws the mark only through Wordmark", () => {
    const hand = src.filter(([p, s]) => !p.endsWith("Wordmark.tsx") && /haleo<span/.test(s)).map(([p]) => p);
    expect(hand).toEqual([]);
  });
  it("has no old 'h' circle logo", () => {
    const old = src.filter(([, s]) => /rounded-full[^>]*>\s*h\s*<\/span>|>h<\/div>/.test(s)).map(([p]) => p);
    expect(old).toEqual([]);
  });
  it("uses only Fraunces, Figtree and the mono for numbers", () => {
    const stray = src.filter(([, s]) => /Outfit|Inter\b|Poppins|Montserrat/.test(s)).map(([p]) => p);
    expect(stray).toEqual([]);
    expect(readFileSync("index.html", "utf8")).not.toMatch(/Outfit/);
  });
  it("never writes the company as Haleo Studio or HALEO", () => {
    const bad = src.filter(([, s]) => /Haleo Studio|\bHALEO\b/.test(s)).map(([p]) => p);
    expect(bad).toEqual([]);
  });
});
