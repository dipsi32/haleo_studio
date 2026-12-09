// /find, under the shortlist, when the job is an ADU: the ADU planner,
// premium and coming soon (src/lib/aduPlanner.ts has the why). It asks what
// they'd want answered, shows where each answer would come from, and keeps
// their email with what they asked (the waitlist table), so the first
// version answers the questions people actually picked.
import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { track } from "@/lib/analytics";
import { ADU_FOR, ADU_QUESTIONS, interestNote, type AduFor } from "@/lib/aduPlanner";

type Props = { street: string; zip: string; place: string; className?: string };

export default function AduPlannerSoon({ street, zip, place, className = "" }: Props) {
  const { user } = useAuth();
  const [who, setWho] = useState<AduFor | null>(null);
  const [wants, setWants] = useState<string[]>(["where", "size"]);
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [nudge, setNudge] = useState<string | null>(null);

  useEffect(() => {
    if (user?.email && !email) setEmail(user.email);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.email]);
  useEffect(() => {
    track("adu_planner_viewed", { zip });
  }, [zip]);

  const toggle = (k: string) => setWants((w) => (w.includes(k) ? w.filter((x) => x !== k) : [...w, k]));

  const join = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setNudge("Add an email we can write to.");
    setState("busy");
    const { error } = await supabase.from("waitlist").insert({ email: email.trim(), project_type: "adu_planner", message: interestNote({ who, wants, zip, street }) });
    // Already on a list with this email: still counts, and we say they're in.
    if (error && !/duplicate/i.test(error.message)) {
      setState("idle");
      return setNudge("That didn't go through. Try again in a moment.");
    }
    track("adu_planner_interest", { who: who ?? "not_said", wants: wants.join(","), count: wants.length, zip, again: !!error });
    setState("done");
  };

  return (
    <section aria-labelledby="adu-planner" className={`rounded-3xl border border-border bg-card p-5 shadow-soft md:p-7 ${className}`}>
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-accent-soft-foreground">ADU planner</p>
        <span className="rounded-full border border-accent/40 bg-accent-soft/60 px-2.5 py-0.5 text-[12px] font-semibold text-accent-soft-foreground">Premium · coming soon</span>
      </div>
      <h2 id="adu-planner" className="mt-2 font-display text-[22px] font-semibold leading-[1.2] tracking-[-0.01em] md:text-[26px]">
        Where would it go, and how big? <span className="text-muted-foreground">We're building the planner that answers both, for your lot.</span>
      </h2>

      {state === "done" ? (
        <p className="mt-5 flex items-start gap-2 rounded-2xl bg-accent-soft/50 p-4 text-[16px] leading-snug">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-sage" strokeWidth={2.5} />
          <span>
            You're on the list. We'll write once, when the planner can read {place}, starting with {wants.length ? "what you picked" : "where it could go and how big"}.
          </span>
        </p>
      ) : (
        <form onSubmit={join}>
          <p className="mt-5 text-[15px] font-semibold">
            Who's it for? <span className="font-normal text-muted-foreground">Optional</span>
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Who's it for">
            {ADU_FOR.map((o) => (
              <button
                key={o.key}
                type="button"
                aria-pressed={who === o.key}
                onClick={() => setWho((w) => (w === o.key ? null : o.key))}
                className={`min-h-[40px] rounded-full border px-3.5 text-[14px] transition-colors ${who === o.key ? "border-foreground bg-foreground text-background" : "border-border bg-background hover:border-foreground/40"}`}
              >
                {o.label}
              </button>
            ))}
          </div>

          <p className="mt-5 text-[15px] font-semibold">What would you want answered?</p>
          <ul className="mt-2 divide-y divide-border rounded-2xl border border-border">
            {ADU_QUESTIONS.map((q) => {
              const on = wants.includes(q.key);
              return (
                <li key={q.key}>
                  <button type="button" role="checkbox" aria-checked={on} onClick={() => toggle(q.key)} className="flex w-full items-start gap-3 px-4 py-3 text-left">
                    <span aria-hidden className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 ${on ? "border-foreground bg-foreground text-background" : "border-foreground/25"}`}>
                      {on && <Check className="h-3 w-3" strokeWidth={3} />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[15px] font-medium leading-snug">{q.ask}</span>
                      {on && <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">{q.from}</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setNudge(null);
              }}
              placeholder="Your email"
              aria-label="Your email"
              autoComplete="email"
              className="h-[52px] w-full min-w-0 rounded-xl border border-border bg-background px-4 sm:flex-1 text-[16px] outline-none transition-smooth placeholder:text-muted-foreground/70 focus:border-foreground focus:ring-2 focus:ring-foreground/10"
            />
            <button
              type="submit"
              disabled={state === "busy"}
              className="inline-flex h-[52px] items-center justify-center gap-2 rounded-xl bg-foreground px-5 text-[15px] font-semibold text-background transition-smooth hover:bg-foreground/90 disabled:opacity-60"
            >
              {state === "busy" && <Loader2 className="h-4 w-4 animate-spin" />} Tell me when it's ready
            </button>
          </div>
          {nudge && <p className="mt-2 text-[14px] text-destructive">{nudge}</p>}
          <p className="mt-2 text-[13px] text-muted-foreground">One email, when it's ready for your lot. Nothing else.</p>
        </form>
      )}
    </section>
  );
}
