// A contractor's license, as the state board's own list shows it, in plain
// words. Two ways we know which license is theirs: the number they gave us
// ("own", always first), or their business name matching exactly one license
// on the board's Bay Area lists ("name", labelled "Matched by business name").
// No match is said as not checked, never as fine. Pure; tested in
// stateLicense.test.ts. Loaded by useStateLicense.ts.
import type { LicenseStatus } from "./contractors";

export type StateLicense = {
  number: string;
  via: "own" | "name";
  /** The board's name for the business, when it differs from ours. */
  businessName: string | null;
  /** False when it's their own number but it isn't on the lists we hold. */
  inList: boolean;
  status: string | null;
  expires: string | null;
  classes: string[];
  /** "Workers' Compensation Insurance", "Exempt", … */
  workersComp: string | null;
  /** The surety holding their contractor's bond, when the list names one. */
  bondCompany?: string | null;
  /** Their workers' comp insurer, and when that policy ends. */
  wcCompany?: string | null;
  wcExpires?: string | null;
};

/** The board's classes, as a homeowner says them. */
const CLASS_WORD: Record<string, string> = {
  A: "general engineering",
  B: "general building",
  "B-2": "residential remodeling",
  "C-2": "insulation",
  "C-4": "boilers",
  "C-5": "framing",
  "C-6": "cabinets and finish carpentry",
  "C-7": "low voltage",
  "C-8": "concrete",
  "C-9": "drywall",
  "C-10": "electrical",
  "C-12": "earthwork and paving",
  "C-13": "fencing",
  "C-15": "flooring",
  "C-16": "fire protection",
  "C-17": "glass",
  "C-20": "heating and air",
  "C-21": "demolition",
  "C-22": "asbestos",
  "C-27": "landscaping",
  "C-29": "masonry",
  "C-33": "painting",
  "C-35": "plastering",
  "C-36": "plumbing",
  "C-39": "roofing",
  "C-43": "sheet metal",
  "C-46": "solar",
  "C-53": "pools",
  "C-54": "tile",
  "C-61/D41": "siding and decking",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthOf = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
const and = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** "general building and plumbing": up to three, in the board's order. */
export const classWords = (classes: string[]): string => and(classes.map((c) => CLASS_WORD[c]).filter(Boolean).slice(0, 3));

export type LicenseRead = "active" | "expiring" | "inactive" | "unlisted";

export function readStateLicense(l: StateLicense, now = new Date()): LicenseRead {
  if (!l.inList) return "unlisted";
  const expired = !!l.expires && new Date(l.expires).getTime() < now.getTime();
  if (expired || !/clear|active/i.test(l.status ?? "")) return "inactive";
  if (l.expires && new Date(l.expires).getTime() - now.getTime() < 90 * 864e5) return "expiring";
  return "active";
}

/**
 * The license line on a contractor card: "Active, for general building and
 * plumbing. #1041837, matched by business name." `undefined` while we look,
 * `null` when we hold nothing.
 */
export function licenseLine(l: StateLicense | null | undefined, now = new Date()): { value: string; mark: "good" | "plain" | "note" | "unknown" | "checking" } {
  if (l === undefined) return { value: "Looking it up on the state's list…", mark: "checking" };
  if (!l) return { value: "No license matched by name yet. Ask for their number; it takes them seconds.", mark: "unknown" };
  const how = l.via === "name" ? `#${l.number}, matched by business name` : `#${l.number}, the number they gave`;
  const read = readStateLicense(l, now);
  if (read === "unlisted") return { value: `${how}. Not on the Bay Area lists we hold; check it on the state board's site.`, mark: "unknown" };
  if (read === "inactive") return { value: `Not active on the state's list. ${how}.`, mark: "note" };
  const what = classWords(l.classes);
  const until = read === "expiring" && l.expires ? `, until ${monthOf(l.expires)}` : "";
  const exempt = /exempt/i.test(l.workersComp ?? "") ? " Exempt from workers' comp: no employees on the license." : "";
  return { value: `Active${until}${what ? `, for ${what}` : ""}. ${how}.${exempt}`, mark: read === "expiring" ? "plain" : "good" };
}

/** For the contractor page, which reads licenses as LicenseStatus (readLicense in jobFit.ts). */
export const asLicenseStatus = (l: StateLicense, deepLink: string): LicenseStatus | null =>
  l.inList
    ? {
        license_number: l.number,
        status: l.status,
        business_name: l.businessName,
        classifications: l.classes,
        issue_date: null,
        expiration_date: l.expires,
        has_disciplinary_action: false,
        disciplinary_notes: null,
        workers_comp_status: l.workersComp,
        bond_status: null,
        scrape_succeeded: true,
        last_checked_at: new Date().toISOString(),
        deep_link: deepLink,
      }
    : null;
