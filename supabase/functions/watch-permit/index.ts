// watch-permit: "Keep me posted" on a permit, from /house.
//
//   { action: "watch", permit, street?, zip?, what?, email }
//       street and zip come from the city's record when not given: a permit
//       still in plan review is watched from its number alone.
//       Reads the permit's record on the city's portal and sends the first
//       email: where it stands today. A signed-in member whose email matches
//       is set at once; anyone else confirms from that email (one tap), so no
//       one can sign a stranger up.
//   { action: "confirm" | "stop", token }
//       From the links in the emails (via /watch in the app).
//
// The checking itself runs on a schedule: check-permit-watches.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { firstEmail, snapshotOf } from "../_shared/permitWatch.ts";
import { appUrl, cityPage, ckanSql, emailReady, findPermit, permitRecord, sendEmail, SJ_FEEDS } from "../_shared/sjPortal.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i;
const PERMIT = /^\d{4}-\d{3,7}-[A-Z]{2}$/;
const MAX_LIVE = 10;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  try {
    const body = await req.json().catch(() => ({}));
    const action = String(body.action ?? "watch");

    if (action === "confirm" || action === "stop") {
      const token = String(body.token ?? "");
      if (!/^[0-9a-f-]{36}$/i.test(token)) return json({ ok: false, error: "token" }, 400);
      const { data: w } = await db.from("permit_watches").select("id, what, street, zip, stopped_at, stop_reason, confirmed_at").eq("token", token).maybeSingle();
      if (!w) return json({ ok: false, error: "not_found" });
      if (action === "confirm") {
        if (w.stopped_at) return json({ ok: true, state: "stopped", reason: w.stop_reason, what: w.what, street: w.street, zip: w.zip });
        if (!w.confirmed_at) await db.from("permit_watches").update({ confirmed_at: new Date().toISOString() }).eq("id", w.id);
        return json({ ok: true, state: "watching", what: w.what, street: w.street, zip: w.zip });
      }
      if (!w.stopped_at) await db.from("permit_watches").update({ stopped_at: new Date().toISOString(), stop_reason: "unsubscribed" }).eq("id", w.id);
      return json({ ok: true, state: "stopped", reason: "unsubscribed", what: w.what, street: w.street, zip: w.zip });
    }

    const email = String(body.email ?? "").trim().toLowerCase();
    const permit = String(body.permit ?? "").trim().toUpperCase();
    let street = String(body.street ?? "").trim().slice(0, 120);
    let zip = String(body.zip ?? "").trim();
    let what = String(body.what ?? "").trim().slice(0, 80);
    if (!EMAIL.test(email) || email.length > 200) return json({ ok: false, error: "email" }, 400);
    if (!PERMIT.test(permit) || (street && !/^\d{5}$/.test(zip))) return json({ ok: false, error: "permit" }, 400);
    if (!emailReady()) return json({ ok: false, error: "email_off" });

    // Signed in with this same email: no confirmation needed.
    let userId: string | null = null;
    const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (jwt) {
      const { data } = await db.auth.getUser(jwt).catch(() => ({ data: { user: null } }));
      const u = data?.user;
      if (u && !u.is_anonymous && (u.email ?? "").toLowerCase() === email) userId = u.id;
    }

    const { data: live } = await db.from("permit_watches").select("id, permit_number, confirmed_at, created_at").eq("email", email).is("stopped_at", null);
    const same = (live ?? []).find((w) => w.permit_number === permit);
    if (same?.confirmed_at) return json({ ok: true, confirmed: true, already: true });
    // A guest who asked a moment ago: don't send the same email twice.
    if (same && !userId && Date.now() - new Date(same.created_at).getTime() < 10 * 60e3) return json({ ok: true, confirmed: false, already: true });
    if (!same && (live ?? []).length >= MAX_LIVE) return json({ ok: false, error: "limit" });

    // Issued permits are in the open-data feeds; ones still in plan review are
    // only on the city's portal, so look there next.
    const found = street ? await ckanSql(SJ_FEEDS.map((f) => `SELECT "FOLDERRSN" FROM "${f}" WHERE "FOLDERNUMBER" = '${permit}'`).join(" UNION ") + " LIMIT 1").catch(() => []) : [];
    let folderRsn = found[0]?.FOLDERRSN ? String(found[0].FOLDERRSN) : null;
    if (!folderRsn || !street) {
      const hit = await findPermit(permit);
      if (!hit) return json({ ok: false, error: "not_found" });
      folderRsn = hit.folderRsn;
      if (!street) {
        if (!hit.street || !hit.zip) return json({ ok: false, error: "not_found" });
        street = hit.street.slice(0, 120);
        zip = hit.zip;
      }
      what ||= (hit.what ?? "").slice(0, 80);
    }
    what ||= "Your permit";
    const { folder, processes } = await permitRecord(folderRsn);
    const snapshot = snapshotOf(folder, processes);
    if (snapshot.finaled) return json({ ok: false, error: "finaled" });

    const now = new Date();
    const row = { email, user_id: userId, permit_number: permit, folder_rsn: folderRsn, what, street, zip, snapshot, confirmed_at: userId ? now.toISOString() : null, last_checked_at: now.toISOString() };
    const saved = same
      ? await db.from("permit_watches").update(row).eq("id", same.id).select("token").single()
      : await db.from("permit_watches").insert(row).select("token").single();
    if (saved.error || !saved.data) throw saved.error ?? new Error("not saved");

    const app = appUrl();
    const link = (k: "confirm" | "stop") => `${app}/watch?${k}=${saved.data.token}`;
    const sent = await sendEmail(
      email,
      firstEmail({ what, street, permit }, snapshot, now, {
        confirm: userId ? null : link("confirm"),
        stop: link("stop"),
        house: `${app}/house?${new URLSearchParams({ street, zip })}`,
        city: cityPage(folderRsn),
      }),
    );
    if (sent) await db.from("permit_watches").update({ emails_sent: 1 }).eq("token", saved.data.token);
    return json({ ok: sent, confirmed: !!userId, street, what, issued: !!snapshot.issued, error: sent ? undefined : "email_failed" });
  } catch (e) {
    console.error("watch-permit", e);
    return json({ ok: false, error: "unavailable" });
  }
});
