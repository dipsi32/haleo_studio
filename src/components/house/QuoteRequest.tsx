// "Request quotes from these 3": one sheet, already written. Their timing in
// one tap, an optional line in their words, and the home's record if they
// want it mentioned. Then a text, an email or a copy to each contractor,
// from their own phone, so replies come straight to them. Optional: sharpen
// it with photos (the brief, ~60s), with these three carried through.
// Afterwards: a summary they can share with a partner in one tap.
import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Mail, MessageSquare, Share2, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/analytics";
import { copyText } from "@/lib/copyText";
import { reachFor, requestMessage, requestSubject, saveRequest, shareRequest, TIMING, type Picked, type SavedRequest, type Timing } from "@/lib/quoteRequest";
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
};

export default function QuoteRequest({ open, onOpenChange, homeKey, picked, job, street, zip, record, onSharpen, onSent }: Props) {
  const [timing, setTiming] = useState<Timing | null>(null);
  const [note, setNote] = useState("");
  const [withRecord, setWithRecord] = useState(true);
  const [contacts, setContacts] = useState<Record<string, Contact>>({});
  const [sent, setSent] = useState<Record<string, "sms" | "email" | "copy">>({});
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

  const messageFor = (name: string) => requestMessage({ contractorName: name, job, street, zip, timing, note, record: withRecord ? record : null });
  const subject = requestSubject(job, street);
  const preview = useMemo(() => messageFor(picked[0]?.name ?? "there"), [picked, job, street, zip, timing, note, withRecord, record]); // eslint-disable-line react-hooks/exhaustive-deps

  const mark = (p: Picked, via: "sms" | "email" | "copy") => {
    const next = { ...sent, [p.id]: via };
    setSent(next);
    track("quote_request_sent", { via, timing, has_note: !!note.trim(), with_record: withRecord && !!record });
    const r: SavedRequest = { job, sent: picked.filter((x) => next[x.id]), at: new Date().toISOString() };
    saveRequest(homeKey, r);
    onSent(r);
  };
  const doneCount = Object.keys(sent).length;

  return (
    <DetailSheet
      open={open}
      onOpenChange={onOpenChange}
      title={
        <>
          Your request, <span className="italic">already written</span>
        </>
      }
      sub="Send it from your phone, so their replies come straight to you."
    >
      <div className="space-y-5">
        <div>
          <p className="text-[14px] font-medium">When are you hoping to start?</p>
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
          <label htmlFor="qr-note" className="text-[14px] font-medium">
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
              <span className="mt-0.5 block text-[13px] text-muted-foreground">{record.charAt(0).toUpperCase() + record.slice(1)}</span>
            </span>
          </label>
        )}

        <button type="button" onClick={() => setPeek((x) => !x)} className="text-[13.5px] font-medium underline underline-offset-4">
          {peek ? "Hide the message" : "See the message"}
        </button>
        {peek && <pre className="whitespace-pre-wrap rounded-xl bg-secondary/60 p-3.5 font-sans text-[13.5px] leading-relaxed">{preview}</pre>}

        <ul className="space-y-2.5">
          {picked.map((p) => {
            const body = messageFor(p.name);
            const reach = reachFor(contacts[p.id] ?? {}, body, subject);
            const done = sent[p.id];
            return (
              <li key={p.id} className="rounded-2xl border border-border bg-background p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="min-w-0 truncate text-[15px] font-medium">{p.name}</p>
                  {done && (
                    <span className="inline-flex shrink-0 items-center gap-1 text-[12.5px] font-medium text-sage">
                      <Check className="h-3.5 w-3.5" /> {done === "copy" ? "Copied" : "Opened"}
                    </span>
                  )}
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {reach.sms && (
                    <a href={reach.sms} onClick={() => mark(p, "sms")} className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-foreground px-4 text-[14px] font-medium text-background">
                      <MessageSquare className="h-4 w-4" /> Text
                    </a>
                  )}
                  {reach.mail && (
                    <a href={reach.mail} onClick={() => mark(p, "email")} className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 text-[14px] font-medium ${reach.sms ? "border border-border" : "bg-foreground text-background"}`}>
                      <Mail className="h-4 w-4" /> Email
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => copyText(body) && mark(p, "copy")}
                    className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 text-[14px] font-medium ${reach.sms || reach.mail ? "border border-border" : "bg-foreground text-background"}`}
                  >
                    <Copy className="h-4 w-4" /> Copy
                  </button>
                </div>
                {!reach.sms && !reach.mail && contacts[p.id] && (
                  <p className="mt-2 text-[12.5px] text-muted-foreground">
                    No phone or email on file yet. Copy the message, then{" "}
                    <a
                      href={`https://www.google.com/search?q=${encodeURIComponent(`${p.name} contractor San Jose CA`)}`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => track("quote_request_find_contact", {})}
                      className="font-medium text-foreground underline underline-offset-4"
                    >
                      find their contact
                    </a>
                    .
                  </p>
                )}
              </li>
            );
          })}
        </ul>

        {doneCount > 0 ? (
          <div className="rounded-2xl bg-sage-soft p-4">
            <p className="text-[15px] font-medium">
              {doneCount === picked.length ? "All set." : `${doneCount} of ${picked.length} done.`} Replies come to you.
            </p>
            <button type="button" onClick={() => shareRequest(job, street, picked.filter((x) => sent[x.id]))} className="mt-2 inline-flex min-h-[40px] items-center gap-1.5 text-[14px] font-medium underline underline-offset-4">
              <Share2 className="h-4 w-4" /> Share who you asked with your partner
            </button>
          </div>
        ) : (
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
              <span className="block text-[14.5px] font-medium">Want sharper quotes? Add photos first (optional, about a minute)</span>
              <span className="mt-0.5 block text-[13px] text-muted-foreground">Haleo reads them and writes a short brief, so they quote real numbers instead of "we need to come look". These {picked.length} stay picked.</span>
            </span>
          </button>
        )}
      </div>
    </DetailSheet>
  );
}
