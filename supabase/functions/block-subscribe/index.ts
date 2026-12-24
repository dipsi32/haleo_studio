// block-subscribe: "Send me the news" on Around the Block (/block).
//
//   { action: "subscribe", email, street?, zip, source? }
//       Saves the subscription and sends the first email: today's talk of the
//       ZIP. A signed-in member whose email matches is set at once; anyone
//       else confirms from that email (one tap), so no one can sign a
//       stranger up.
//   { action: "confirm" | "stop", token }
//       From the links in the emails (/block?confirm=… or ?stop=…).
//
// The morning note itself: send-block-digest, once a day.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { confirmEmail, keysOf } from "../_shared/blockDigest.ts";
import type { BlockItem, NewsItem } from "../_shared/blockFeed.ts";
import { appUrl, emailReady, sendEmail } from "../_shared/sjPortal.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  try {
    const body = await req.json().catch(() => ({}));
    const action = String(body.action ?? "subscribe");

    if (action === "confirm" || action === "stop") {
      const token = String(body.token ?? "");
      if (!/^[0-9a-f-]{36}$/i.test(token)) return json({ ok: false, error: "token" }, 400);
      const { data: s } = await db.from("block_subscriptions").select("id, street, zip, confirmed_at, stopped_at").eq("token", token).maybeSingle();
      if (!s) return json({ ok: false, error: "not_found" });
      const now = new Date().toISOString();
      if (action === "confirm") {
        if (s.stopped_at) return json({ ok: true, state: "stopped", street: s.street, zip: s.zip });
        if (!s.confirmed_at) await db.from("block_subscriptions").update({ confirmed_at: now }).eq("id", s.id);
        return json({ ok: true, state: "subscribed", street: s.street, zip: s.zip });
      }
      if (!s.stopped_at) await db.from("block_subscriptions").update({ stopped_at: now }).eq("id", s.id);
      return json({ ok: true, state: "stopped", street: s.street, zip: s.zip });
    }

    const email = String(body.email ?? "").trim().toLowerCase();
    const zip = String(body.zip ?? "").trim();
    const street = String(body.street ?? "").replace(/^\d+[A-Za-z]?\s+/, "").trim().slice(0, 120) || null;
    const source = /^[a-z_]{2,20}$/.test(String(body.source ?? "")) ? String(body.source) : "feed";
    if (!EMAIL.test(email) || email.length > 200) return json({ ok: false, error: "email" }, 400);
    if (!/^95[01]\d{2}$/.test(zip)) return json({ ok: false, error: "zip" }, 400);
    if (!emailReady()) return json({ ok: false, error: "email_off" });

    // Signed in with this same email: no confirmation needed.
    let userId: string | null = null;
    const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (jwt) {
      const { data } = await db.auth.getUser(jwt).catch(() => ({ data: { user: null } }));
      const u = data?.user;
      if (u && !u.is_anonymous && (u.email ?? "").toLowerCase() === email) userId = u.id;
    }

    const { data: live } = await db
      .from("block_subscriptions")
      .select("id, confirmed_at, created_at")
      .eq("email", email)
      .eq("zip", zip)
      .is("stopped_at", null)
      .maybeSingle();
    // A guest who asked a moment ago: don't send the same email twice.
    if (live && !live.confirmed_at && !userId && Date.now() - new Date(live.created_at).getTime() < 10 * 60e3) return json({ ok: true, confirmed: false, already: true });

    // What they see today counts as told, so the first morning note is only what's new.
    const { data: feed } = await db.from("block_feeds").select("items, news").eq("zip", zip).maybeSingle();
    const items = (feed?.items ?? []) as BlockItem[];
    const news = (feed?.news ?? []) as NewsItem[];
    const now = new Date().toISOString();
    const row = { email, user_id: userId, street, zip, source, seen: keysOf(items, news), confirmed_at: live?.confirmed_at ?? (userId ? now : null) };
    const saved = live
      ? await db.from("block_subscriptions").update(row).eq("id", live.id).select("token, confirmed_at").single()
      : await db.from("block_subscriptions").insert(row).select("token, confirmed_at").single();
    if (saved.error || !saved.data) throw saved.error ?? new Error("not saved");

    const app = appUrl();
    const page = `${app}/block?${new URLSearchParams({ ...(street ? { street } : {}), zip, from: "email" })}`;
    const confirmed = !!saved.data.confirmed_at;
    const sent = await sendEmail(
      email,
      confirmEmail({
        street,
        zip,
        news,
        page,
        confirm: confirmed ? null : `${app}/block?confirm=${saved.data.token}`,
        stop: `${app}/block?stop=${saved.data.token}`,
      }),
    );
    if (sent) await db.from("block_subscriptions").update({ emails_sent: 1 }).eq("token", saved.data.token);
    return json({ ok: sent, confirmed, error: sent ? undefined : "email_failed" });
  } catch (e) {
    console.error("block-subscribe", e);
    return json({ ok: false, error: "unavailable" });
  }
});
