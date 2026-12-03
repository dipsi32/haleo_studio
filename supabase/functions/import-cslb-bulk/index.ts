// License status for the contractors we show, from the state board's own lists.
//
// San José's permit data has no license numbers. The state license board
// publishes its licensees by county and classification (data portal, "List
// by County", an .xlsx per request). We load the Bay Area counties, then match
// each contractor to the one license that carries their business name
// (_shared/licenseMatch.ts). A name two licenses share matches neither.
//
// Admins only (or the service role). One small step per call, so no call
// runs long; the admin page (/admin) walks the steps:
//   { action: "plan" }                                → the counties and classes to load
//   { action: "load", county: "43", classification: "B" } → one list, upserted into cslb_licenses
//   { action: "match" }                               → contractor_license_matches, rebuilt
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0"
import * as XLSX from "https://esm.sh/xlsx@0.18.5"
import { licenseRow, matchByName, nameKey } from "../_shared/licenseMatch.ts"

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } })

const PORTAL = "https://www.cslb.ca.gov/onlineservices/dataportal/ListByCounty"
/** Santa Clara first, then the counties whose contractors work in San José. */
export const COUNTIES: Record<string, string> = {
  "43": "Santa Clara", "1": "Alameda", "41": "San Mateo", "44": "Santa Cruz", "7": "Contra Costa", "38": "San Francisco", "35": "San Benito", "27": "Monterey",
}
/** The classifications a homeowner hires for, the biggest first. */
export const CLASSES = [
  "B", "B-2", "A", "C-10", "C-36", "C-39", "C-20", "C-46", "C-33", "C-15", "C-6", "C-27", "C-13", "C-17", "C-54",
  "C-8", "C-9", "C-29", "C-35", "C-61/D-41", "C-5", "C-2", "C-43", "C-4", "C-53", "C-21", "C-12", "C-16", "C-7", "C-22",
]

const hidden = (html: string, id: string) => html.match(new RegExp(`id="${id}" value="([^"]*)"`))?.[1] ?? ""

/** The board's form: read it, post the choice back, get the spreadsheet. Its firewall sometimes refuses; try again. */
async function download(county: string, classification: string): Promise<Uint8Array> {
  let last = ""
  for (let attempt = 0; attempt < 4; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, 1500 * attempt))
    const page = await fetch(PORTAL)
    const cookie = page.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ")
    const html = await page.text()
    const form = new URLSearchParams({
      __EVENTTARGET: "ctl00$MainContent$btnSearch",
      __EVENTARGUMENT: "",
      __VIEWSTATE: hidden(html, "__VIEWSTATE"),
      __VIEWSTATEGENERATOR: hidden(html, "__VIEWSTATEGENERATOR"),
      __EVENTVALIDATION: hidden(html, "__EVENTVALIDATION"),
      "ctl00$MainContent$lbClassification": classification,
      "ctl00$MainContent$lbCounty": county,
    })
    const res = await fetch(PORTAL, { method: "POST", body: form, headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: cookie } })
    const bytes = new Uint8Array(await res.arrayBuffer())
    // An .xlsx is a zip: it starts "PK".
    if (bytes[0] === 0x50 && bytes[1] === 0x4b) return bytes
    last = `${res.status} ${new TextDecoder().decode(bytes.slice(0, 120)).replace(/\s+/g, " ")}`
  }
  throw new Error(`The state board didn't send the list: ${last}`)
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors })
  if (req.method !== "POST") return reply({ error: "POST only" }, 405)

  const url = Deno.env.get("SUPABASE_URL")!
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  const auth = req.headers.get("Authorization") ?? ""
  // Admins only, or the service role.
  if (auth !== `Bearer ${serviceKey}`) {
    const asUser = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } })
    const { data: { user } } = await asUser.auth.getUser()
    if (!user) return reply({ error: "Sign in first." }, 401)
    const { data: isAdmin } = await asUser.rpc("has_role", { _user_id: user.id, _role: "admin" })
    if (!isAdmin) return reply({ error: "Admins only." }, 403)
  }
  const db = createClient(url, serviceKey)
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>

  if (body.action === "plan") return reply({ counties: COUNTIES, classes: CLASSES })

  if (body.action === "load") {
    const county = String(body.county ?? "")
    const classification = String(body.classification ?? "")
    if (!COUNTIES[county] || !CLASSES.includes(classification)) return reply({ error: "Unknown county or classification." }, 400)
    try {
      const book = XLSX.read(await download(county, classification), { type: "array" })
      const sheet = book.Sheets[book.SheetNames[0]]
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { raw: false, defval: null })
      const now = new Date().toISOString()
      const parsed = rows.map(licenseRow).filter((r): r is NonNullable<typeof r> => !!r)
      for (let i = 0; i < parsed.length; i += 500) {
        const { error } = await db.from("cslb_licenses").upsert(
          parsed.slice(i, i + 500).map((r) => ({
            license_number: r.license_number,
            business_name: r.business_name,
            name_key: nameKey(r.business_name),
            business_type: r.business_type,
            city: r.city,
            zip: r.zip,
            county: r.county,
            phone: r.phone,
            license_status: r.license_status,
            classifications: r.classifications,
            issue_date: r.issue_date,
            expiration_date: r.expiration_date,
            bond_company: r.bond_company,
            bond_status: r.bond_company ? "On file" : null,
            workers_comp_status: r.wc_coverage,
            wc_company: r.wc_company,
            wc_expires: r.wc_expires,
            data_source: "bulk_import",
            last_verified_at: now,
          })),
          { onConflict: "license_number" },
        )
        if (error) throw error
      }
      return reply({ ok: true, county: COUNTIES[county], classification, rows: parsed.length })
    } catch (e) {
      return reply({ ok: false, error: e instanceof Error ? e.message : String(e) }, 502)
    }
  }

  if (body.action === "match") {
    const page = async <T,>(table: string, cols: string, filter?: (q: any) => any): Promise<T[]> => {
      const out: T[] = []
      for (let from = 0; ; from += 1000) {
        let q = db.from(table).select(cols).order(table === "contractors" ? "id" : "license_number").range(from, from + 999)
        if (filter) q = filter(q)
        const { data, error } = await q
        if (error) throw error
        out.push(...((data ?? []) as T[]))
        if (!data || data.length < 1000) return out
      }
    }
    try {
      const contractors = await page<{ id: string; name: string | null; company: string | null }>("contractors", "id, name, company")
      const licenses = await page<{ license_number: string; business_name: string | null }>("cslb_licenses", "license_number, business_name", (q) => q.eq("data_source", "bulk_import"))
      const r = matchByName(contractors, licenses)
      const now = new Date().toISOString()
      for (let i = 0; i < r.matches.length; i += 500) {
        const { error } = await db
          .from("contractor_license_matches")
          .upsert(r.matches.slice(i, i + 500).map((m) => ({ ...m, method: "name", matched_at: now })), { onConflict: "contractor_id" })
        if (error) throw error
      }
      // A match that no longer holds (the name now fits two licenses, or none) goes.
      const { error: stale } = await db.from("contractor_license_matches").delete().lt("matched_at", now)
      if (stale) throw stale
      await db.from("cslb_import_runs").insert({
        source_url: PORTAL,
        records_seen: licenses.length,
        records_inserted: r.matches.length,
        records_updated: r.ambiguous,
        status: "succeeded",
        finished_at: now,
      })
      return reply({ ok: true, licenses: licenses.length, contractors: contractors.length, matched: r.matches.length, ambiguous: r.ambiguous, unmatched: r.unmatched })
    } catch (e) {
      return reply({ ok: false, error: e instanceof Error ? e.message : String(e) }, 500)
    }
  }

  return reply({ error: "action must be plan, load or match." }, 400)
})
