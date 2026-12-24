/**
 * "Did this help?" with a thumb up and a thumb down, placed where someone just
 * finished something. The thumb is saved the moment it's tapped; a small popup then
 * asks what worked (or didn't), one optional line, and an optional email. Skipping
 * the popup still counts the thumb. Logic: lib/feedback.ts. Docs: docs/feedback.md.
 */
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Check, ThumbsDown, ThumbsUp, X } from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/analytics";
import { looksLikeEmail, newFeedbackId, SURVEY, type Spot, type Vote } from "@/lib/feedback";
import "./feedback.css";

const KEY = (spot: Spot) => `haleo.feedback.${spot}`;

async function save(id: string, spot: Spot, vote: Vote, path: string, extra?: { reasons: string[]; comment: string; email: string }) {
  // leave_feedback isn't in the generated types yet.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (supabase as any)
    .rpc("leave_feedback", {
      p_id: id,
      p_spot: spot,
      p_vote: vote,
      p_reasons: extra?.reasons ?? [],
      p_comment: extra?.comment ?? null,
      p_email: extra?.email ?? null,
      p_path: path.slice(0, 300),
    })
    .then(() => undefined, () => undefined);
}

export default function ThumbsFeedback({ spot, prompt = "Did this help?", className = "" }: { spot: Spot; prompt?: string; className?: string }) {
  const { pathname } = useLocation();
  const [done, setDone] = useState<Vote | null>(() => {
    try {
      return (localStorage.getItem(KEY(spot)) as Vote | null) ?? null;
    } catch {
      return null;
    }
  });
  const [id] = useState(newFeedbackId);
  const [vote, setVote] = useState<Vote | null>(null);
  const [open, setOpen] = useState(false);

  const tap = (v: Vote) => {
    setVote(v);
    setOpen(true);
    track("feedback_voted", { spot, vote: v });
    void save(id, spot, v, pathname);
    try {
      localStorage.setItem(KEY(spot), v);
    } catch {
      /* private window */
    }
  };

  return (
    <div className={`fb-row ${className}`}>
      {done && !open ? (
        <p className="fb-thanks">
          <Check className="h-4 w-4" aria-hidden /> Thanks for telling us.
        </p>
      ) : (
        <>
          <span className="fb-prompt">{prompt}</span>
          <span className="fb-thumbs">
            <button type="button" className="fb-thumb" aria-label="Yes, it helped" aria-pressed={vote === "up"} onClick={() => tap("up")}>
              <ThumbsUp className="h-[18px] w-[18px]" aria-hidden />
            </button>
            <button type="button" className="fb-thumb" aria-label="No, it didn't" aria-pressed={vote === "down"} onClick={() => tap("down")}>
              <ThumbsDown className="h-[18px] w-[18px]" aria-hidden />
            </button>
          </span>
        </>
      )}
      {vote && (
        <Survey
          open={open}
          vote={vote}
          onClose={() => {
            setOpen(false);
            setDone(vote);
          }}
          onSend={async (extra) => {
            track("feedback_sent", { spot, vote, reasons: extra.reasons.length, has_comment: !!extra.comment.trim(), has_email: !!extra.email.trim() });
            await save(id, spot, vote, pathname, extra);
          }}
        />
      )}
    </div>
  );
}

function Survey({ open, vote, onClose, onSend }: { open: boolean; vote: Vote; onClose: () => void; onSend: (x: { reasons: string[]; comment: string; email: string }) => Promise<void> }) {
  const s = SURVEY[vote];
  const [reasons, setReasons] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const badEmail = email.trim() !== "" && !looksLikeEmail(email);

  useEffect(() => {
    if (!sent) return;
    const t = setTimeout(onClose, 1600);
    return () => clearTimeout(t);
  }, [sent, onClose]);

  const toggle = (r: string) => setReasons((xs) => (xs.includes(r) ? xs.filter((x) => x !== r) : [...xs, r]));
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-black/25 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          className="fixed inset-x-3 bottom-3 z-[61] mx-auto max-w-[420px] rounded-[22px] border border-border bg-card p-5 shadow-[0_24px_60px_rgba(38,33,26,0.18)] outline-none data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom-4 data-[state=open]:fade-in-0 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2"
          aria-describedby={undefined}
        >
          <Dialog.Close className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full text-muted-foreground hover:bg-muted" aria-label="Close">
            <X className="h-4 w-4" />
          </Dialog.Close>
          {sent ? (
            <div className="py-6 text-center">
              <span className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-full bg-amber-100 text-amber-800">
                <Check className="h-5 w-5" aria-hidden />
              </span>
              <Dialog.Title className="font-display text-[22px] font-semibold">Thank you.</Dialog.Title>
              <p className="mt-1 text-[14px] text-muted-foreground">We read every one of these.</p>
            </div>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (badEmail) return;
                setBusy(true);
                await onSend({ reasons, comment, email });
                setBusy(false);
                setSent(true);
              }}
            >
              <span className={`mb-3 grid h-10 w-10 place-items-center rounded-full ${vote === "up" ? "bg-amber-100 text-amber-800" : "bg-muted text-foreground/70"}`}>
                {vote === "up" ? <ThumbsUp className="h-[18px] w-[18px]" aria-hidden /> : <ThumbsDown className="h-[18px] w-[18px]" aria-hidden />}
              </span>
              <Dialog.Title className="pr-8 font-display text-[22px] font-semibold leading-tight">{s.title}</Dialog.Title>
              <p className="mt-1 text-[14px] text-muted-foreground">{s.ask} Pick any.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {s.reasons.map((r) => {
                  const on = reasons.includes(r);
                  return (
                    <button
                      key={r}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle(r)}
                      className={`min-h-[38px] rounded-full border px-3.5 text-[14px] font-medium transition-colors ${on ? "border-foreground bg-foreground text-background" : "border-border bg-background hover:border-foreground/40"}`}
                    >
                      {r}
                    </button>
                  );
                })}
              </div>
              <label className="mt-4 block">
                <span className="text-[13px] font-semibold">
                  {s.more} <span className="font-normal text-muted-foreground">· optional</span>
                </span>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="mt-1.5 w-full resize-none rounded-xl border border-border bg-background px-3 py-2 text-[15px] outline-none focus:border-foreground/50"
                />
              </label>
              <label className="mt-3 block">
                <span className="text-[13px] font-semibold">
                  Your email, if we can follow up <span className="font-normal text-muted-foreground">· optional</span>
                </span>
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-[15px] outline-none focus:border-foreground/50"
                />
                {badEmail && <span className="mt-1 block text-[13px] text-red-700">That email doesn't look right.</span>}
              </label>
              <button type="submit" disabled={busy} className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-foreground text-[15px] font-semibold text-background disabled:opacity-60">
                {busy ? "Sending…" : "Send"}
              </button>
            </form>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
