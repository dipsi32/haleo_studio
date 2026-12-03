// Matching the contractors we show (named in San José's permit records, which
// carry no license numbers) to the state license board's list of licensees.
//
// The state publishes licensees by county and classification (CSLB data
// portal, "List by County"). We load the Bay Area counties and match on the
// business name, cleaned the same way on both sides. A match counts only when
// exactly one license carries that name: two licenses with one name is a
// guess, and we don't guess. A number the contractor gave us themselves
// always wins over a name match.
//
// Pure, so vitest can test it (src/lib/licenseMatch.test.ts). Used by the
// import-cslb-bulk edge function.

const SUFFIXES = new Set([
  "inc", "incorporated", "llc", "l", "c", "corp", "corporation", "co", "company", "ltd", "limited", "lp", "llp", "pc", "the",
])

/**
 * "BAY BUILDERS & REMODELING, INC." → "bay builders and remodeling".
 * Case, punctuation, "&" and legal suffixes don't make two businesses different.
 */
export function nameKey(name: string | null | undefined): string {
  if (!name) return ""
  const words = name
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  // Drop legal suffixes only from the end ("Co" in "Co Builders" stays), and a leading "the".
  while (words.length > 1 && SUFFIXES.has(words[words.length - 1])) words.pop()
  if (words.length > 1 && words[0] === "the") words.shift()
  return words.join(" ")
}

/** Every name a license answers to: the business name, and each side of a "dba". */
export function nameKeys(business: string | null | undefined): string[] {
  if (!business) return []
  const parts = business.split(/\b(?:d\s*\/?\s*b\s*\/?\s*a|doing business as)\b/i)
  return [...new Set([business, ...parts].map(nameKey).filter((k) => k.length >= 4))]
}

export type LicenseRow = {
  license_number: string
  business_name: string | null
  business_type: string | null
  address: string | null
  city: string | null
  zip: string | null
  county: string | null
  phone: string | null
  issue_date: string | null
  expiration_date: string | null
  classifications: string[]
  license_status: string | null
  bond_company: string | null
  wc_coverage: string | null
  wc_company: string | null
  wc_expires: string | null
}

/** "07/01/1932" → "1932-07-01". */
const isoDate = (v: unknown): string | null => {
  if (v == null || v === "") return null
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : v.toISOString().slice(0, 10)
  const m = String(v).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  return m ? `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}` : null
}
const text = (v: unknown): string | null => {
  const s = v == null ? "" : String(v).trim()
  return s ? s : null
}

/** " A | C10" → ["A", "C-10"]: the board's own spelling, "C-10", wherever we show it. */
export const classesOf = (v: unknown): string[] =>
  String(v ?? "")
    .split("|")
    .map((c) => c.trim().toUpperCase().replace(/^C(\d)/, "C-$1"))
    .filter(Boolean)

/** One row of the county download, keyed by its header, into what we store. */
export function licenseRow(r: Record<string, unknown>): LicenseRow | null {
  const num = text(r.LicenseNumber)
  if (!num || !/^\d{1,8}$/.test(num)) return null
  return {
    license_number: num,
    business_name: text(r.BusinessName),
    business_type: text(r.BusinessType),
    address: text(r.Address),
    city: text(r.City),
    zip: text(r["ZIP Code"])?.slice(0, 5) ?? null,
    county: text(r.County),
    phone: text(r.PhoneNumber),
    issue_date: isoDate(r.IssueDate),
    expiration_date: isoDate(r.ExpirationDate),
    classifications: classesOf(r["Classification(s)"]),
    license_status: text(r.Status),
    bond_company: text(r.SuretyCompany),
    wc_coverage: text(r.WorkersCompCoverageType),
    wc_company: text(r.WorkersCompInsuranceCompany),
    wc_expires: isoDate(r.ExpirationDate1),
  }
}

export type Match = { contractor_id: string; license_number: string; matched_name: string }

/**
 * Each contractor to the one license that carries their name, or to nothing.
 * `licenses`: every license we hold, with its business name. A name two
 * licenses share matches neither.
 */
export function matchByName(
  contractors: { id: string; name: string | null; company?: string | null }[],
  licenses: { license_number: string; business_name: string | null }[],
): { matches: Match[]; ambiguous: number; unmatched: number } {
  const byKey = new Map<string, Set<string>>()
  const nameOf = new Map<string, string>()
  for (const l of licenses) {
    for (const k of nameKeys(l.business_name)) {
      const s = byKey.get(k) ?? new Set<string>()
      s.add(l.license_number)
      byKey.set(k, s)
    }
    if (l.business_name) nameOf.set(l.license_number, l.business_name)
  }
  const matches: Match[] = []
  let ambiguous = 0
  let unmatched = 0
  for (const c of contractors) {
    const keys = [...new Set([c.name, c.company].map(nameKey).filter((k) => k.length >= 4))]
    const found = new Set<string>()
    for (const k of keys) for (const n of byKey.get(k) ?? []) found.add(n)
    if (found.size === 1) {
      const n = [...found][0]
      matches.push({ contractor_id: c.id, license_number: n, matched_name: nameOf.get(n) ?? "" })
    } else if (found.size > 1) ambiguous++
    else unmatched++
  }
  return { matches, ambiguous, unmatched }
}
