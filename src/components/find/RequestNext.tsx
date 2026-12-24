// /find, the end of the request: what happens next, as one either/or.
// Haleo takes it from here ($49, amber: Haleo's colour) or "Thanks, I'll take it
// from here" (ink: you're in charge). Tapping Haleo opens the sign-up and payment;
// tapping the other opens the names, a call button where we hold a number, and a
// one-tap search for it where we don't (the city's permit file carries no phones).
// The words of the package live once, in concierge.ts (OFFER, OFFER_SHORT).
import ThumbsFeedback from "@/components/feedback/ThumbsFeedback";
import { useEffect, useState, type ReactNode } from "react";
import { Bell, CalendarCheck, FileText, History, MessageSquareText, Phone, ScanSearch, Search, UserRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/analytics";
import { CONCIERGE, OFFER_SHORT } from "../../../supabase/functions/_shared/concierge";

const ICON = { scope: FileText, text: MessageSquareText, visits: CalendarCheck, bids: ScanSearch, history: History, permit: Bell } as const;

type Crew = { id: string; name: string };
type Path = "haleo" | "self";

type Props = {
  crews: Crew[];
  price: string;
  job: string;
  /** The sign-up and payment, shown once they pick Haleo: contact fields (if needed) and the pay button. */
  checkout: ReactNode;
  /** Open the contractor's Haleo profile: their San José permits, sign-offs and license check. */
  onProfile: (c: Crew) => void;
};

const tel = (p: string) => p.replace(/[^+\d]/g, "");
const pretty = (p: string) => {
  const d = tel(p).replace(/^\+?1/, "");
  return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : p;
};

export default function RequestNext({ crews, price, job, checkout, onProfile }: Props) {
  const [path, setPath] = useState<Path | null>(null);
  const [phones, setPhones] = useState<Record<string, string | null>>({});

  // A number, where their license record gave us one. Most permit-only contractors have none.
  useEffect(() => {
    if (path !== "self" || !crews.length) return;
    let alive = true;
    supabase
      .from("contractors")
      .select("id, phone")
      .in("id", crews.map((c) => c.id))
      .then(({ data }) => {
        if (alive) setPhones(Object.fromEntries(((data ?? []) as { id: string; phone: string | null }[]).map((r) => [r.id, r.phone])));
      });
    return () => {
      alive = false;
    };
  }, [path, crews]);

  const pick = (p: Path) => {
    setPath(p);
    track("find_next_chosen", { path: p, job, count: crews.length });
  };

  return (
    <section aria-labelledby="next-h" className="mt-8">
      <h2 id="next-h" className="font-display text-[22px] font-semibold leading-[1.2] tracking-[-0.02em]">
        Who takes it from here?
      </h2>

      <div className="mt-4 grid gap-3 md:grid-cols-[1.35fr_1fr]">
        {/* Haleo's: amber, always. */}
        <button
          type="button"
          aria-pressed={path === "haleo"}
          onClick={() => pick("haleo")}
          className={`rounded-3xl border-[1.5px] p-5 text-left transition-smooth ${path === "haleo" ? "border-amber-500 bg-amber-50 shadow-[inset_0_0_0_1px_rgb(245,158,11)]" : "border-amber-200 bg-amber-50/60 hover:border-amber-400"}`}
        >
          <span className="flex items-baseline justify-between gap-3">
            <span className="text-[17px] font-semibold">Haleo does the chasing</span>
            <span className="font-display text-[24px] font-semibold leading-none tracking-[-0.02em]">{price}</span>
          </span>
          <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 sm:grid-cols-3">
            {OFFER_SHORT.map((o) => {
              const I = ICON[o.key];
              return (
                <li key={o.key} className="flex items-start gap-2 text-[13px] leading-snug">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-800">
                    <I className="h-3.5 w-3.5" strokeWidth={2.2} />
                  </span>
                  <span className="pt-1">{o.label}</span>
                </li>
              );
            })}
          </ul>
          {CONCIERGE.guarantee && <p className="mt-4 text-[13px] leading-snug text-amber-900/80">{CONCIERGE.guarantee}</p>}
        </button>

        {/* Theirs: ink, and no cost. */}
        <button
          type="button"
          aria-pressed={path === "self"}
          onClick={() => pick("self")}
          className={`flex flex-col rounded-3xl border-[1.5px] bg-card p-5 text-left transition-smooth ${path === "self" ? "border-foreground shadow-[inset_0_0_0_1px_hsl(var(--foreground))]" : "border-border hover:border-foreground/50"}`}
        >
          <span className="text-[17px] font-semibold">Thanks, I'll take it from here</span>
          <span className="mt-2 text-[14px] leading-snug text-muted-foreground">Reach them yourself. We'll point you to each one.</span>
          <span className="mt-auto pt-4 text-[13px] font-semibold text-foreground/70">No cost</span>
        </button>
      </div>

      {path === "haleo" && <div className="mt-4 rounded-3xl border-[1.5px] border-amber-400 bg-amber-50/50 p-5">{checkout}</div>}

      {path === "self" && (
        <div className="mt-4 rounded-3xl border-[1.5px] border-foreground/80 bg-card p-5">
          <p className="text-[15px] font-semibold">Reach them yourself</p>
          <p className="mt-0.5 text-[13px] text-muted-foreground">Say what you want done, and ask when they could come see it. A good one will want to see the space before they quote.</p>
          <ul className="mt-4 divide-y divide-border">
            {crews.map((c) => {
              const ph = phones[c.id];
              return (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3">
                  <span className="min-w-0 basis-full text-[15px] font-semibold leading-snug sm:basis-auto sm:flex-1">{c.name}</span>
                  <span className="flex shrink-0 gap-2">
                    <button type="button" onClick={() => onProfile(c)} className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border px-4 text-[14px] font-semibold hover:border-foreground/50">
                      <UserRound className="h-4 w-4" /> Haleo profile
                    </button>
                    {ph ? (
                      <a
                        href={`tel:${tel(ph)}`}
                        onClick={() => track("find_self_call_clicked", { job, how: "call" })}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-foreground px-4 text-[14px] font-semibold text-background"
                      >
                        <Phone className="h-4 w-4" /> {pretty(ph)}
                      </a>
                    ) : (
                      <a
                        href={`https://www.google.com/search?q=${encodeURIComponent(`${c.name} San Jose contractor phone`)}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => track("find_self_call_clicked", { job, how: "search" })}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-foreground px-4 text-[14px] font-semibold text-background"
                      >
                        <Search className="h-4 w-4" /> Find their number
                      </a>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-[13px] text-muted-foreground">Change your mind? Haleo can still do the chasing, any time.</p>
          <ThumbsFeedback spot="find_self" prompt="Did this get you what you needed?" className="mt-3 border-t border-border pt-4" />
        </div>
      )}
    </section>
  );
}
