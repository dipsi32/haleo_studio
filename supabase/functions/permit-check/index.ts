// permit-check: "Check on a permit you applied for" (/permit-check, $19).
//
//   { permit: "2026-123456-RS" }
//   → { ok, permit, folderRsn, street, zip, what, preview, paid, check? }
//
// Reads the permit's record live on the city's portal (findPermit,
// permitRecord), so a permit still in plan review works from the day it's
// filed. Everyone gets the preview: where it stands in one line and whose move
// it is. The full read (every step, the reviewer, what to do next, a message
// written for them) only for an account that bought this permit's check
// (permit_checks, written by stripe-webhook) or an admin. No JWT required: a
// guest can look before signing in; the token, when sent, is checked here.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { permitCheck, preview } from "../_shared/permitCheck.ts";
import { snapshotOf } from "../_shared/permitWatch.ts";
import { cityPage, findPermit, permitRecord } from "../_shared/sjPortal.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const PERMIT = /^\d{4}-\d{3,7}-[A-Z]{2}$/;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const body = await req.json().catch(() => ({}));
    const permit = String(body.permit ?? "").trim().toUpperCase();
    if (!PERMIT.test(permit)) return json({ ok: false, error: "permit" }, 400);

    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    // Who's asking, if anyone: a real account can have bought this check.
    let paid = false;
    const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (jwt) {
      const { data } = await db.auth.getUser(jwt).catch(() => ({ data: { user: null } }));
      const u = data?.user;
      if (u && !u.is_anonymous) {
        const [{ data: bought }, { data: admin }] = await Promise.all([
          db.from("permit_checks").select("id").eq("user_id", u.id).eq("permit_number", permit).maybeSingle(),
          db.rpc("has_role", { _user_id: u.id, _role: "admin" }),
        ]);
        paid = !!bought || admin === true;
      }
    }

    const hit = await findPermit(permit);
    if (!hit) return json({ ok: false, error: "not_found" });
    const { folder, processes } = await permitRecord(hit.folderRsn);
    const snap = snapshotOf(folder, processes);
    const now = new Date();
    const street = hit.street ?? "";
    return json({
      ok: true,
      permit,
      folderRsn: hit.folderRsn,
      street,
      zip: hit.zip,
      what: hit.what,
      city: cityPage(hit.folderRsn),
      preview: preview(snap, now),
      steps: snap.steps.length,
      paid,
      check: paid ? permitCheck(snap, now, { permit, street: street || "the house" }) : undefined,
    });
  } catch (e) {
    console.error("permit-check", e);
    return json({ ok: false, error: "unavailable" });
  }
});
