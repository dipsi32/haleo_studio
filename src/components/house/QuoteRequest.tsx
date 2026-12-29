// Asking contractors for a quote: one sheet, three parts, top to bottom.
//   1. The work: what they're being asked about, in a glance.
//   2. Your note: the message, already written, theirs to change. Each
//      contractor gets it with their own name, their part of the list and
//      their record link (lib/quoteRequest personalize).
//   3. Send it: from Haleo is coming (tapping it tells us who wants it);
//      for now, each contractor's number from the license record, with a
//      text or a copy of the note, from the homeowner's own phone.
// Replies come straight to them. Haleo never says "sent" for them.
import { useEffect, useState } from "react";
import { Bell, Check, Copy, ExternalLink, Mail, MessageSquare, Phone, RotateCcw, Share2, Sparkles } from "lucide-react";
import { loadContacts, type Contact } from "@/lib/contractorContacts";
import { track } from "@/lib/analytics";
import { copyText } from "@/lib/copyText";
import { useDesk } from "@/lib/useHomeDesk";
import { findContactHref, personalize, prettyPhone, reachFor, recordLine, requestMessage, withoutLink, requestSubject, saveRequest, shareRequest, swapLine, TIMING, type Picked, type SavedRequest, type Timing, type Via } from "@/lib/quoteRequest";
import DetailSheet from "@/components/house/DetailSheet";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Where this home's request is remembered (lib/billing homeKey). */
  homeKey: string;
  picked: Picked[];
  /** "kitchen remodel" */
  job: string | null;
  street: string | null;
  zip: string;
  /** What's on the home's record worth telling a contractor, or null. */
  record: string | null;
  onSharpen: () => void;
  onSent: (r: SavedRequest) => void;
  /** Several jobs at once (the home history's job list): each contractor's part, one line each, and what else is happening. */
  listFor?: (id: string | undefined) => { lines: string[]; also: string | null };
};

const INAPP = "haleo:wants-inapp-messaging";
const TIMING_LINES = TIMING.map((t) => t.line);

export default function QuoteRequest({ open, onOpenChange, homeKey, picked, job, street, zip, record, onSharpen, onSent, listFor }: Props) {
  const desk = useDesk();
  const [timing, setTiming] = useState<Timing | null>(null);
  const [withRecord, setWithRecord] = useState(true);
  // Null until they type: then their words are the note, and we only swap names and lists.
  const [draft, setDraft] = useState<string | null>(null);
  const [contacts, setContacts] = useState<Record<string, Contact>>({});
  const [loaded, setLoaded] = useState(false);
  const [sent, setSent] = useState<Record<string, Via>>({});
  const [wantsInApp, setWantsInApp] = useState(() => {
    try {
      return localStorage.getItem(INAPP) === "1";
    } catch {
      return false;
    }
  });

  // Their phone and email: their Haleo profile, else their state license.
  const ids = picked.map((p) => p.id).join(",");
  useEffect(() => {
    if (!open || !ids) return;
    track("quote_request_opened", { count: picked.length, job });
    setLoaded(false);
    loadContacts(ids.split(","))
      .then(setContacts)
      .finally(() => setLoaded(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, ids]);

  const origin = typeof window !== "undefined" ? window.location.origin : "https://haleo.studio";
  const fresh = (name: string, id?: string) =>
    requestMessage({ contractorName: name, job, street, zip, timing, note: "", record: withRecord ? record : null, profileUrl: id ? `${origin}/contractors/${id}` : null, list: listFor?.(id).lines, also: listFor?.(id).also });
  const messageFor = (p: Picked) => (draft === null ? fresh(p.name, p.id) : personalize(draft, fresh(p.name, p.id)));
  const subject = requestSubject(job, street);
  const lead = picked[0];
  const note = draft ?? (lead ? withoutLink(fresh(lead.name, lead.id)) : "");

  const chooseTiming = (t: Timing | null) => {
    setTiming(t);
    if (draft !== null) setDraft(swapLine(draft, TIMING_LINES, TIMING.find((x) => x.id === t)?.line ?? null));
  };
  const chooseRecord = (on: boolean) => {
    setWithRecord(on);
    if (draft !== null && record) setDraft(swapLine(draft, [recordLine(record)], on ? recordLine(record) : null));
  };

  const mark = (p: Picked, via: Via) => {
    const next = { ...sent, [p.id]: via };
    setSent(next);
    track("quote_request_sent", { via, timing, has_note: draft !== null, with_record: withRecord && !!record });
    const r: SavedRequest = { job, sent: picked.filter((x) => next[x.id]), at: new Date().toISOString() };
    saveRequest(homeKey, r);
    // On the history page, kept with their account too: "You asked Acme Builders about a reroof".
    desk?.log({ kind: "asked", job, who: r.sent });
    onSent(r);
  };
  const wantIt = () => {
    if (!wantsInApp) track("inapp_messaging_interest", { from: "quote_request", count: picked.length });
    setWantsInApp(true);
    try {
      localStorage.setItem(INAPP, "1");
    } catch {
      /* fine */
    }
  };

  const doneCount = picked.filter((p) => sent[p.id]).length;
  const work = listFor ? listFor(undefined).lines : null;
  const many = picked.length > 1;

  return (
    <DetailSheet
      open={open}
      onOpenChange={onOpenChange}
      title={
        <>
          Ask {many ? `${picked.length} contractors` : (lead?.name ?? "them")} <span className="italic text-muted-foreground">for a quote</span>
        </>
      }
      sub="Here's what they'll get. Change anything you like."
    >
      <div className="space-y-6 pb-2">
        {/* 1. The work */}
        <section className="rounded-2xl border border-border bg-card p-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent">The work</p>
          {work && work.length ? (
            <ul className="mt-2 space-y-1.5">
              {work.map((l) => (
                <li key={l} className="flex gap-2 text-[15px] leading-snug">
                  <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-foreground/60" aria-hidden />
                  {l}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 text-[16px] font-semibold">{job ? job.charAt(0).toUpperCase() + job.slice(1) : "Your project"}</p>
          )}
          <p className="mt-2 text-[13px] text-muted-foreground">
            At your home on {street ?? "your street"}, {zip}. They see your street, not your house number.
            {work && work.length > 1 && many ? " Each contractor is asked about the part their permits cover." : ""}
          </p>
          <div className="mt-3 border-t border-border pt-3">
            <p className="text-[13px] font-semibold">
              When are you hoping to start? <span className="font-normal text-muted-foreground">(optional)</span>
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {TIMING.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={timing === t.id}
                  onClick={() => chooseTiming(timing === t.id ? null : t.id)}
                  className={`min-h-[36px] rounded-full border px-3 text-[13px] transition-smooth ${timing === t.id ? "border-foreground bg-foreground text-background" : "border-border bg-background hover:border-foreground/40"}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 2. Your note */}
        <section>
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="qr-note" className="text-[15px] font-semibold">
              Your note
            </label>
            {draft !== null ? (
              <button type="button" onClick={() => setDraft(null)} className="inline-flex items-center gap-1 text-[13px] text-muted-foreground underline underline-offset-4">
                <RotateCcw className="h-3 w-3" /> Start over
              </button>
            ) : (
              <span className="text-[13px] text-muted-foreground">Written for you. Tap to edit.</span>
            )}
          </div>
          <textarea
            id="qr-note"
            value={note}
            onChange={(e) => setDraft(e.target.value.slice(0, 2400))}
            rows={9}
            className="mt-2 w-full resize-y rounded-2xl border border-border bg-background px-4 py-3 text-[14px] leading-relaxed outline-none focus:border-foreground/40"
          />
          <p className="mt-1.5 text-[12px] text-muted-foreground">{many ? "Each contractor gets it with their own name and their Haleo record link." : "It ends with their Haleo record link, so they know where you found them."}</p>
          {record && (
            <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-[14px] leading-snug">
              <input type="checkbox" checked={withRecord} onChange={(e) => chooseRecord(e.target.checked)} className="mt-0.5 h-4 w-4 accent-foreground" />
              <span>
                Mention what's on my home's record
                <span className="mt-0.5 block text-[13px] text-muted-foreground">{record.charAt(0).toUpperCase() + record.slice(1)}</span>
              </span>
            </label>
          )}
        </section>

        {/* 3. Send it: from Haleo soon; for now, yourself. */}
        <section>
          <button
            type="button"
            onClick={wantIt}
            aria-describedby="qr-soon"
            className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-foreground/30 bg-secondary/50 px-5 text-[16px] font-semibold text-foreground/70"
          >
            <Bell className="h-4 w-4" /> Send {many ? `to all ${picked.length}` : ""} from Haleo
            <span className="rounded-full bg-foreground/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em]">Coming soon</span>
          </button>
          <p id="qr-soon" className="mt-2 text-center text-[13px] text-muted-foreground" role="status">
            {wantsInApp ? (
              <span className="inline-flex items-center gap-1 font-semibold text-sage">
                <Check className="h-3.5 w-3.5" /> Noted. We'll tell you when it's ready.
              </span>
            ) : (
              "One tap to all of them, with every reply kept in one place. Tap to hear when it's ready."
            )}
          </p>

          <h3 className="mt-6 text-[15px] font-semibold">For now, reach them yourself</h3>
          <p className="mt-0.5 text-[13px] text-muted-foreground">From your own phone, one at a time, so replies come straight to you.</p>
          <ul className="mt-3 space-y-2.5">
            {picked.map((p) => {
              const c = contacts[p.id] ?? { id: p.id, phone: null, email: null, phoneFrom: null };
              const body = messageFor(p);
              const reach = reachFor(c, body, subject);
              const phone = prettyPhone(c.phone);
              const part = listFor && work && work.length > 1 ? listFor(p.id).lines : null;
              const done = sent[p.id];
              return (
                <li key={p.id} className={`rounded-2xl border p-3.5 ${done ? "border-sage/40 bg-sage-soft/40" : "border-border bg-card"}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-[15px] font-semibold">
                        {done && <Check className="h-4 w-4 shrink-0 text-sage" aria-label="Done" />}
                        <span className="truncate">{p.name}</span>
                      </p>
                      {part && part.length < work!.length && <p className="mt-0.5 text-[12px] text-muted-foreground">Asked about {part.length} of your {work!.length}</p>}
                      <p className="mt-1 text-[14px]">
                        {phone ? (
                          <a href={`tel:+1${phone.replace(/\D/g, "")}`} className="inline-flex items-center gap-1.5 tabular-nums underline-offset-4 hover:underline">
                            <Phone className="h-3.5 w-3.5 text-muted-foreground" /> {phone}
                          </a>
                        ) : (
                          <span className="text-muted-foreground">{loaded ? "No phone on file for them yet" : "Looking up their number…"}</span>
                        )}
                      </p>
                      {phone && <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">{c.phoneFrom === "license" ? "From their state license" : "From their Haleo profile"}</p>}
                    </div>
                    {done && <span className="shrink-0 text-[12px] font-semibold text-sage">{done === "copy" ? "Copied" : done === "sms" ? "Texted" : "Emailed"}</span>}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {reach.sms && (
                      <a href={reach.sms} onClick={() => mark(p, "sms")} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-foreground px-4 text-[14px] font-semibold text-background">
                        <MessageSquare className="h-4 w-4" /> Text the note
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => copyText(body) && mark(p, "copy")}
                      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold ${reach.sms ? "border border-border bg-background" : "bg-foreground text-background"}`}
                    >
                      <Copy className="h-4 w-4" /> Copy the note
                    </button>
                    {reach.mail && (
                      <a href={reach.mail} onClick={() => mark(p, "email")} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-border bg-background px-4 text-[14px] font-semibold">
                        <Mail className="h-4 w-4" /> Email
                      </a>
                    )}
                    {loaded && !reach.sms && !reach.mail && (
                      <a
                        href={findContactHref(p.name)}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => track("quote_request_find_contact", {})}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-border bg-background px-4 text-[14px] font-semibold"
                      >
                        Look them up <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {doneCount === picked.length && doneCount > 0 && (
          <div className="rounded-2xl bg-sage-soft p-4">
            <p className="text-[15px] font-semibold">{many ? `That's all ${picked.length}.` : "Done."} Replies come straight to you.</p>
            <button type="button" onClick={() => shareRequest(job, street, picked.filter((x) => sent[x.id]))} className="mt-2 inline-flex min-h-[40px] items-center gap-1.5 text-[14px] font-semibold underline underline-offset-4">
              <Share2 className="h-4 w-4" /> Share who you asked with your partner
            </button>
          </div>
        )}

        {doneCount === 0 && !listFor && (
          <button
            type="button"
            onClick={() => {
              track("quote_request_sharpen", { count: picked.length, job });
              onSharpen();
            }}
            className="flex w-full items-start gap-3 rounded-2xl border border-dashed border-border p-4 text-left transition-smooth hover:border-foreground/40"
          >
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <span>
              <span className="block text-[14px] font-semibold">Want sharper quotes? Add photos first (optional, about a minute)</span>
              <span className="mt-0.5 block text-[13px] text-muted-foreground">Haleo reads them and writes a short brief, so they quote real numbers instead of "we need to come look". These {picked.length} stay picked.</span>
            </span>
          </button>
        )}
      </div>
    </DetailSheet>
  );
}
