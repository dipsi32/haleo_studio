// Photos, kept with the room they show. When a project spans rooms (a kitchen
// and a bathroom), each room gets its own photos on /find, and the brief says
// which is which, so a contractor never has to guess. Pure; tested in
// photoRooms.test.ts.
import type { MediaAsset } from "./intake";

/** Each room with its photos, in the order they named the rooms. Untagged photos go with the first room. */
export function photosByRoom<T extends Pick<MediaAsset, "room">>(media: T[], rooms: string[]): { room: string; media: T[] }[] {
  if (!rooms.length) return [{ room: "", media }];
  return rooms.map((room, i) => ({ room, media: media.filter((m) => m.room === room || (i === 0 && (!m.room || !rooms.includes(m.room)))) }));
}

/** "3 of the kitchen, 2 of the bathroom" for the brief; null when photos aren't split by room. */
export function photoLine(media: Pick<MediaAsset, "room" | "kind">[]): string | null {
  const shots = media.filter((m) => m.kind === "photo" || m.kind === "video");
  const rooms = [...new Set(shots.map((m) => m.room).filter((r): r is string => !!r))];
  if (rooms.length < 2) return null;
  return rooms.map((r) => `${shots.filter((m) => m.room === r).length} of the ${r.toLowerCase()}`).join(", ");
}
