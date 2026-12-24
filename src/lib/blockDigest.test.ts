import { describe, expect, it } from "vitest";
import { confirmEmail, digestEmail, isEmpty, itemKey, keysOf, newsKey, whatsNew } from "../../supabase/functions/_shared/blockDigest";
import type { BlockItem, NewsItem } from "./blockFeed";

const item = (permit: string, address: string, streetKey: string, label: string, stage: "issued" | "inspecting" = "issued"): BlockItem => ({
  permit,
  address,
  streetKey,
  zip: "95124",
  kind: "water-heater",
  label,
  contractor: null,
  issued: "2026-12-20",
  stage,
  folderRsn: permit,
});
const NEWS: NewsItem[] = [
  { kind: "development", title: "Something new is planned at 14200 Union Ave", detail: "", address: "14200 Union Ave", date: "2026-09-30" },
  { kind: "big", title: "Good Samaritan parking garage", detail: "", address: "2333 Samaritan Dr", date: "2026-07-10", value: 36603000 },
];
const ITEMS = [item("A", "5342 Zinnia Ln", "ZINNIA LN", "New water heater"), item("B", "1 Elm St", "ELM ST", "New roof"), item("C", "2 Elm St", "ELM ST", "Solar")];

describe("the morning note", () => {
  it("tells them only what they haven't heard", () => {
    const seen = [newsKey(NEWS[1]), itemKey(ITEMS[1])];
    const d = whatsNew(seen, ITEMS, NEWS, "Zinnia Ln");
    expect(d.news.map((n) => n.kind)).toEqual(["development"]);
    expect(d.street.map((i) => i.permit)).toEqual(["A"]);
    expect(d.zip.map((i) => i.permit)).toEqual(["C"]);
  });
  it("sends nothing when nothing's new", () => {
    expect(isEmpty(whatsNew(keysOf(ITEMS, NEWS), ITEMS, NEWS, "Zinnia Ln"))).toBe(true);
  });
  it("counts a permit moving to inspection as news", () => {
    const moved = [item("A", "5342 Zinnia Ln", "ZINNIA LN", "New water heater", "inspecting")];
    expect(whatsNew(keysOf(ITEMS, []), moved, [], "Zinnia Ln").street).toHaveLength(1);
  });
  it("leads the subject with the biggest news", () => {
    const e = digestEmail({ street: "Zinnia Ln", zip: "95124", digest: whatsNew([], ITEMS, NEWS, "Zinnia Ln"), page: "https://haleo.studio/block", stop: "https://haleo.studio/block?stop=x" });
    expect(e.subject).toBe("Something new is planned at 14200 Union Ave");
    expect(e.text).toContain("On Zinnia Ln\n- 5342 Zinnia Ln: new water heater");
    expect(e.text).toContain("Good Samaritan parking garage at 2333 Samaritan Dr: $37M in permits");
    expect(e.html).toContain('haleo<span style="color:#b45309">.</span>');
    expect(e.html).toContain("Stop these emails");
    expect(e.html).not.toMatch(/owner|applicant/i);
  });
  it("asks a guest to confirm, and tells a member they're set", () => {
    const base = { street: "Zinnia Ln", zip: "95124", news: NEWS, page: "p", stop: "s" };
    expect(confirmEmail({ ...base, confirm: "c" }).subject).toBe("Confirm: the news around Zinnia Ln");
    expect(confirmEmail({ ...base, confirm: null }).text).toContain("You're set");
  });
  it("escapes what came from the city", () => {
    const evil: NewsItem[] = [{ kind: "sign", title: "A new sign is going up at <b>1 Main</b>", detail: "", address: "1 Main", date: null }];
    expect(confirmEmail({ street: null, zip: "95124", news: evil, confirm: "c", page: "p", stop: "s" }).html).toContain("&lt;b&gt;1 Main&lt;/b&gt;");
  });
});
