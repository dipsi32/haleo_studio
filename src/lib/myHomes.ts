// The homes this account has paid to look up: kept for good, a keepsake in
// /account ("Your homes"). Read through my_homes() (migration 20261223120000),
// which also counts homes paid as a guest with the same confirmed email.
import { supabase } from "@/integrations/supabase/client";
import { readDesk, type Desk } from "./homeDesk";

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
  const rpc = supabase.rpc.bind(supabase) as unknown as (fn: string) => Promise<{ data: Row[] | null; error: unknown }>;
  const { data, error } = await rpc("my_homes");
  if (error || !data) return [];
  return sortHomes(data);
}

/** Where a kept home opens: its full history. */
export const homeHistoryUrl = (h: Pick<MyHome, "street" | "zip">) => `/house/history?${new URLSearchParams({ street: h.street, zip: h.zip }).toString()}`;

// What they've done on each home's history (home_desk, docs/home-desk.md), with the weekly
// check's state and their last visit: one line per home in "Your homes".
export type HomeDeskRow = { addressKey: string; desk: Desk; notify: boolean | null; seenAt: string | null };

export async function myDesks(): Promise<Map<string, HomeDeskRow>> {
  const rpc = supabase.rpc.bind(supabase) as unknown as (fn: string) => Promise<{ data: Record<string, unknown>[] | null; error: unknown }>;
  const { data, error } = await rpc("my_home_desks");
  const out = new Map<string, HomeDeskRow>();
  if (error || !data) return out;
  for (const r of data) {
    const key = typeof r.address_key === "string" ? r.address_key : null;
    const desk = readDesk(r as { jobs?: unknown; intent?: unknown; log?: unknown });
    if (!key || !desk) continue;
    out.set(key, { addressKey: key, desk, notify: typeof r.notify === "boolean" ? r.notify : null, seenAt: typeof r.seen_at === "string" ? r.seen_at : null });
  }
  return out;
}
