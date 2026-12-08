// Is this home in San José? Haleo reads the City of San José's permit
// records, so a home outside the city limits has nothing for us to read,
// even with a 950/951 ZIP (Campbell, Cupertino, Santa Clara, Los Gatos...).
//
// Two checks, and we only ever say "outside" on positive evidence:
//   1. The ZIP: some are San José, some are never San José, and some are
//      split between San José and a neighbor.
//   2. For a matched street address, the US Census geocoder says which city
//      it's in, or that it's unincorporated county land (San José has many
//      county pockets, with San José ZIPs, whose permits are with the county).
// An address we couldn't place is treated as San José, never turned away.
// Pure; tested in src/lib/serviceArea.test.ts.

export type Area = { inSanJose: true } | { inSanJose: false; city: string | null; county: boolean } | { inSanJose: null };

/** ZIPs at least partly in San José: never turned away on the ZIP alone. The split ones are below. */
const SAN_JOSE_OR_SPLIT = new Set([
  "95002", "95008", "95013", "95014", "95030", "95032", "95035", "95037", "95050", "95051", "95070", "95140", "95148",
  ...Array.from({ length: 30 }, (_, i) => String(95110 + i)),
]);

/** Shared with a neighbor: the address decides. */
const SPLIT = new Set(["95008", "95013", "95014", "95030", "95032", "95035", "95037", "95050", "95051", "95070", "95140"]);

/** ZIPs that are never San José, and the town they belong to. */
const NOT_SAN_JOSE: Record<string, string> = {
  "95001": "Aptos", "95003": "Aptos", "95004": "Aromas", "95005": "Ben Lomond", "95006": "Boulder Creek", "95007": "Brookdale",
  "95009": "Campbell", "95011": "Campbell", "95010": "Capitola", "95012": "Castroville", "95015": "Cupertino", "95017": "Davenport",
  "95018": "Felton", "95019": "Freedom", "95020": "Gilroy", "95021": "Gilroy", "95023": "Hollister", "95024": "Hollister",
  "95026": "Holy City", "95031": "Los Gatos", "95033": "Los Gatos", "95036": "Milpitas", "95038": "Morgan Hill",
  "95039": "Moss Landing", "95041": "Mount Hermon", "95042": "New Almaden", "95043": "Paicines", "95044": "Redwood Estates",
  "95045": "San Juan Bautista", "95046": "San Martin", "95052": "Santa Clara", "95053": "Santa Clara", "95054": "Santa Clara",
  "95055": "Santa Clara", "95056": "Santa Clara", "95060": "Santa Cruz", "95061": "Santa Cruz", "95062": "Santa Cruz",
  "95063": "Santa Cruz", "95064": "Santa Cruz", "95065": "Santa Cruz", "95066": "Scotts Valley", "95067": "Scotts Valley",
  "95071": "Saratoga", "95073": "Soquel", "95075": "Tres Pinos", "95076": "Watsonville", "95077": "Watsonville",
};

/** From the ZIP alone. */
export const areaForZip = (zip: string): Area => {
  const z = zip.trim();
  if (!/^\d{5}$/.test(z)) return { inSanJose: null };
  // San José's own ZIPs, and its PO boxes (95101-95109, 95150-95199).
  if (SPLIT.has(z)) return { inSanJose: null };
  if (SAN_JOSE_OR_SPLIT.has(z) || /^9510\d$/.test(z) || /^951[5-9]\d$/.test(z)) return { inSanJose: true };
  if (NOT_SAN_JOSE[z]) return { inSanJose: false, city: NOT_SAN_JOSE[z], county: false };
  return /^95[01]/.test(z) ? { inSanJose: null } : { inSanJose: false, city: null, county: false };
};

/** The ZIPs that are San José through and through (no neighbor shares them). */
export const wholeSanJose = (zip: string) => areaForZip(zip).inSanJose === true;

/** The Census geocoder's geographies for one address → where it is. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the Census JSON is read defensively.
export const placeOf = (geographies: any): Area => {
  if (!geographies || typeof geographies !== "object") return { inSanJose: null };
  const places = geographies["Incorporated Places"];
  const counties = geographies["Counties"];
  if (!Array.isArray(places)) return { inSanJose: null };
  const name = String(places[0]?.BASENAME ?? "").trim();
  if (!name) {
    // Not in any city: county land. Only say so when the county layer came back too.
    const county = String(counties?.[0]?.BASENAME ?? "").trim();
    return county ? { inSanJose: false, city: `${county} County`, county: true } : { inSanJose: null };
  }
  return /^san jos[eé]$/i.test(name) ? { inSanJose: true } : { inSanJose: false, city: name, county: false };
};
