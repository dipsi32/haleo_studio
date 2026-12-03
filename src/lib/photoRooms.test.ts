import { describe, expect, it } from "vitest";
import { photoLine, photosByRoom } from "./photoRooms";

describe("photos by room", () => {
  const media = [
    { id: "1", kind: "photo" as const, room: "Kitchen" },
    { id: "2", kind: "photo" as const, room: "Bathroom" },
    { id: "3", kind: "photo" as const },
    { id: "4", kind: "video" as const, room: "Kitchen" },
  ];
  it("keeps each room's photos together, untagged ones with the first room", () => {
    expect(photosByRoom(media, ["Kitchen", "Bathroom"]).map((g) => [g.room, g.media.map((m) => m.id)])).toEqual([
      ["Kitchen", ["1", "3", "4"]],
      ["Bathroom", ["2"]],
    ]);
    expect(photosByRoom(media, [])).toEqual([{ room: "", media }]);
  });
  it("tells the contractor which photos show which room", () => {
    expect(photoLine(media)).toBe("2 of the kitchen, 1 of the bathroom");
    expect(photoLine([{ kind: "photo", room: "Kitchen" }])).toBeNull();
  });
});
