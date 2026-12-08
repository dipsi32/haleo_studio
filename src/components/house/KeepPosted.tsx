// "Keep me posted": on /house, only when a permit is still open with the city
// and work is underway. One quiet line until they tap it; then one field. We
// check the city's inspection record a few times a day (check-permit-watches)
// and email only when something moves. Guests confirm from the first email.
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Check, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { track } from "@/lib/analytics";
import { plainName } from "@/lib/homeSummary";
import type { RecordRow } from "@/lib/homeRecord";

type Props = {
  rows: RecordRow[];
  street: string;
  zip: string;
  /** Watch this one (on /watch, one card per open permit). Default: the first permit underway. */
  row?: RecordRow;
  /** Open with the email field showing (they came here to set this up). */
  startOpen?: boolean;
  /** Where it was started, for the events. */
  from?: "house" | "watch" | "number";
  /** Inside the summary's step, which already names the permit: just the email field. */
  bare?: boolean;
};

const listed = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

const SORRY: Record<string, string> = {
  email: "That email doesn't look right. Mind checking it?",
  email_off: "Email updates aren't switched on here yet. Check back soon.",
  not_found: "We couldn't find this permit in the city's current records, so we can't watch it.",
  finaled: "Good news: the city already shows this one finaled. Nothing to watch.",
  limit: "You're already watching 10 permits with this email.",
};

export default function KeepPosted({ rows, street, zip, row: only, startOpen = false, from = "house", bare = false }: Props) {
  const row = only ?? rows.find((r) => r.state === "in_progress" && r.permit);
  const { user } = useAuth();
  const member = !!user && !user.is_anonymous;
  const [open, setOpen] = useState(startOpen || bare);
  const [email, setEmail] = useState(member ? user?.email ?? "" : "");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<null | { confirmed: boolean }>(null);
  const [sorry, setSorry] = useState<string | null>(null);
  if (!row) return null;
  const what = plainName(row.detail.description ?? row.what, row.detail.type);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setSorry(null);
    const { data, error } = await supabase.functions.invoke("watch-permit", {
      body: { action: "watch", permit: row.permit, street, zip, what, email: email.trim() },
    });
    setBusy(false);
    const result = error ? "unavailable" : data?.ok ? (data.confirmed ? "set" : "confirm") : String(data?.error ?? "unavailable");
    track("permit_watch_started", { member, result, from });
    if (data?.ok) setDone({ confirmed: !!data.confirmed });
    else setSorry(SORRY[result] ?? "We couldn't set this up just now. Try again in a minute.");
  };

  return (
    <section aria-label="Updates on your open permit" className={bare ? "" : "rounded-2xl border border-border bg-card p-4 sm:p-5"}>
      {!bare && (
      <div className="flex items-start gap-3">
        <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-soft-foreground">
          <Bell className="h-5 w-5" strokeWidth={1.8} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[16px] font-semibold leading-tight">{what} is underway with the city</p>
          <p className="mt-1 text-[14px] leading-snug text-muted-foreground">
            {row.permit ? `Permit ${row.permit}` : "Open permit"}
            {row.signoffs.length ? ` · ${listed(row.signoffs.map((t) => t.toLowerCase()))} signed off so far` : " · no inspections marked done yet"}
          </p>
        </div>
      </div>
      )}
      {!open && !done && (
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            track("permit_watch_opened", { member, from });
          }}
          className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-foreground px-5 text-[15px] font-semibold transition-smooth hover:bg-foreground hover:text-background"
        >
          <Bell className="h-4 w-4" /> Email me when the city updates it
        </button>
      )}

      <AnimatePresence initial={false}>
        {open && !done && (
          <motion.form
            key="form"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            onSubmit={submit}
            className="overflow-hidden"
          >
            <p className={`${bare ? "" : "mt-3 "}text-[14px] leading-[1.4] text-muted-foreground ${from === "watch" ? "sr-only" : ""}`}>
              {bare
                ? "We'll email only when it moves: an inspection done, the final, or an expiry coming up."
                : "We check the city's record a few times a day and write only when something moves: an inspection marked done, the final, or an expiry date coming up."}
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <label className="sr-only" htmlFor={`watch-email-${row.permit}`}>
                Your email
              </label>
              <input
                id={`watch-email-${row.permit}`}
                type="email"
                required
                autoComplete="email"
                inputMode="email"
                placeholder="you@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-h-[48px] min-w-0 flex-1 rounded-xl border border-input bg-background px-3.5 text-[16px] outline-none focus:border-foreground"
              />
              <button type="submit" disabled={busy} className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-foreground px-5 text-[15px] font-semibold text-background transition-smooth hover:bg-foreground/90 disabled:opacity-60">
                {busy && <Loader2 className="h-4 w-4 animate-spin" />} Keep me posted
              </button>
            </div>
            {sorry && <p className="mt-2 text-[14px] text-foreground/80">{sorry}</p>}
          </motion.form>
        )}
      </AnimatePresence>

      {done && (
        <p className="mt-3 flex items-start gap-2 text-[14px] leading-[1.4]">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-sage" strokeWidth={2.5} />
          {done.confirmed
            ? "You're set. Your first email, with where it stands today, is on its way."
            : "Check your inbox: we've sent where it stands today. One tap there and you're set."}
        </p>
      )}
    </section>
  );
}
