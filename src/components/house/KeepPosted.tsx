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
import { lower } from "@/lib/houseReport";
import type { RecordRow } from "@/lib/homeRecord";

type Props = { rows: RecordRow[]; street: string; zip: string };

const SORRY: Record<string, string> = {
  email: "That email doesn't look right. Mind checking it?",
  email_off: "Email updates aren't switched on here yet. Check back soon.",
  not_found: "We couldn't find this permit in the city's current records, so we can't watch it.",
  finaled: "Good news: the city already shows this one finaled. Nothing to watch.",
  limit: "You're already watching 10 permits with this email.",
};

export default function KeepPosted({ rows, street, zip }: Props) {
  const row = rows.find((r) => r.state === "in_progress" && r.permit);
  const { user } = useAuth();
  const member = !!user && !user.is_anonymous;
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState(member ? user?.email ?? "" : "");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<null | { confirmed: boolean }>(null);
  const [sorry, setSorry] = useState<string | null>(null);
  if (!row) return null;
  const what = `${lower(row.what).charAt(0).toUpperCase()}${lower(row.what).slice(1)}`;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setSorry(null);
    const { data, error } = await supabase.functions.invoke("watch-permit", {
      body: { action: "watch", permit: row.permit, street, zip, what, email: email.trim() },
    });
    setBusy(false);
    const result = error ? "unavailable" : data?.ok ? (data.confirmed ? "set" : "confirm") : String(data?.error ?? "unavailable");
    track("permit_watch_started", { member, result });
    if (data?.ok) setDone({ confirmed: !!data.confirmed });
    else setSorry(SORRY[result] ?? "We couldn't set this up just now. Try again in a minute.");
  };

  return (
    <section aria-label="Updates on your open permit" className="rounded-2xl border border-border bg-card px-5 py-4">
      <div className="flex items-start gap-3">
        <Bell className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] leading-[1.45]">
            <span className="font-semibold">{what}</span> <span className="text-muted-foreground">is still open with the city{row.signoffs.length ? `, ${row.signoffs.map((t) => t.toLowerCase()).join(" and ")} signed off so far` : ""}.</span>
          </p>
          {!open && !done && (
            <button
              type="button"
              onClick={() => {
                setOpen(true);
                track("permit_watch_opened", { member });
              }}
              className="hit mt-1 text-[14px] font-semibold underline-offset-4 hover:underline"
            >
              Email me when it changes
            </button>
          )}
        </div>
      </div>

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
            <p className="mt-3 text-[14px] leading-[1.4] text-muted-foreground">
              We check the city's inspection record a few times a day and write only when something moves: an inspection marked done, the final, or an expiry date coming up.
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <label className="sr-only" htmlFor="watch-email">
                Your email
              </label>
              <input
                id="watch-email"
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
