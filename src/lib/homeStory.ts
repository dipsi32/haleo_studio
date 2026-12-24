/**
 * The first thing on the home history: the house in a few warm, true sentences, before
 * any permit. Where it is, how long the city has kept notes on it, the work people have
 * put into it, and the ground it sits on. Every clause comes from a record we read (the
 * city's file on the lot, its permits, the state and federal hazard maps); a fact we
 * don't have is simply left out, never guessed. Pure; tested in homeStory.test.ts.
 */
import type { RecordRow } from "./homeRecord";
import type { GroundRow } from "./houseReport";
import { countWord, shortName } from "./homeTriage";

export type HomeStory = { title: string; paras: string[]; sources: string[] };

const fact = (facts: { label: string; value: string }[], label: string) => facts.find((f) => f.label === label)?.value?.trim() || null;
const yearOf = (v: string | null) => (v ? Number(v.match(/\b(18|19|20)\d{2}\b/)?.[0]) || null : null);
const and = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** "Union Elementary School District, Campbell Union High School District" → "Union Elementary and Campbell Union High". */
export function schoolLine(v: string | null): string | null {
  if (!v) return null;
  const names = v
    .split(/\s*,\s*/)
    .map((s) => s.replace(/\s*(Unified\s+)?School District$/i, (m) => (/unified/i.test(m) ? " Unified" : "")).trim())
    .filter(Boolean);
  return names.length ? `${and(names)} school district${names.length === 1 ? "" : "s"}` : null;
}

/** "7,858 sq ft" → "a 7,858 sq ft lot". Anything else is left out. */
const lotLine = (v: string | null) => (v && /sq\.?\s*ft/i.test(v) ? `a ${v.replace(/sq\.?\s*ft\.?/i, "sq ft")} lot` : null);

export function homeStory({
  street,
  rows,
  facts = [],
  ground = [],
  now = new Date(),
}: {
  street: string;
  rows: RecordRow[];
  facts?: { label: string; value: string }[];
  ground?: GroundRow[];
  now?: Date;
}): HomeStory {
  const real = rows.filter((r) => r.state !== "cancelled");
  const years = real.map((r) => r.year).filter((y): y is number => !!y);
  const first = years.length ? Math.min(...years) : null;
  const sources = ["City of San José permit records"];

  const title = first ? `Your house has been keeping notes since ${first}.` : `Here's what the city knows about ${street}.`;

  // Where it is.
  const joined = yearOf(fact(facts, "Part of San José since"));
  const lot = lotLine(fact(facts, "Lot size"));
  const park = /^yes/i.test(fact(facts, "Near a park or trail") ?? "");
  const schools = schoolLine(fact(facts, "School district"));
  const where: string[] = [];
  if (joined) where.push(`It's been part of San José since ${joined}`);
  if (lot) where.push(`${where.length ? "and it sits on" : "It sits on"} ${lot}${park ? ", close to a park or trail" : ""}`);
  else if (park) where.push(`${where.length ? "and it's" : "It's"} close to a park or trail`);
  const place = where.length ? `${where.join(", ")}.` : "";
  const school = schools ? ` It's in the ${schools}.` : "";
  if (where.length || schools) sources.push("the city's record for the lot");

  // The work people have put into it, newest first: what the file names, nothing more.
  const recent = real
    .filter((r) => (r.year ?? 0) >= 2000)
    .sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
  const named: string[] = [];
  const seen = new Set<string>();
  for (const r of recent) {
    const name = shortName(r);
    if (/^building permit$/i.test(name) || seen.has(name)) continue;
    seen.add(name);
    named.push(`${r.year} ${name}${r.state === "finaled" ? ", signed off" : ""}`);
    if (named.length === 3) break;
  }
  const span = first ? now.getFullYear() - first : null;
  // Every permit on file, as the page's header counts them (cancelled ones are still on file).
  const count = `${rows.length === 1 ? "One permit" : `${countWord(rows.length)} permits`}${span && span > 1 ? ` in ${span} years` : ""}`;
  const care = real.length
    ? `${count}.${named.length ? ` The latest: ${named.join("; ")}.` : ""}${recent.length >= 3 ? " Someone's been putting real work into this place." : ""}`
    : "The city's online file has no permits on it.";

  // The ground under it.
  const soil = fact(facts, "Soil");
  const water = fact(facts, "Groundwater depth");
  const under: string[] = [];
  if (soil) under.push(`${soil.toLowerCase()} soil`);
  if (water) under.push(`groundwater ${water.replace(/\.$/, "")} down`);
  const clear = ground.filter((g) => g.status === "clear");
  const zones = ground.filter((g) => g.status === "zone");
  const calm: string[] = clear.map((g) =>
    g.id === "fire" ? "no fire hazard zone" : g.id === "seismic" ? "no liquefaction or landslide zone" : "outside FEMA's flood zones",
  );
  let groundLine = under.length ? `Underneath: ${and(under)}.` : "";
  if (calm.length) groundLine += `${groundLine ? " " : ""}On the state and federal hazard maps: ${and(calm)}.`;
  if (zones.length) groundLine += `${groundLine ? " " : ""}${zones.map((z) => `${z.title}.`).join(" ")}`;
  if (clear.length || zones.length) sources.push(...new Set(ground.filter((g) => g.status === "clear" || g.status === "zone").map((g) => g.source)));

  return { title, paras: [`${place}${school}`.trim(), care, groundLine].filter(Boolean), sources };
}

/**
 * The street from above: USGS imagery (public domain), centred on the house. Only for an
 * exact geocode: a ZIP-level point would show the wrong street. About 500 m across, which
 * is as close as this imagery stays sharp.
 */
export function aerialUrl(lat: number, lng: number, widthM = 500, px: [number, number] = [900, 540]): string {
  const R = 6378137;
  const x = ((lng * Math.PI) / 180) * R;
  const y = Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * R;
  const k = 1 / Math.cos((lat * Math.PI) / 180);
  const w = (widthM / 2) * k;
  const h = w * (px[1] / px[0]);
  const bbox = [x - w, y - h, x + w, y + h].map((n) => n.toFixed(1)).join(",");
  return `https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/export?${new URLSearchParams({
    bbox,
    bboxSR: "3857",
    imageSR: "3857",
    size: px.join(","),
    format: "jpg",
    f: "image",
  })}`;
}
