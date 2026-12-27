// A contractor's phone and email for the homeowner to reach them: what's on
// their Haleo record, else the phone on their state license (the board's own
// list, matched by business number or name: contractor_license_matches).
import { supabase } from "@/integrations/supabase/client";

export type ContactRow = { id: string; phone: string | null; email: string | null; license_number?: string | null; claimed_license_number?: string | null };
export type Contact = { id: string; phone: string | null; email: string | null; phoneFrom: "haleo" | "license" | null };

const real = (n?: string | null) => (n && /^\d{5,8}$/.test(n.trim()) ? n.trim() : null);

/** Pure: their own phone first, then the license's. */
export function mergeContacts(rows: ContactRow[], matched: Record<string, string>, licensePhones: Record<string, string | null>): Record<string, Contact> {
  const out: Record<string, Contact> = {};
  for (const r of rows) {
    const lic = real(r.license_number) ?? real(r.claimed_license_number) ?? matched[r.id] ?? null;
    const lp = lic ? (licensePhones[lic] ?? null) : null;
    const own = r.phone?.trim() || null;
    out[r.id] = { id: r.id, phone: own ?? lp, email: r.email?.trim() || null, phoneFrom: own ? "haleo" : lp ? "license" : null };
  }
  return out;
}

export async function loadContacts(ids: string[]): Promise<Record<string, Contact>> {
  if (!ids.length) return {};
  const { data } = await supabase.from("contractors").select("id, phone, email, license_number, claimed_license_number").in("id", ids);
  const rows = (data ?? []) as unknown as ContactRow[];
  const need = rows.filter((r) => !r.phone && !real(r.license_number) && !real(r.claimed_license_number)).map((r) => r.id);
  const matched: Record<string, string> = {};
  if (need.length) {
    const { data: m } = await supabase.from("contractor_license_matches" as never).select("contractor_id, license_number").in("contractor_id", need);
    for (const x of (m ?? []) as { contractor_id: string; license_number: string }[]) matched[x.contractor_id] = x.license_number;
  }
  const nums = [...new Set(rows.filter((r) => !r.phone).map((r) => real(r.license_number) ?? real(r.claimed_license_number) ?? matched[r.id]).filter(Boolean))] as string[];
  const phones: Record<string, string | null> = {};
  if (nums.length) {
    const { data: l } = await supabase.from("cslb_licenses").select("license_number, phone").in("license_number", nums).eq("data_source", "bulk_import");
    for (const x of (l ?? []) as unknown as { license_number: string; phone: string | null }[]) phones[x.license_number] = x.phone;
  }
  return mergeContacts(rows, matched, phones);
}
