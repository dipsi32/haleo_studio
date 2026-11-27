import { describe, expect, it, vi } from "vitest";

vi.mock("heic2any", () => ({ default: vi.fn() }));
import type { IntakeData, MediaAsset } from "@/lib/intake";
import type { TradeGroup } from "@/lib/brief";
import {
  briefDetails,
  briefHeadline,
  briefIntro,
  budgetLabel,
  heroFacts,
  joinAnd,
  mediaLine,
  permitLine,
  recordStreet,
  timelineLabel,
  workLine,
} from "@/lib/briefResult";

const base: IntakeData = { painPoints: [], media: [] };
const m = (kind: MediaAsset["kind"], id: string): MediaAsset => ({ id, kind, name: id, url: "" });

describe("briefHeadline", () => {
  it("only says ready when a contractor can quote from it", () => {
    expect(briefHeadline("biddable", "Kitchen remodel")).toEqual({ lead: "Your kitchen remodel,", turn: "ready to send." });
    expect(briefHeadline("shareable", "Kitchen remodel").turn).toBe("good to send.");
    expect(briefHeadline("draft", "Kitchen remodel").turn).toBe("a good start.");
  });
  it("falls back to 'project' when there's no title", () => {
    expect(briefHeadline("draft", " ").lead).toBe("Your project,");
  });
});

describe("briefIntro", () => {
  it("names the contractor when there is one", () => {
    expect(briefIntro("Matt")).toBe("This is what Matt sees before deciding to come out.");
    expect(briefIntro()).toBe("This is what contractors see before deciding to come out.");
  });
});

describe("labels", () => {
  it("budget: range, skipped, never asked", () => {
    expect(budgetLabel({ ...base, budgetMin: 60, budgetMax: 90 })).toBe("$60K – $90K");
    expect(budgetLabel({ ...base, budgetMin: 200, budgetMax: 500 })).toBe("$200K – $500K+");
    expect(budgetLabel({ ...base, budgetSkipped: true, budgetMin: 60 })).toBe("Not shared");
    expect(budgetLabel(base)).toBe("—");
  });
  it("timeline", () => {
    expect(timelineLabel({ ...base, timeline: "1-3" })).toBe("1–3 months");
    expect(timelineLabel(base)).toBe("—");
  });
  it("permit is said as a likelihood", () => {
    expect(permitLine({ likely: true })).toBe("A permit is likely");
    expect(permitLine({ likely: false })).toBe("Probably no permit");
  });
});

describe("heroFacts", () => {
  it("puts budget and start first and keeps at most four", () => {
    const facts = [
      { label: "Size", value: "Medium" },
      { label: "Scope", value: "Full remodel" },
      { label: "Finish", value: "Mid-range" },
      { label: "Budget", value: "$60K – $90K" },
      { label: "Start", value: "1–3 months" },
    ];
    expect(heroFacts(facts).map((f) => f.label)).toEqual(["Budget", "Start", "Scope", "Size"]);
  });
  it("keeps unknown labels, last", () => {
    expect(heroFacts([{ label: "Other", value: "x" }, { label: "Budget", value: "y" }]).map((f) => f.label)).toEqual(["Budget", "Other"]);
  });
});

describe("mediaLine and joinAnd", () => {
  it("counts each kind in plain words", () => {
    expect(mediaLine([m("photo", "a"), m("photo", "b"), m("floorplan", "c"), m("inspiration", "d")])).toBe(
      "2 photos, 1 floor plan and 1 look you like",
    );
    expect(mediaLine([m("video", "v")])).toBe("1 walkthrough video");
    expect(mediaLine([])).toBe("");
  });
  it("joins", () => {
    expect(joinAnd(["a"])).toBe("a");
    expect(joinAnd(["a", "b", "c"])).toBe("a, b and c");
  });
});

describe("workLine", () => {
  const g = (trade: TradeGroup["trade"], label: string): TradeGroup => ({ trade, meta: { label, blurb: "" }, lines: [] });
  it("skips context and lowercases after the first", () => {
    expect(workLine([g("electrical", "Electrical"), g("cabinetry", "Cabinetry"), g("context", "Project context")])).toBe(
      "Electrical and cabinetry",
    );
  });
  it("says how many more", () => {
    expect(workLine([g("structural", "Structural"), g("electrical", "Electrical"), g("plumbing", "Plumbing"), g("finishes", "Finishes")])).toBe(
      "Structural, electrical and plumbing and 1 more",
    );
  });
  it("is empty with only context", () => {
    expect(workLine([g("context", "Project context")])).toBe("");
  });
});

describe("briefDetails", () => {
  it("marks what they didn't share as open, never guessed", () => {
    const rows = briefDetails({ ...base, room: "kitchen", scope: "remodel" });
    expect(rows.find((r) => r.label === "Budget")).toEqual({ label: "Budget", value: "—", open: true });
    expect(rows.find((r) => r.label === "Where")).toEqual({ label: "Where", value: "Not shared", open: true });
    expect(rows.find((r) => r.label === "Project type")?.value).toBe("Full remodel");
  });
  it("gives additions their own facts", () => {
    const rows = briefDetails({ ...base, room: "addition", additionKind: "adu", additionSize: 1200, permitStatus: "in-progress" });
    expect(rows.slice(0, 3)).toEqual([
      { label: "Type", value: "ADU" },
      { label: "Size", value: "1,200 sq ft" },
      { label: "Permit", value: "Permit in progress" },
    ]);
  });
  it("includes measurements when given", () => {
    const rows = briefDetails({ ...base, room: "kitchen", dimensions: { length: 12, width: 10, unit: "ft" } });
    expect(rows.find((r) => r.label === "Measurements")?.value).toBe("12 × 10 ft");
  });
});

describe("recordStreet", () => {
  it("needs a street and a city, and respects a skip", () => {
    expect(recordStreet({ ...base, address: { street: " 1 Main St ", city: "San Jose" } })).toBe("1 Main St");
    expect(recordStreet({ ...base, address: { street: "1 Main St", city: "San Jose", skipped: true } })).toBeNull();
    expect(recordStreet({ ...base, address: { city: "San Jose" } })).toBeNull();
  });
});
