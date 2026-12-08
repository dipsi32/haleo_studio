// /watch, for a permit still in plan review: the city lists it on its portal
// from the day it's filed, but the open-data feeds behind the address lookup
// only show it once it's issued.
//   - found: we matched the address to a permit in review (sj_review_permits),
//     so we just ask "Is this the one?" and take an email.
//   - otherwise: permit number and email. The address and what it's for come
//     from the city's record (watch-permit).
import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { track } from "@/lib/analytics";
import { permitNumber } from "@/lib/permitNumber";
import { reviewWordsFor } from "../../../supabase/functions/_shared/reviewIndex";

export type ReviewMatch = { permit_number: string; what: string | null; status: string; filed: string | null; street: string };

const filedOn = (iso: string | null) =>
  iso ? new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: new Date(`${iso}T12:00:00`).getFullYear() === new Date().getFullYear() ? undefined : "numeric" }) : null;

type Props = {
  /** A permit in review we found at their address. */
  found?: ReviewMatch;
  street?: string;
  zip?: string;
  /** There were matches above, so this card is for "not the one". */
  other?: boolean;
};

const SORRY: Record<string, string> = {
  email: "That email doesn't look right. Mind checking it?",
  permit: "That doesn't look like a San José permit number. It reads like 2026-128256-DW, on your application receipt.",
  email_off: "Email updates aren't switched on here yet. Check back soon.",
  not_found: "We couldn't find that number on the city's permit site. Mind checking it against your receipt?",
  finaled: "Good news: the city already shows this one finaled. Nothing to watch.",
  limit: "You're already watching 10 permits with this email.",
};

export default function WatchByNumber({ found, street, zip, other = false }: Props = {}) {
  const { user } = useAuth();
  const member = !!user && !user.is_anonymous;
  const [permit, setPermit] = useState("");
  const [email, setEmail] = useState(member ? user?.email ?? "" : "");
  const [busy, setBusy] = useState(false);
  const [sorry, setSorry] = useState<string | null>(null);
  const [done, setDone] = useState<null | { confirmed: boolean; street?: string }>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const number = found?.permit_number ?? permitNumber(permit);
    if (!number) return setSorry(SORRY.permit);
    setBusy(true);
    setSorry(null);
    const what = found?.what ?? undefined;
    const { data, error } = await supabase.functions.invoke("watch-permit", {
      body: found && street && zip ? { action: "watch", permit: number, street, zip, what, email: email.trim() } : { action: "watch", permit: number, email: email.trim() },
    });
    setBusy(false);
    const result = error ? "unavailable" : data?.ok ? (data.confirmed ? "set" : "confirm") : String(data?.error ?? "unavailable");
    track("permit_watch_started", { member, result, from: found ? "review_match" : "number" });
    if (data?.ok) setDone({ confirmed: !!data.confirmed, street: data.street });
    else setSorry(SORRY[result] ?? "We couldn't set this up just now. Try again in a minute.");
  };
  const field = "min-h-[48px] min-w-0 rounded-xl border border-input bg-background px-3.5 text-[16px] outline-none focus:border-foreground";

  return (
    <section aria-label={found ? "A permit in review at this address" : "Watch a permit by its number"} className="rounded-2xl border border-border bg-card p-4 sm:p-5">
      {found ? (
        <>
          <p className="text-[16px] font-semibold leading-tight">
            Is this the permit in review? <span className="text-muted-foreground">{found.what ?? "A permit"}{filedOn(found.filed) ? `, filed ${filedOn(found.filed)}` : ""}</span>
          </p>
          <p className="mt-1 text-[14px] leading-snug text-muted-foreground">
            The city shows it {reviewWordsFor(found.status)}. Permit <span className="whitespace-nowrap">{found.permit_number}</span>, from the City of San José's permit site. We'll email you the day a review asks for changes, and again when it's issued.
          </p>
        </>
      ) : (
        <>
          <p className="text-[16px] font-semibold leading-tight">{other ? "Not the one? Use the permit number" : "Still in plan review? Use the permit number"}</p>
          <p className="mt-1 text-[14px] leading-snug text-muted-foreground">
            {other
              ? "The number on your application receipt is enough."
              : "If it was filed in the last day or two, we may not have it by address yet. The number on your application receipt is enough. We'll email you the day a review asks for changes, and again when it's issued."}
          </p>
        </>
      )}
      {done ? (
        <p className="mt-3 flex items-start gap-2 text-[14px] leading-[1.4]">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-sage" strokeWidth={2.5} />
          {done.confirmed
            ? `You're set${done.street ? ` for ${done.street}` : ""}. Your first email, with where it stands today, is on its way.`
            : `Check your inbox: we've sent where it stands today${done.street ? ` for ${done.street}` : ""}. One tap there and you're set.`}
        </p>
      ) : (
        <form onSubmit={submit} className={`mt-3 grid gap-2 ${found ? "sm:grid-cols-[1fr_auto]" : "sm:grid-cols-[11rem_1fr_auto]"}`}>
          {!found && (
            <>
              <label className="sr-only" htmlFor="watch-number">Permit number</label>
              <input id="watch-number" className={field} placeholder="2026-128256-DW" autoCapitalize="characters" spellCheck={false} value={permit} onChange={(e) => setPermit(e.target.value)} />
            </>
          )}
          <label className="sr-only" htmlFor={`watch-number-email${found ? `-${found.permit_number}` : ""}`}>Your email</label>
          <input id={`watch-number-email${found ? `-${found.permit_number}` : ""}`} className={field} type="email" required autoComplete="email" inputMode="email" placeholder="you@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          <button type="submit" disabled={busy} className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-foreground px-5 text-[15px] font-semibold text-background transition-smooth hover:bg-foreground/90 disabled:opacity-60">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} {found ? "Yes, keep me posted" : "Keep me posted"}
          </button>
        </form>
      )}
      {sorry && <p className="mt-2 text-[14px] text-foreground/80">{sorry}</p>}
    </section>
  );
}
