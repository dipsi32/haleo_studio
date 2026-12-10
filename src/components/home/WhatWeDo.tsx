// The homepage's answer to "what do I actually get?", in the order it happens.
// The steps' words are OFFER (supabase/functions/_shared/concierge.ts), the
// same ones /find and the receipt email use, so the promise reads the same
// everywhere. Next to each step, a small picture of what it looks like, like a
// photo on a menu. Every picture is a made-up kitchen, and it says so once.
// No animation and no story to decode: a tester (50s, remodeling) read the old
// "Day 41" race as clutter and never found what the product does.
import { AlertTriangle, Check, Clock, MessageSquare } from "lucide-react";
import { OFFER } from "../../../supabase/functions/_shared/concierge";

const Shot = ({ children }: { children: React.ReactNode }) => (
  <div className="mt-2.5 rounded-xl border border-border bg-background px-3.5 py-3 text-[14px] leading-snug">{children}</div>
);

/** One small picture per OFFER step, in the same order. */
const SHOTS = [
  // We write your scope
  <Shot key="scope">
    <p className="font-semibold">Kitchen remodel</p>
    <p className="mt-0.5 text-muted-foreground">Open the wall to the dining room · keep the sink where it is · new cabinets and quartz counters</p>
  </Shot>,
  // We get the bids in
  <Shot key="bids">
    <ul className="space-y-1.5">
      <li className="flex items-start gap-2"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage" strokeWidth={2.5} /><span className="shrink-0 whitespace-nowrap font-semibold">Contractor A</span><span className="text-muted-foreground">Visit booked, Tue 10am</span></li>
      <li className="flex items-start gap-2"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage" strokeWidth={2.5} /><span className="shrink-0 whitespace-nowrap font-semibold">Contractor B</span><span className="text-muted-foreground">Bid in</span></li>
      <li className="flex items-start gap-2"><Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" /><span className="shrink-0 whitespace-nowrap font-semibold">Contractor C</span><span className="text-muted-foreground">Quiet, we're following up</span></li>
    </ul>
  </Shot>,
  // We read every bid as it lands
  <Shot key="read">
    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
      <span className="whitespace-nowrap font-semibold">Contractor B · $84,200</span>
      <span className="text-[12px] text-muted-foreground">Higher than most here</span>
    </div>
    <div className="relative mt-2 h-1.5 rounded-full bg-gradient-to-r from-sage via-accent to-danger" aria-hidden>
      <span className="absolute -top-1 h-3.5 w-1 rounded-full bg-foreground" style={{ left: "72%" }} />
    </div>
    <p className="mt-2.5 flex items-start gap-1.5">
      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-danger" />
      <span>
        <span className="font-semibold">Asks 30% up front.</span> <span className="text-muted-foreground">California caps a home-improvement deposit at $1,000 or 10%, whichever is less. Ask them to fix it before you sign.</span>
      </span>
    </p>
  </Shot>,
  // Your home's full history
  <Shot key="history">
    <p>
      <span className="font-semibold">14 permits</span> <span className="text-muted-foreground">on file, back to 1961.</span>
    </p>
    <p className="mt-0.5">
      <span className="font-semibold text-accent-soft-foreground">1 never got a final sign-off.</span> <span className="text-muted-foreground">Worth raising at every visit.</span>
    </p>
  </Shot>,
  // We watch your permit
  <Shot key="watch">
    <p className="flex items-start gap-2">
      <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      <span>
        <span className="font-semibold">Your permit moved today.</span> <span className="text-muted-foreground">Plan review is done. Next is the first inspection.</span>
      </span>
    </p>
  </Shot>,
];

export default function WhatWeDo() {
  return (
    <section aria-labelledby="what-we-do" className="rounded-3xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
        <h2 id="what-we-do" className="font-display text-[22px] font-semibold leading-tight tracking-[-0.015em]">
          What we do for you
        </h2>
        <span className="text-[12px] text-muted-foreground">Examples, from a made-up kitchen</span>
      </div>
      <ol className="mt-4 space-y-5">
        {OFFER.map((o, i) => (
          <li key={o.title} className="flex gap-3">
            <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-secondary text-[12px] font-semibold">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <p className="text-[16px] font-semibold leading-snug">{o.title}</p>
              <p className="mt-0.5 text-[14px] leading-snug text-muted-foreground">{o.line}</p>
              {SHOTS[i]}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
