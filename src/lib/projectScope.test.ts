import { describe, expect, it } from "vitest";
import {
  canAddRoom,
  projectAskUrl,
  headJobs,
  partSize,
  PARTS,
  permitNote,
  recordWork,
  roomsLeft,
  scopeBrief,
  toggleVibe,
  scopeFromParams,
  scopeJob,
  scopeLabel,
  scopeSentence,
  scopeSpace,
  scopeTitle,
  scopeUrl,
  sizesLine,
  TRADE_KEYS,
  MATCHED_TRADES,
  type PartKey,
} from "./projectScope";

describe("the sentence, across the whole range", () => {
  it("reads as one sentence for every part and every goal", () => {
    for (const k of Object.keys(PARTS) as PartKey[]) {
      expect(scopeSentence([{ key: k }])).toMatch(/^I('d love| just need) [^.]+\.$/);
      for (const v of PARTS[k].vibes) expect(scopeSentence([{ key: k, vibe: v.key }])).toMatch(/^I('d love| just need) [^.]+\.$/);
    }
  });
  it("says one room the way it always has", () => {
    expect(scopeSentence([{ key: "kitchen", vibe: "open" }])).toBe("I'd love my kitchen to feel more open.");
  });
  it("gives each room its own goal, without repeating itself", () => {
    expect(scopeSentence([{ key: "kitchen", vibe: "open" }, { key: "bathroom", vibe: "spa" }])).toBe("I'd love my kitchen to feel more open, and my bathroom like a spa.");
    expect(scopeSentence([{ key: "kitchen", vibe: "open" }, { key: "bathroom", vibe: "spa" }, { key: "bedroom", words: "calm at night." }])).toBe(
      "I'd love my kitchen to feel more open, my bathroom like a spa, and my bedroom calm at night.",
    );
  });
  it("says the same goal again as 'too'", () => {
    expect(scopeSentence([{ key: "kitchen", vibe: "bright" }, { key: "bathroom", vibe: "bright" }])).toBe("I'd love my kitchen to feel brighter, and my bathroom too.");
  });
  it("reads without goals", () => {
    expect(scopeSentence([{ key: "kitchen" }, { key: "bathroom" }])).toBe("I'd love my kitchen redone, and my bathroom too.");
    expect(scopeSentence([{ key: "whole" }])).toBe("I'd love my whole home redone.");
  });
  it("says a whole home and a single trade plainly", () => {
    expect(scopeSentence([{ key: "whole", vibe: "studs" }])).toBe("I'd love my whole home redone, down to the studs.");
    expect(scopeSentence([{ key: "flooring", vibe: "living" }])).toBe("I just need new flooring in the living areas.");
    expect(scopeSentence([{ key: "plumbing", vibe: "leak" }])).toBe("I just need a plumber for a leak.");
    expect(scopeSentence([{ key: "painting", vibe: "out" }])).toBe("I just need the house painted outside.");
  });
});

describe("adding rooms", () => {
  it("only rooms combine, up to three", () => {
    expect(canAddRoom([{ key: "kitchen" }])).toBe(true);
    expect(canAddRoom([{ key: "kitchen" }, { key: "bathroom" }, { key: "living" }])).toBe(false);
    expect(canAddRoom([{ key: "roof" }])).toBe(false);
    expect(canAddRoom([{ key: "whole" }])).toBe(false);
    expect(canAddRoom([{ key: "flooring" }])).toBe(false);
  });
  it("offers the rooms not yet picked", () => {
    expect(roomsLeft([{ key: "kitchen" }])).toEqual(["bathroom", "living", "bedroom"]);
  });
});

describe("the link", () => {
  it("carries every room and its goal, and reads back the same", () => {
    const scope = [{ key: "kitchen" as const, vibe: "open" }, { key: "bathroom" as const, vibe: "spa" }, { key: "bedroom" as const, words: "calm at night" }];
    const url = scopeUrl(" 5343  Lenora Ave ", "95124", scope);
    expect(url).toBe("/find?street=5343+Lenora+Ave&zip=95124&job=kitchen&vibe=open&also=bathroom%3Aspa&also=bedroom%3A%7Ecalm+at+night");
    expect(scopeFromParams(new URLSearchParams(url.split("?")[1]))).toEqual([
      { key: "kitchen", vibe: "open", words: null },
      { key: "bathroom", vibe: "spa" },
      { key: "bedroom", words: "calm at night" },
    ]);
  });
  it("keeps a single job's link as it was", () => {
    expect(scopeUrl("5343 Lenora Ave", "95124", [{ key: "kitchen", vibe: "open" }])).toBe("/find?street=5343+Lenora+Ave&zip=95124&job=kitchen&vibe=open");
  });
  it("drops what doesn't belong: a trade added to a room, a fourth room, a repeat, a goal from another room", () => {
    const q = new URLSearchParams("job=kitchen&vibe=spa&also=flooring:living&also=kitchen:open&also=bathroom:open&also=living:cozy&also=bedroom:calm");
    expect(scopeFromParams(q)).toEqual([
      { key: "kitchen", vibe: null, words: null },
      { key: "bathroom", vibe: null },
      { key: "living", vibe: "cozy" },
    ]);
  });
  it("reads an unknown job as something else", () => {
    expect(scopeFromParams(new URLSearchParams("job=spaceship"))).toEqual([{ key: "other" }]);
  });
});

describe("who to rank, and what to call it", () => {
  it("keeps a single job's own ranking", () => {
    expect(scopeJob([{ key: "kitchen" }])).toMatchObject({ key: "kitchen", kind: "Kitchen" });
  });
  it("ranks a few rooms across all of them", () => {
    const j = scopeJob([{ key: "kitchen" }, { key: "bathroom" }]);
    expect(j).toMatchObject({ key: "kitchen", kind: null, kinds: ["Kitchen", "Bathroom"], permits: "kitchen and bathroom permits" });
  });
  it("ranks a whole home across remodels, kitchens, bathrooms and additions", () => {
    expect(scopeJob([{ key: "whole" }]).kinds).toEqual(["Remodel", "Kitchen", "Bathroom", "ADU or addition"]);
  });
  it("ranks a trade by the permits that show it", () => {
    expect(scopeJob([{ key: "plumbing" }])).toMatchObject({ key: "other", kinds: ["Plumbing", "Water heater"], permits: "plumbing and water heater permits" });
  });
  it("labels the brief in a contractor's words", () => {
    expect(scopeLabel([{ key: "kitchen" }, { key: "bathroom" }])).toBe("kitchen and bathroom remodel");
    expect(scopeLabel([{ key: "whole" }])).toBe("whole-home remodel");
    expect(scopeLabel([{ key: "flooring" }])).toBe("flooring job");
    expect(scopeLabel([{ key: "kitchen" }])).toBe("kitchen remodel");
    expect(scopeLabel([{ key: "electrical" }])).toBe("electrical job");
    expect(scopeLabel([{ key: "roof" }])).toBe("new roof");
    expect(scopeLabel([{ key: "other" }])).toBe("");
  });
  it("names the headline and the space", () => {
    expect(scopeTitle([{ key: "kitchen" }, { key: "bathroom" }, { key: "living" }])).toBe("kitchen, bathroom and living room remodel");
    expect(scopeTitle([{ key: "whole" }])).toBe("whole-home remodel");
    expect(scopeTitle([{ key: "other" }])).toBe("project");
    expect(scopeSpace([{ key: "whole" }])).toBe("the house");
    expect(scopeSpace([{ key: "plumbing" }])).toBe("the area");
  });
  it("never tells a contractor their records show a trade we couldn't match", () => {
    expect(recordWork([{ key: "flooring" }])).toBe("remodel");
    expect(recordWork([{ key: "kitchen" }, { key: "bathroom" }])).toBe("kitchen or bathroom");
  });
  it("uses a whole home's heads-ups the way it would a kitchen's", () => {
    expect(headJobs([{ key: "whole" }])).toEqual(["kitchen"]);
    expect(headJobs([{ key: "kitchen" }, { key: "bathroom" }])).toEqual(["kitchen", "bathroom"]);
    expect(headJobs([{ key: "flooring" }])).toEqual([]);
  });
});

describe("honesty about trades without permits", () => {
  it("says it plainly, once", () => {
    expect(permitNote([{ key: "flooring" }])).toMatchObject({ kind: "remodelers" });
    expect(permitNote([{ key: "landscaping" }])?.text).toMatch(/^Landscaping rarely needs a permit in San José/);
    expect(permitNote([{ key: "plumbing" }])).toBeNull();
    expect(permitNote([{ key: "kitchen" }])).toBeNull();
  });
  it("matches every trade the city permits to a kind of permit", () => {
    for (const k of TRADE_KEYS) expect(PARTS[k].kinds.length > 0 || PARTS[k].permitless === "none").toBe(true);
  });
});

describe("sizes", () => {
  it("asks only when size matters", () => {
    expect(partSize("plumbing")).toBeNull();
    expect(partSize("living")?.question).toBe("How big is the living room?");
    expect(partSize("whole")?.question).toBe("How big is the house?");
  });
  it("lists each room's size in the brief", () => {
    expect(sizesLine([{ key: "kitchen" }, { key: "bathroom" }], { kitchen: "medium", bathroom: "small" })).toMatch(/^Kitchen: Medium, .+ · Bathroom: Small, /);
    expect(sizesLine([{ key: "kitchen" }], { kitchen: "unsure" })).toBeNull();
  });
});

describe("the brief", () => {
  it("carries every room and the whole sentence", () => {
    const d = scopeBrief("5343 Lenora Ave", "95124", [{ key: "kitchen", vibe: "open" }, { key: "bathroom", vibe: "spa" }]);
    expect(d).toMatchObject({ rooms: ["kitchen", "bathroom"], room: "kitchen", goalNote: "I'd love my kitchen to feel more open, and my bathroom like a spa." });
    expect(scopeBrief("5343 Lenora Ave", "95124", [{ key: "whole" }])).toMatchObject({ room: "full-home", goals: ["whole-home"] });
    expect(scopeBrief("5343 Lenora Ave", "95124", [{ key: "plumbing" }])).toMatchObject({ rooms: [], goals: ["plumbing"] });
  });
});

describe("several feelings", () => {
  it("stack in the sentence", () => {
    expect(scopeSentence([{ key: "kitchen", vibe: "bright,cook" }])).toBe("I'd love my kitchen to feel brighter and easier to cook in.");
    expect(scopeSentence([{ key: "bathroom", vibe: "spa,clean,safe" }])).toBe("I'd love my bathroom to feel like a spa, easier to keep clean and safe as we get older.");
  });
  it("toggle on and off, three at most", () => {
    let p = toggleVibe({ key: "kitchen" }, "open");
    p = toggleVibe(p, "bright");
    expect(p.vibe).toBe("open,bright");
    expect(toggleVibe(p, "open").vibe).toBe("bright");
    expect(toggleVibe(toggleVibe(p, "cook"), "ours").vibe).toBe("bright,cook,ours");
    expect(toggleVibe({ key: "kitchen", vibe: "open" }, "open").vibe).toBeNull();
  });
  it("travel in the link, and only this room's", () => {
    const url = scopeUrl("5343 Lenora Ave", "95124", [{ key: "kitchen", vibe: "open,bright" }, { key: "bathroom", vibe: "spa,clean" }]);
    expect(scopeFromParams(new URLSearchParams(url.split("?")[1]))).toEqual([
      { key: "kitchen", vibe: "open,bright", words: null },
      { key: "bathroom", vibe: "spa,clean" },
    ]);
    expect(scopeFromParams(new URLSearchParams("job=kitchen&vibe=open,spa,open"))[0].vibe).toBe("open");
  });
});

describe("MATCHED_TRADES", () => {
  it("offers only trades the city's permits can match", () => {
    expect(MATCHED_TRADES).toEqual(["plumbing", "electrical", "hvac", "windows"]);
  });
});


describe("projectAskUrl", () => {
  it("carries a known address so it's never asked again", () => {
    expect(projectAskUrl("5343  Lenora Ave ", "95124")).toBe("/?for=project&street=5343+Lenora+Ave&zip=95124");
  });
  it("falls back to the plain questions without a full address", () => {
    expect(projectAskUrl("", "95124")).toBe("/?for=project");
    expect(projectAskUrl("5343 Lenora Ave", "951")).toBe("/?for=project");
    expect(projectAskUrl(null, undefined)).toBe("/?for=project");
  });
});
