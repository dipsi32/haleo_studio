// Which license is this contractor's, and what the state board's list says
// about it (stateLicense.ts). Their own number first (a real number on their
// record, or the one they gave when claiming), else the one license whose
// business name matches theirs (contractor_license_matches, built by
// import-cslb-bulk). `undefined` while loading, `null` when we hold nothing.
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { StateLicense } from "./stateLicense";

type Row = { license_number: string; business_name: string | null; license_status: string | null; expiration_date: string | null; classifications: string[] | null; workers_comp_status: string | null; bond_company: string | null; wc_company: string | null; wc_expires: string | null };
const COLS = "license_number, business_name, license_status, expiration_date, classifications, workers_comp_status, bond_company, wc_company, wc_expires";
const real = (v: string | null | undefined) => (v && /^\d{5,8}$/.test(v.trim()) ? v.trim() : null);
const cache = new Map<string, StateLicense | null>();

async function lookUp(contractorId: string): Promise<StateLicense | null> {
  const { data: c } = await supabase.from("contractors").select("license_number, claimed_license_number").eq("id", contractorId).maybeSingle();
  const own = real((c as { license_number?: string } | null)?.license_number) ?? real((c as { claimed_license_number?: string } | null)?.claimed_license_number);
  let via: StateLicense["via"] = "own";
  let number = own;
  if (!number) {
    const { data: m } = await supabase.from("contractor_license_matches" as never).select("license_number").eq("contractor_id", contractorId).maybeSingle();
    number = (m as { license_number?: string } | null)?.license_number ?? null;
    via = "name";
  }
  if (!number) return null;
  const { data: row } = await supabase.from("cslb_licenses").select(COLS).eq("license_number", number).eq("data_source", "bulk_import").maybeSingle();
  const r = row as unknown as Row | null;
  if (!r && via === "name") return null;
  return {
    number,
    via,
    businessName: r?.business_name ?? null,
    inList: !!r,
    status: r?.license_status ?? null,
    expires: r?.expiration_date ?? null,
    classes: r?.classifications ?? [],
    workersComp: r?.workers_comp_status ?? null,
    bondCompany: r?.bond_company ?? null,
    wcCompany: r?.wc_company ?? null,
    wcExpires: r?.wc_expires ?? null,
  };
}

export function useStateLicense(contractorId: string | null | undefined, enabled = true): StateLicense | null | undefined {
  const [l, setL] = useState<StateLicense | null | undefined>(() => (contractorId && cache.has(contractorId) ? cache.get(contractorId) : undefined));
  useEffect(() => {
    if (!contractorId || !enabled) return;
    if (cache.has(contractorId)) return setL(cache.get(contractorId));
    let alive = true;
    lookUp(contractorId)
      .then((x) => {
        cache.set(contractorId, x);
        if (alive) setL(x);
      })
      .catch(() => alive && setL(null));
    return () => {
      alive = false;
    };
  }, [contractorId, enabled]);
  return l;
}
