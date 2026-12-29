/**
 * One question for someone who looked up their home's history and didn't buy it:
 * what held you back? A small card at the bottom of the screen, asked once per
 * device. It appears when they've sat with the offer a while, when their mouse
 * heads for the tab bar, or as soon as they're back from backing out of Stripe.
 * Saved through leave_feedback (lib/feedback), read on /admin/feedback.
 * Logic and words: lib/notYet.ts.
 */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/analytics";
import { looksLikeEmail, newFeedbackId } from "@/lib/feedback";
import {
  askedAt,
  DWELL_MS,
  markAsked,
  NOT_YET,
  quiet,
  REASONS,
  reasonsFor,
  type NotYetFrom,
  type NotYetTrigger,
  type Reason,
} from "@/lib/notYet";

type Props = {
  from: NotYetFrom;
  /** The offer is on screen and theirs to take (not owned, not partial). */
  armed: boolean;
  /** They just came back from Stripe without paying: ask now. */
  leftCheckout?: boolean;
  /** They reached the sign-in step. */
  signInStep?: boolean;
};

export default function NotYetAsk({
  from,
  armed,
  leftCheckout = false,
  signInStep = false,
}: Props) {
  const [trigger, setTrigger] = useState<NotYetTrigger | null>(null);
  const [picked, setPicked] = useState<Reason[]>([]);
  const [comment, setComment] = useState("");
  const [email, setEmail] = useState("");
  const [writing, setWriting] = useState(false);
  const [state, setState] = useState<"ask" | "sending" | "done">("ask");
  const id = useRef(newFeedbackId());

  // When to ask: straight away after Stripe; otherwise after a long look, or when the mouse leaves for the tab bar.
  useEffect(() => {
    if (!armed || trigger || quiet(askedAt(), Date.now())) return;
    if (leftCheckout) {
      setTrigger("checkout");
      return;
    }
    const t = window.setTimeout(() => setTrigger("dwell"), DWELL_MS);
    const out = (e: MouseEvent) => {
      if (!e.relatedTarget && e.clientY <= 0) setTrigger("exit");
    };
    document.addEventListener("mouseout", out);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("mouseout", out);
    };
  }, [armed, leftCheckout, trigger]);

  useEffect(() => {
    if (!trigger) return;
    markAsked();
    track("paywall_ask_shown", { from, trigger });
  }, [trigger, from]);

  // Thanks stays a moment, then the card gets out of the way.
  useEffect(() => {
    if (state !== "done" || !trigger) return;
    const t = window.setTimeout(() => setTrigger(null), 6000);
    return () => window.clearTimeout(t);
  }, [state, trigger]);

  if (!trigger) return null;
  const words = trigger === "checkout" ? NOT_YET.checkout : NOT_YET.offer;
  const reasons = reasonsFor({ trigger, signInStep });
  const hasSome = picked.length > 0 || comment.trim().length > 0;
  const emailOk = !email.trim() || looksLikeEmail(email);

  const close = () => {
    if (state === "ask")
      track("paywall_ask_dismissed", { from, trigger, picked: picked.length });
    setTrigger(null);
    setState("done");
  };

  const send = async () => {
    if (!hasSome || !emailOk) return;
    setState("sending");
    const spot =
      trigger === "checkout" ? "history_checkout_left" : "house_paywall";
    // leave_feedback isn't in the generated types yet.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any)
      .rpc("leave_feedback", {
        p_id: id.current,
        p_spot: spot,
        p_vote: "down",
        p_reasons: picked.map((r) => REASONS[r]),
        p_comment: comment.trim() || null,
        p_email: email.trim() || null,
        p_path: (window.location.pathname + window.location.search).slice(
          0,
          300,
        ),
      })
      .then(
        () => undefined,
        () => undefined,
      );
    track("paywall_ask_sent", {
      from,
      trigger,
      reasons: picked,
      has_comment: !!comment.trim(),
      has_email: !!email.trim(),
    });
    setState("done");
  };

  // Outside the landing page's wrapper (.hl), so its section and button styles don't leak in.
  return createPortal(
    <aside
      role="dialog"
      aria-labelledby="ny-title"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-[440px] rounded-3xl border border-border bg-card p-5 text-foreground text-left shadow-lift sm:inset-x-auto sm:right-5 sm:bottom-5 print:hidden"
      style={{
        animation: "ny-in .45s cubic-bezier(.2,.8,.2,1) both",
        fontFamily: "Figtree, system-ui, sans-serif",
      }}
    >
      <style>{`@keyframes ny-in{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}@media (prefers-reduced-motion:reduce){[aria-labelledby=ny-title]{animation:none!important}}`}</style>
      <button
        type="button"
        onClick={close}
        aria-label="Close"
        className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full text-muted-foreground hover:bg-secondary"
      >
        <X className="h-4 w-4" />
      </button>

      {state === "done" ? (
        <p
          className="flex items-start gap-2 pr-8 text-[15px] leading-snug"
          role="status"
        >
          <Check
            className="mt-0.5 h-4 w-4 shrink-0 text-sage"
            strokeWidth={2.5}
          />
          {picked.includes("later") ? NOT_YET.thanksBack : NOT_YET.thanks}
        </p>
      ) : (
        <>
          <h2
            id="ny-title"
            className="pr-8 font-display text-[22px] leading-tight"
          >
            {words.title}
          </h2>
          <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">
            {words.body}
          </p>

          <p className="mt-4 text-[12px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            {NOT_YET.pick}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {reasons.map((r) => {
              const on = picked.includes(r);
              return (
                <button
                  key={r}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    setPicked(
                      on ? picked.filter((x) => x !== r) : [...picked, r],
                    )
                  }
                  className={`min-h-[36px] rounded-full border px-3 text-[13px] transition-smooth ${on ? "border-foreground bg-foreground text-background" : "border-border bg-background hover:border-foreground/40"}`}
                >
                  {REASONS[r]}
                </button>
              );
            })}
          </div>

          {picked.length > 0 || writing ? (
            <>
              <label
                htmlFor="ny-more"
                className="mt-4 block text-[14px] font-semibold"
              >
                {NOT_YET.more}{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </label>
              <textarea
                id="ny-more"
                value={comment}
                onChange={(e) => setComment(e.target.value.slice(0, 1000))}
                rows={2}
                placeholder={NOT_YET.placeholder}
                className="mt-1.5 w-full resize-none rounded-xl border border-border bg-background px-3 py-2 text-[14px] outline-none focus:border-foreground/40"
              />
            </>
          ) : (
            <button
              type="button"
              onClick={() => setWriting(true)}
              className="mt-3 text-[14px] font-semibold underline underline-offset-4"
            >
              {NOT_YET.own}
            </button>
          )}
          {hasSome && (
            <input
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value.slice(0, 200))}
              placeholder={NOT_YET.email}
              aria-label={NOT_YET.email}
              aria-invalid={!emailOk}
              className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2 text-[14px] outline-none focus:border-foreground/40"
            />
          )}

          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={send}
              disabled={!hasSome || !emailOk || state === "sending"}
              className="min-h-[44px] rounded-full bg-foreground px-5 text-[15px] font-semibold text-background disabled:opacity-40"
            >
              {NOT_YET.send}
            </button>
            <button
              type="button"
              onClick={close}
              className="text-[14px] text-muted-foreground underline underline-offset-4"
            >
              {NOT_YET.skip}
            </button>
          </div>
        </>
      )}
    </aside>,
    document.body,
  );
}
