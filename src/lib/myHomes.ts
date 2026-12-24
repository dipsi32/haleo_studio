// The homes this account has paid to look up: kept for good, a keepsake in
// /account ("Your homes"). Read through my_homes() (migration 20261223120000),
// which also counts homes paid as a guest with the same confirmed email.
import { supabase } from "@/integrations/supabase/client";

export type MyHome = { addressKey: string; street: string; zip: string; unlockedAt: string };

type Row = { address_key: string; street: string; zip: string; unlocked_at: string };

/** Newest first. Empty for a signed-out or anonymous session. */
export function sortHomes(rows: Row[]): MyHome[] {
  return rows
    .filter((r) => r.street && r.zip)
    .map((r) => ({ addressKey: r.address_key, street: r.street, zip: r.zip, unlockedAt: r.unlocked_at }))
    .sort((a, b) => b.unlockedAt.localeCompare(a.unlockedAt));
}

export async function myHomes(): Promise<MyHome[]> {
  // my_homes isn't in the generated types yet.
  const rpc = supabase.rpc as unknown as (fn: string) => Promise<{ data: Row[] | null; error: unknown }>;
  const { data, error } = await rpc("my_homes");
  if (error || !data) return [];
  return sortHomes(data);
}

/** Where a kept home opens: its full history. */
export const homeHistoryUrl = (h: Pick<MyHome, "street" | "zip">) => `/house/history?${new URLSearchParams({ street: h.street, zip: h.zip }).toString()}`;
