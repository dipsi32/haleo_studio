// "Request quotes from these 3": one sheet, already written. Their timing in
// one tap, an optional line in their words, and the home's record if they
// want it mentioned. Then a text, an email or a copy to each contractor,
// from their own phone, so replies come straight to them. Optional: sharpen
// it with photos (the brief, ~60s), with these three carried through.
// Afterwards: a summary they can share with a partner in one tap.
import { useEffect, useMemo, useState } from "react";
import { Bell, Check, Copy, ExternalLink, Mail, MessageSquare, Search, Share2, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/analytics";
import { copyText } from "@/lib/copyText";
import { findContactHref, nextSend, reachFor, requestMessage, requestSubject, saveRequest, shareRequest, TIMING, type Picked, type SavedRequest, type Timing, type Via } from "@/lib/quoteRequest";
import DetailSheet from "@/components/house/DetailSheet";

type Contact = { id: string; phone: string | null; email: string | null };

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

export default function QuoteRequest({ open, onOpenChange, homeKey, picked, job, street, zip, record, onSharpen, onSent, listFor }: Props) {
  const [timing, setTiming] = useState<Timing | null>(null);
  const [note, setNote] = useState("");
  const [withRecord, setWithRecord] = useState(true);
  const [contacts, setContacts] = useState<Record<string, Contact>>({});
  const [sent, setSent] = useState<Record<string, Via>>({});
  // Sending from inside Haleo is coming; who wants it is worth knowing.
  const [wantsInApp, setWantsInApp] = useState(() => {
    try {
      return localStorage.getItem("haleo:wants-inapp-messaging") === "1";
    } catch {
      return false;
    }
  });
  const [peek, setPeek] = useState(false);

  // Their phone and email from the city's licensing records, when we have them.
  const ids = picked.map((p) => p.id).join(",");
  useEffect(() => {
    if (!open || !ids) return;
    track("quote_request_opened", { count: picked.length, job });
    supabase
      .from("contractors")
      .select("id, phone, email")
      .in("id", ids.split(","))
      .then(({ data }) => setContacts(Object.fromEntries(((data ?? []) as Contact[]).map((c) => [c.id, c]))));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, ids]);

  const origin = typeof window !== "undefined" ? window.location.origin : "https://haleo.studio";
  const messageFor = (name: string, id?: string) =>
    requestMessage({ contractorName: name, job, street, zip, timing, note, record: withRecord ? record : null, profileUrl: id ? `${origin}/contractors/${id}` : null, list: listFor?.(id).lines, also: listFor?.(id).also });
  const subject = requestSubject(job, street);
  const preview = useMemo(() => messageFor(picked[0]?.name ?? "there", picked[0]?.id), [picked, job, street, zip, timing, note, withRecord, record, listFor]); // eslint-disable-line react-hooks/exhaustive-deps

  const mark = (p: Picked, via: Via) => {
    const next = { ...sent, [p.id]: via };
    setSent(next);
    track("quote_request_sent", { via, timing, has_note: !!note.trim(), with_record: withRecord && !!record });
    const r: SavedRequest = { job, sent: picked.filter((x) => next[x.id]), at: new Date().toISOString() };
    saveRequest(homeKey, r);
    onSent(r);
  };
  const doneCount = Object.keys(sent).length;
  // The one button: whoever's next, the easiest way to reach them.
  const step = nextSend(picked, sent, contacts);
  const stepBody = step ? messageFor(step.person.name, step.person.id) : "";
  const stepReach = step ? reachFor(contacts[step.person.id] ?? {}, stepBody, subject) : null;
  const first = (name: string) => (name.split(/\s+/).length <= 3 && !/\b(inc|llc|construction|builders?|roofing|homes?|group)\b/i.test(name) ? name.split(/\s+/)[0] : name);

  return (
    <DetailSheet
      open={open}
      onOpenChange={onOpenChange}
      title={
        <>
          Your request, <span className="italic">already written</span>
        </>
      }
      sub="One tap per contractor, from your phone. Their replies come straight to you."
    >
      <div className="space-y-5">
        <div>
          <p className="text-[14px] font-semibold">When are you hoping to start?</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {TIMING.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={timing === t.id}
                onClick={() => setTiming(timing === t.id ? null : t.id)}
                className={`min-h-[40px] rounded-full border px-3.5 text-[14px] transition-smooth ${timing === t.id ? "border-foreground bg-foreground text-background" : "border-border bg-background hover:border-foreground/40"}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="qr-note" className="text-[14px] font-semibold">
            Anything they should know? <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <textarea
            id="qr-note"
            value={note}
            onChange={(e) => setNote(e.target.value.slice(0, 400))}
            rows={2}
            placeholder="e.g. Galley kitchen, we'd like to open the wall to the dining room."
            className="mt-2 w-full resize-none rounded-xl border border-border bg-background px-3.5 py-2.5 text-[15px] outline-none focus:border-foreground/40"
          />
        </div>

        {record && (
          <label className="flex cursor-pointer items-start gap-2.5 text-[14px] leading-snug">
            <input type="checkbox" checked={withRecord} onChange={(e) => setWithRecord(e.target.checked)} className="mt-0.5 h-4 w-4 accent-foreground" />
            <span>
              Mention what's on my home's record
              <span className="mt-0.5 block text-[14px] text-muted-foreground">{record.charAt(0).toUpperCase() + record.slice(1)}</span>
            </span>
          </label>
        )}

        <button type="button" onClick={() => setPeek((x) => !x)} className="text-[14px] font-semibold underline underline-offset-4">
          {peek ? "Hide the message" : "See the message"}
        </button>
        {peek && <pre className="whitespace-pre-wrap rounded-xl bg-secondary/60 p-3.5 font-sans text-[14px] leading-relaxed">{preview}</pre>}

        {/* One button, one person at a time: tap, send, come back for the next. */}
        {step && stepReach && (
          <div className="sticky bottom-0 z-10 -mx-1 rounded-2xl bg-card px-1 pb-1 pt-2">
            <div className="mb-2 flex items-center justify-between text-[14px] text-muted-foreground">
              <span>
                {step.index} of {step.total}
              </span>
              <span className="flex gap-1" aria-hidden>
                {picked.map((p) => (
                  <span key={p.id} className={`h-1.5 w-6 rounded-full ${sent[p.id] ? "bg-sage" : p.id === step.person.id ? "bg-foreground" : "bg-border"}`} />
                ))}
              </span>
            </div>
            {step.via === "sms" ? (
              <a href={stepReach.sms!} onClick={() => mark(step.person, "sms")} className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-foreground px-5 text-[16px] font-semibold text-background shadow-lift">
                <MessageSquare className="h-5 w-5" /> Text {first(step.person.name)}
              </a>
            ) : step.via === "email" ? (
              <a href={stepReach.mail!} onClick={() => mark(step.person, "email")} className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-foreground px-5 text-[16px] font-semibold text-background shadow-lift">
                <Mail className="h-5 w-5" /> Email {first(step.person.name)}
              </a>
            ) : (
              <a
                href={findContactHref(step.person.name)}
                target="_blank"
                rel="noreferrer"
                onClick={() => {
                  copyText(stepBody);
                  track("quote_request_find_contact", {});
                  mark(step.person, "copy");
                }}
                className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-foreground px-5 text-[16px] font-semibold text-background shadow-lift"
              >
                <Search className="h-5 w-5" /> Copy & find {first(step.person.name)}'s contact
              </a>
            )}
            <p className="mt-2 text-center text-[12px] text-muted-foreground">
              {step.via === "sms"
                ? "Opens Messages with the request ready. Tap send, then come back for the next."
                : step.via === "email"
                  ? "Opens your email with the request ready. Send it, then come back for the next."
                  : "No phone or email on file yet. We copy the message and open a search, so you can paste it to them."}
            </p>
          </div>
        )}

        {/* Who's getting it: status, and a way to send anyone again. */}
        <ul className="divide-y divide-border rounded-2xl border border-border">
          {picked.map((p) => {
            const body = messageFor(p.name, p.id);
            const reach = reachFor(contacts[p.id] ?? {}, body, subject);
            const done = sent[p.id];
            return (
              <li key={p.id} className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                <span className="flex min-w-0 items-center gap-2">
                  {done ? <Check className="h-4 w-4 shrink-0 text-sage" /> : <span className="h-4 w-4 shrink-0 rounded-full border border-border" />}
                  <span className="truncate text-[14px]">{p.name}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1">
                  {reach.sms && (
                    <a href={reach.sms} onClick={() => mark(p, "sms")} aria-label={`Text ${p.name}`} className="grid h-9 w-9 place-items-center rounded-full hover:bg-secondary">
                      <MessageSquare className="h-4 w-4" />
                    </a>
                  )}
                  {reach.mail && (
                    <a href={reach.mail} onClick={() => mark(p, "email")} aria-label={`Email ${p.name}`} className="grid h-9 w-9 place-items-center rounded-full hover:bg-secondary">
                      <Mail className="h-4 w-4" />
                    </a>
                  )}
                  <button type="button" onClick={() => copyText(body) && mark(p, "copy")} aria-label={`Copy the message for ${p.name}`} className="grid h-9 w-9 place-items-center rounded-full hover:bg-secondary">
                    <Copy className="h-4 w-4" />
                  </button>
                  {!reach.sms && !reach.mail && (
                    <a href={findContactHref(p.name)} target="_blank" rel="noreferrer" aria-label={`Find ${p.name}'s contact`} className="grid h-9 w-9 place-items-center rounded-full hover:bg-secondary">
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </span>
              </li>
            );
          })}
        </ul>

        {doneCount > 0 && !step && (
          <div className="rounded-2xl bg-sage-soft p-4">
            <p className="text-[15px] font-semibold">That&apos;s all {picked.length}. Replies come straight to you.</p>
            <button type="button" onClick={() => shareRequest(job, street, picked.filter((x) => sent[x.id]))} className="mt-2 inline-flex min-h-[40px] items-center gap-1.5 text-[14px] font-semibold underline underline-offset-4">
              <Share2 className="h-4 w-4" /> Share who you asked with your partner
            </button>
          </div>
        )}

        {doneCount === 0 && (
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
              <span className="mt-0.5 block text-[14px] text-muted-foreground">Haleo reads them and writes a short brief, so they quote real numbers instead of "we need to come look". These {picked.length} stay picked.</span>
            </span>
          </button>
        )}

        {/* Coming soon: sending and replies inside Haleo. */}
        <div className="flex items-start gap-3 rounded-2xl bg-secondary/60 p-4">
          <Bell className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0">
            <p className="text-[14px] font-semibold">Coming soon: send from Haleo</p>
            <p className="mt-0.5 text-[14px] text-muted-foreground">One tap to all of them, with every reply and quote kept here.</p>
            {wantsInApp ? (
              <p className="mt-2 inline-flex items-center gap-1.5 text-[14px] font-semibold text-sage">
                <Check className="h-3.5 w-3.5" /> We'll tell you when it's ready
              </p>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setWantsInApp(true);
                  track("inapp_messaging_interest", { from: "quote_request" });
                  try {
                    localStorage.setItem("haleo:wants-inapp-messaging", "1");
                  } catch {
                    /* fine */
                  }
                }}
                className="mt-2 text-[14px] font-semibold underline underline-offset-4"
              >
                Tell me when it's ready
              </button>
            )}
          </div>
        </div>
      </div>
    </DetailSheet>
  );
}
