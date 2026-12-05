// /admin/reach-out: the Stage 1 concierge queue (docs/concierge.md).
// Every brief a homeowner sends lands here (concierge-notify opens it). For
// each contractor: how to reach them, the first message ready to copy, and
// where they stand. For each request: the update for the homeowner, the
// payment message once a visit is booked, and "Paid". On top, the scorecard.
// Admins only (route and RLS). Nothing here sends anything: a person does.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, Check, Copy, Globe, Mail, Phone, RefreshCw } from "lucide-react";
import Logo from "@/components/Logo";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { CONCIERGE, contractorScript, homeownerUpdate, paymentMessage, scorecard, STAGES, waited, type Stage } from "../../supabase/functions/_shared/concierge";

type Contact = {
  sendId: string;
  contractorId: string;
  name: string;
  stage: Stage;
  note: string;
  phone: string | null;
  email: string | null;
  website: string | null;
  license: string | null;
  slug: string | null;
};
type Request = {
  id: string;
  createdAt: string;
  project: string;
  neighborhood: string;
  street: string | null;
  zip: string | null;
  homeowner: string | null;
  email: string | null;
  phone: string | null;
  visitTimes: string[];
  paidAt: string | null;
  closedAt: string | null;
  note: string;
  contacts: Contact[];
};

// Tables newer than the generated types: read them untyped, shape them here.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as unknown as { from: (t: string) => any };
// The Stripe payment link for the fee: pasted once on this page, kept in this browser.
const PAY_KEY = "haleo.concierge.payLink";
const readPayLink = () => {
  try {
    return localStorage.getItem(PAY_KEY) ?? "";
  } catch {
    return "";
  }
};
const origin = typeof window !== "undefined" ? window.location.origin : "";
/** "Willow St, San Jose" → "Willow St": the street name only, never a number. */
const streetName = (neighborhood: string) => neighborhood.split(",")[0]?.trim() || null;

async function load(): Promise<Request[]> {
  const { data: reqs, error } = await db.from("concierge_requests").select("batch_id, street, zip, paid_at, closed_at, note").order("notified_at", { ascending: false }).limit(200);
  if (error) throw error;
  const ids = (reqs ?? []).map((r: { batch_id: string }) => r.batch_id);
  if (!ids.length) return [];
  const [{ data: batches }, { data: sends }] = await Promise.all([
    supabase.from("outreach_batches").select("id, created_at, neighborhood, homeowner_name, homeowner_email, brief_snapshot").in("id", ids),
    supabase.from("outreach_sends").select("id, batch_id, contractor_id, contractor_name, contractor_email").in("batch_id", ids),
  ]);
  const sendIds = (sends ?? []).map((s) => s.id);
  const contractorIds = Array.from(new Set((sends ?? []).map((s) => s.contractor_id)));
  const [{ data: contacts }, { data: crews }] = await Promise.all([
    sendIds.length ? db.from("concierge_contacts").select("send_id, stage, note").in("send_id", sendIds) : Promise.resolve({ data: [] }),
    contractorIds.length ? supabase.from("contractors").select("id, phone, email, website, license_number, slug").in("id", contractorIds) : Promise.resolve({ data: [] }),
  ]);
  const contactOf = new Map<string, { stage: Stage; note: string | null }>(((contacts ?? []) as { send_id: string; stage: Stage; note: string | null }[]).map((c) => [c.send_id, c]));
  const crewOf = new Map((crews ?? []).map((c) => [c.id, c]));
  const batchOf = new Map((batches ?? []).map((b) => [b.id, b]));

  return (reqs as { batch_id: string; street: string | null; zip: string | null; paid_at: string | null; closed_at: string | null; note: string | null }[])
    .map((r) => {
      const b = batchOf.get(r.batch_id);
      if (!b) return null;
      const snap = (b.brief_snapshot ?? {}) as Record<string, unknown>;
      return {
        id: r.batch_id,
        createdAt: b.created_at,
        project: String(snap.projectType ?? snap.project_type ?? "Home project"),
        neighborhood: b.neighborhood ?? "San José",
        street: r.street,
        zip: r.zip,
        homeowner: b.homeowner_name,
        email: b.homeowner_email,
        phone: typeof snap.homeowner_phone === "string" ? snap.homeowner_phone : null,
        visitTimes: Array.isArray(snap.visit_times) ? (snap.visit_times as string[]) : [],
        paidAt: r.paid_at,
        closedAt: r.closed_at,
        note: r.note ?? "",
        contacts: (sends ?? [])
          .filter((s) => s.batch_id === r.batch_id)
          .map((s) => {
            const c = crewOf.get(s.contractor_id);
            const k = contactOf.get(s.id);
            return {
              sendId: s.id,
              contractorId: s.contractor_id,
              name: s.contractor_name ?? "Contractor",
              stage: k?.stage ?? "to_contact",
              note: k?.note ?? "",
              phone: c?.phone ?? null,
              email: s.contractor_email ?? c?.email ?? null,
              website: c?.website ?? null,
              license: c?.license_number ?? null,
              slug: c?.slug ?? null,
            };
          }),
      } satisfies Request;
    })
    .filter((x): x is Request => !!x);
}

const copy = async (text: string, what: string) => {
  try {
    await navigator.clipboard.writeText(text);
    toast({ title: `${what} copied` });
  } catch {
    toast({ title: "Couldn't copy", description: text.slice(0, 120), variant: "destructive" });
  }
};

export default function AdminReachOut() {
  const [params] = useSearchParams();
  const focus = params.get("request");
  const [rows, setRows] = useState<Request[] | null>(null);
  const [show, setShow] = useState<"open" | "all">("open");
  const [payLink, setPayLink] = useState(readPayLink);
  const savePayLink = (v: string) => {
    setPayLink(v);
    try {
      localStorage.setItem(PAY_KEY, v);
    } catch {
      /* fine: it just won't be remembered */
    }
  };

  const refresh = useCallback(async () => {
    try {
      setRows(await load());
    } catch (e) {
      toast({ title: "Couldn't load the queue", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
      setRows([]);
    }
  }, []);
  useEffect(() => {
    refresh();
  }, [refresh]);

  const setStage = async (r: Request, c: Contact, stage: Stage) => {
    const now = new Date().toISOString();
    const { error } = await db
      .from("concierge_contacts")
      .upsert({ send_id: c.sendId, stage, updated_at: now, ...(stage !== "to_contact" ? { contacted_at: now } : {}) }, { onConflict: "send_id" });
    if (error) return toast({ title: "Not saved", description: error.message, variant: "destructive" });
    setRows((all) => all?.map((x) => (x.id === r.id ? { ...x, contacts: x.contacts.map((y) => (y.sendId === c.sendId ? { ...y, stage } : y)) } : x)) ?? null);
  };
  const setContactNote = async (c: Contact, note: string) => {
    if (note === c.note) return;
    const { error } = await db.from("concierge_contacts").upsert({ send_id: c.sendId, stage: c.stage, note, updated_at: new Date().toISOString() }, { onConflict: "send_id" });
    if (error) toast({ title: "Note not saved", description: error.message, variant: "destructive" });
    else setRows((all) => all?.map((x) => ({ ...x, contacts: x.contacts.map((y) => (y.sendId === c.sendId ? { ...y, note } : y)) })) ?? null);
  };
  const setRequest = async (r: Request, patch: { paid_at?: string | null; closed_at?: string | null; note?: string }) => {
    const { error } = await db.from("concierge_requests").update({ ...patch, updated_at: new Date().toISOString() }).eq("batch_id", r.id);
    if (error) return toast({ title: "Not saved", description: error.message, variant: "destructive" });
    setRows(
      (all) =>
        all?.map((x) =>
          x.id === r.id ? { ...x, ...(patch.paid_at !== undefined ? { paidAt: patch.paid_at } : {}), ...(patch.closed_at !== undefined ? { closedAt: patch.closed_at } : {}), ...(patch.note !== undefined ? { note: patch.note } : {}) } : x,
        ) ?? null,
    );
  };

  const score = useMemo(() => scorecard((rows ?? []).map((r) => ({ paid: !!r.paidAt, stages: r.contacts.map((c) => c.stage) }))), [rows]);
  const visible = (rows ?? []).filter((r) => show === "all" || !r.closedAt);
  const firstCall = (r: Request) => r.contacts.every((c) => c.stage === "to_contact");

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <Logo />
          <Link to="/admin" className="inline-flex items-center gap-1.5 text-[14px] text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> Admin
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 pb-20 pt-8">
        <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">Stage 1 · reach-out queue</p>
        <h1 className="mt-2 font-display text-[26px] font-semibold leading-tight tracking-[-0.02em]">
          Every request, every contractor. <span className="text-muted-foreground">You make the calls.</span>
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] text-muted-foreground">
          Promise to homeowners: first contact {CONCIERGE.within}. Fee {CONCIERGE.price}, only once a visit is booked. Playbook: docs/concierge.md.
        </p>

        {/* The scorecard: how far requests get. */}
        <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {[
            { k: "Requests", v: score.requests },
            { k: "Reached", v: score.reached },
            { k: "Interested", v: score.interested },
            { k: "Visit booked", v: score.visits },
            { k: "Paid", v: score.paid },
          ].map((x) => (
            <div key={x.k} className="rounded-2xl border border-border bg-card p-4">
              <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{x.k}</p>
              <p className="mt-1 font-display text-[26px] font-semibold tabular-nums">{x.v}</p>
            </div>
          ))}
        </div>

        <label className="mt-6 block max-w-xl">
          <span className="text-[14px] font-semibold">Your payment link for the {CONCIERGE.price} fee</span>
          <span className="block text-[14px] text-muted-foreground">Make one in Stripe: Payment Links → New. Paste it here once; the payment message uses it.</span>
          <input
            value={payLink}
            onChange={(e) => savePayLink(e.target.value)}
            placeholder="https://buy.stripe.com/…"
            className="mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 text-[14px] outline-none focus:border-foreground"
          />
        </label>

        <div className="mt-8 flex items-center justify-between gap-3">
          <div className="flex gap-1.5" role="group" aria-label="Which requests">
            {(["open", "all"] as const).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={show === k}
                onClick={() => setShow(k)}
                className={`min-h-[40px] rounded-full border px-4 text-[14px] ${show === k ? "border-foreground bg-foreground text-background" : "border-border bg-background hover:border-foreground/40"}`}
              >
                {k === "open" ? "Open" : "All"}
              </button>
            ))}
          </div>
          <button type="button" onClick={refresh} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-border px-4 text-[14px] hover:border-foreground/40">
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
        </div>

        {rows === null ? (
          <p className="mt-6 text-[15px] text-muted-foreground">Loading…</p>
        ) : !visible.length ? (
          <p className="mt-6 rounded-2xl border border-border bg-card p-5 text-[15px] text-muted-foreground">
            No {show === "open" ? "open " : ""}requests yet. When a homeowner taps "Request quotes now" on /find, it shows up here and you get an email.
          </p>
        ) : (
          <ul className="mt-4 space-y-4">
            {visible.map((r) => {
              const booked = r.contacts.find((c) => c.stage === "visit_booked");
              return (
                <li key={r.id} className={`rounded-2xl border bg-card p-4 sm:p-5 ${focus === r.id ? "border-foreground shadow-lift" : "border-border"}`}>
                  {/* The request */}
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[16px] font-semibold">
                        {r.project} · {r.neighborhood}
                      </p>
                      <p className="mt-0.5 text-[14px] text-muted-foreground">
                        {r.homeowner ?? "Homeowner"}
                        {r.street ? ` · ${r.street}${r.zip ? `, ${r.zip}` : ""}` : ""}
                        {r.visitTimes.length ? ` · visits: ${r.visitTimes.join(", ").toLowerCase()}` : ""}
                      </p>
                      <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[14px]">
                        {r.phone && (
                          <a href={`tel:${r.phone}`} className="inline-flex items-center gap-1 underline underline-offset-4">
                            <Phone className="h-3.5 w-3.5" /> {r.phone}
                          </a>
                        )}
                        {r.email && (
                          <a href={`mailto:${r.email}`} className="inline-flex items-center gap-1 underline underline-offset-4">
                            <Mail className="h-3.5 w-3.5" /> {r.email}
                          </a>
                        )}
                      </p>
                    </div>
                    <span className={`shrink-0 rounded-full px-3 py-1 text-[12px] font-semibold ${firstCall(r) && !r.closedAt ? "bg-destructive/10 text-destructive" : "bg-secondary text-muted-foreground"}`}>
                      {firstCall(r) && !r.closedAt ? `Waiting ${waited(r.createdAt)}` : `Sent ${waited(r.createdAt)} ago`}
                    </span>
                  </div>

                  {/* Each contractor */}
                  <ul className="mt-4 divide-y divide-border border-y border-border">
                    {r.contacts.map((c) => {
                      const claim = c.slug ? `${origin}/pro/${c.slug}/claim` : null;
                      const script = contractorScript({ project: r.project, street: streetName(r.neighborhood), zip: r.zip, visitTimes: r.visitTimes, link: claim });
                      return (
                        <li key={c.sendId} className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
                          <div className="min-w-0">
                            <p className="text-[15px] font-semibold">{c.name}</p>
                            <p className="mt-0.5 flex flex-wrap gap-x-4 gap-y-1 text-[14px] text-muted-foreground">
                              {c.phone ? (
                                <a href={`tel:${c.phone}`} className="inline-flex items-center gap-1 text-foreground underline underline-offset-4">
                                  <Phone className="h-3.5 w-3.5" /> {c.phone}
                                </a>
                              ) : (
                                <span>No phone on file: try their website or the state license record</span>
                              )}
                              {c.email && (
                                <a href={`mailto:${c.email}`} className="inline-flex items-center gap-1 underline underline-offset-4">
                                  <Mail className="h-3.5 w-3.5" /> {c.email}
                                </a>
                              )}
                              {c.website && (
                                <a href={/^https?:/i.test(c.website) ? c.website : `https://${c.website}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline underline-offset-4">
                                  <Globe className="h-3.5 w-3.5" /> Website
                                </a>
                              )}
                              {c.license && (
                                <a
                                  href={`https://www.cslb.ca.gov/OnlineServices/CheckLicenseII/LicenseDetail.aspx?LicNum=${encodeURIComponent(c.license)}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="underline underline-offset-4"
                                >
                                  License {c.license}
                                </a>
                              )}
                            </p>
                            <input
                              defaultValue={c.note}
                              onBlur={(e) => setContactNote(c, e.target.value.trim())}
                              placeholder="Note (what they said, when to try again)"
                              aria-label={`Note on ${c.name}`}
                              className="mt-2 h-10 w-full rounded-xl border border-border bg-background px-3 text-[14px] outline-none focus:border-foreground"
                            />
                          </div>
                          <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                            <select
                              value={c.stage}
                              onChange={(e) => setStage(r, c, e.target.value as Stage)}
                              aria-label={`Where ${c.name} stands`}
                              className="h-10 rounded-xl border border-border bg-background px-3 text-[14px] font-semibold"
                            >
                              {STAGES.map((s) => (
                                <option key={s.key} value={s.key}>
                                  {s.label}
                                </option>
                              ))}
                            </select>
                            <button type="button" onClick={() => copy(script, "First message")} className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border px-3 text-[14px] hover:border-foreground/40">
                              <Copy className="h-3.5 w-3.5" /> First message
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  {/* The homeowner side */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copy(homeownerUpdate({ name: r.homeowner, project: r.project, contacts: r.contacts.map((c) => ({ name: c.name, stage: c.stage })) }), "Update for the homeowner")}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border px-3 text-[14px] hover:border-foreground/40"
                    >
                      <Copy className="h-3.5 w-3.5" /> Update for homeowner
                    </button>
                    {booked && (
                      <button
                        type="button"
                        onClick={() => copy(paymentMessage({ name: r.homeowner, contractor: booked.name, link: payLink.trim() || null }), "Payment message")}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border px-3 text-[14px] hover:border-foreground/40"
                      >
                        <Copy className="h-3.5 w-3.5" /> Payment message{payLink.trim() ? "" : " (add your link above)"}
                      </button>
                    )}
                    <label className="inline-flex h-10 items-center gap-2 rounded-xl border border-border px-3 text-[14px]">
                      <input type="checkbox" checked={!!r.paidAt} onChange={(e) => setRequest(r, { paid_at: e.target.checked ? new Date().toISOString() : null })} />
                      Paid {CONCIERGE.price}
                    </label>
                    <button
                      type="button"
                      onClick={() => setRequest(r, { closed_at: r.closedAt ? null : new Date().toISOString() })}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border px-3 text-[14px] hover:border-foreground/40"
                    >
                      <Check className="h-3.5 w-3.5" /> {r.closedAt ? "Reopen" : "Close"}
                    </button>
                  </div>
                  <input
                    defaultValue={r.note}
                    onBlur={(e) => e.target.value.trim() !== r.note && setRequest(r, { note: e.target.value.trim() })}
                    placeholder="Note on this request (what they care about, who they hired)"
                    aria-label="Note on this request"
                    className="mt-2 h-10 w-full rounded-xl border border-border bg-background px-3 text-[14px] outline-none focus:border-foreground"
                  />
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}
