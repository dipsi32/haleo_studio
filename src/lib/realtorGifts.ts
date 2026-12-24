// Realtor gifts (docs/realtor-gifts.md): a realtor gives a client their home's history.
// Pure helpers here (tested in realtorGifts.test.ts); the database does the rest
// (supabase/migrations/20261224130000_realtor_gifts.sql), through the RPCs below.
import { supabase } from "@/integrations/supabase/client";
import { homeKey } from "@/lib/billing";

export const FREE_CREDITS = 3;

export type RealtorProfile = { user_id: string; name: string; brokerage: string | null; phone: string | null; dre_license: string | null; credits_left: number };
export type Gift = {
  token: string;
  street: string;
  zip: string;
  client_name: string;
  client_email: string | null;
  note: string | null;
  created_at: string;
  opened_at: string | null;
  claimed_at: string | null;
};
export type GiftPreview = {
  realtor_name: string;
  brokerage: string | null;
  client_name: string;
  note: string | null;
  street: string;
  zip: string;
  created_at: string;
  claimed: boolean;
  claimed_by_you: boolean;
  from_you: boolean;
};

export const giftPath = (token: string) => `/gift/${token}`;
export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? "";

/** Where a gift stands, for the realtor's list. */
export function giftStatus(g: Pick<Gift, "opened_at" | "claimed_at">): { label: string; tone: "done" | "seen" | "sent" } {
  if (g.claimed_at) return { label: "Claimed", tone: "done" };
  if (g.opened_at) return { label: "Opened", tone: "seen" };
  return { label: "Sent", tone: "sent" };
}

/** The message the realtor sends, in their voice. Short enough for a text. */
export function giftMessage(o: { client: string; realtor: string; street: string; url: string }): string {
  const hi = firstName(o.client);
  return `${hi ? `Hi ${hi}! ` : ""}I got you something for ${o.street}: its whole permit history, in plain words. Open it here: ${o.url}\n${firstName(o.realtor)}`;
}

export const smsHref = (body: string) => `sms:?&body=${encodeURIComponent(body)}`;
export function mailtoHref(to: string | null, street: string, body: string): string {
  const q = new URLSearchParams({ subject: `A little something for ${street}`, body });
  return `mailto:${encodeURIComponent(to ?? "")}?${q.toString().replace(/\+/g, "%20")}`;
}

/** What the database said, in words a person can act on. */
export function giftError(e: unknown): string {
  const m = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : String(e);
  if (/no_credits/.test(m)) return "You've used your free gifts. Realtor Pro makes them unlimited.";
  if (/already_claimed/.test(m)) return "This gift was already claimed by someone else. Ask whoever sent it to send you your own.";
  if (/gift_not_found/.test(m)) return "We couldn't find this gift. Check the link, or ask whoever sent it to send it again.";
  if (/sign_in_required/.test(m)) return "Sign in first, so it's saved to your account.";
  if (/address_required/.test(m)) return "Add the home's street address and ZIP.";
  if (/client_name_required/.test(m)) return "Add your client's name, so the gift can say who it's for.";
  if (/realtor_profile_required/.test(m)) return "Add your name first, so the gift can say who it's from.";
  return "Something went wrong on our side. Try again in a minute.";
}

// The tables aren't in the generated types yet.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

export async function myRealtorProfile(): Promise<RealtorProfile | null> {
  const { data } = await db.from("realtor_profiles").select("*").maybeSingle();
  return (data as RealtorProfile) ?? null;
}
export async function saveRealtorProfile(p: { name: string; brokerage: string; phone: string; dre: string }): Promise<RealtorProfile> {
  const { data, error } = await db.rpc("save_realtor_profile", { p_name: p.name, p_brokerage: p.brokerage, p_phone: p.phone, p_dre: p.dre });
  if (error) throw error;
  return data as RealtorProfile;
}
export async function myGifts(): Promise<Gift[]> {
  const { data } = await db.from("home_gifts").select("token, street, zip, client_name, client_email, note, created_at, opened_at, claimed_at").order("created_at", { ascending: false });
  return (data as Gift[]) ?? [];
}
export async function giftHome(g: { street: string; zip: string; client: string; email: string; note: string }): Promise<string> {
  const { data, error } = await db.rpc("gift_home", {
    p_street: g.street,
    p_zip: g.zip,
    p_address_key: homeKey(g.street, g.zip),
    p_client_name: g.client,
    p_client_email: g.email,
    p_note: g.note,
  });
  if (error) throw error;
  return data as string;
}
export async function openHomeWithCredit(street: string, zip: string): Promise<void> {
  const { error } = await db.rpc("realtor_open_home", { p_street: street, p_zip: zip, p_address_key: homeKey(street, zip) });
  if (error) throw error;
}
export async function giftPreview(token: string): Promise<GiftPreview | null> {
  const { data, error } = await db.rpc("gift_preview", { p_token: token });
  if (error) throw error;
  return ((data as GiftPreview[]) ?? [])[0] ?? null;
}
export async function claimGift(token: string): Promise<{ street: string; zip: string }> {
  const { data, error } = await db.rpc("claim_gift", { p_token: token });
  if (error) throw error;
  return ((data as { street: string; zip: string }[]) ?? [])[0];
}
