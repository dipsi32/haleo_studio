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
  <div className="mt-2 rounded-xl border border-border bg-background px-3.5 py-3 text-[14px] leading-snug">{children}</div>
);

/** One small picture per OFFER step, in the same order. */
const SHOTS = [
  // We write your scope
  <Shot key="scope">
    <p>
      <span className="font-semibold">Kitchen:</span> <span className="text-muted-foreground">open the wall to the dining room, keep the sink, new cabinets.</span>
    </p>
  </Shot>,
  // We get the bids in
  <Shot key="bids">
    <ul className="space-y-1.5">
      <li className="flex items-start gap-2"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage" strokeWidth={2.5} /><span className="shrink-0 whitespace-nowrap font-semibold">Contractor A</span><span className="text-muted-foreground">Visit Tue 10am</span></li>
      <li className="flex items-start gap-2"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage" strokeWidth={2.5} /><span className="shrink-0 whitespace-nowrap font-semibold">Contractor B</span><span className="text-muted-foreground">Bid in</span></li>
      <li className="flex items-start gap-2"><Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" /><span className="shrink-0 whitespace-nowrap font-semibold">Contractor C</span><span className="text-muted-foreground">We're following up</span></li>
    </ul>
  </Shot>,
  // We read every bid as it lands
  <Shot key="read">
    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
      <span className="whitespace-nowrap font-semibold">Contractor B · $84,200</span>
      <span className="text-[12px] text-muted-foreground">Higher than most here</span>
    </div>
    <div className="relative mt-2 grid h-1.5 grid-cols-3 gap-0.5" aria-hidden>
      <span className="rounded-l-full bg-sage" />
      <span className="bg-accent" />
      <span className="rounded-r-full bg-danger" />
      <span className="absolute -top-1 h-3.5 w-1 rounded-full bg-foreground" style={{ left: "72%" }} />
    </div>
    <p className="mt-2.5 flex items-start gap-1.5">
      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-danger" />
      <span>
        <span className="font-semibold">Asks 30% up front.</span> <span className="text-muted-foreground">California caps deposits at $1,000 or 10%, whichever is less.</span>
      </span>
    </p>
  </Shot>,
  // Your home's full history
  <Shot key="history">
    <p>
      <span className="font-semibold">14 permits</span> <span className="text-muted-foreground">back to 1961.</span>{" "}
      <span className="font-semibold text-accent-soft-foreground">1 never signed off.</span>
    </p>
  </Shot>,
  // We watch your permit
  <Shot key="watch">
    <p className="flex items-start gap-2">
      <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      <span>
        <span className="font-semibold">Your permit moved today.</span> <span className="text-muted-foreground">Plan review is done.</span>
      </span>
    </p>
  </Shot>,
];

export default function WhatWeDo() {
  return (
    <section aria-labelledby="what-we-do" className="border-t border-border pt-8 sm:rounded-3xl sm:border sm:bg-card sm:p-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
        <h2 id="what-we-do" className="font-display text-[22px] font-semibold leading-tight tracking-[-0.015em]">
          What $49 gets you
        </h2>
        <span className="text-[12px] text-muted-foreground">Made-up examples</span>
      </div>
      <ol className="mt-5 space-y-5">
        {OFFER.map((o, i) => (
          <li key={o.title}>
            <p className="flex items-center gap-3 text-[16px] font-semibold leading-snug">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-secondary text-[12px] font-semibold">{i + 1}</span>
              {o.title}
            </p>
            {/* On a phone the example takes the full width; beside the number from sm up. */}
            <div className="sm:pl-9">{SHOTS[i]}</div>
          </li>
        ))}
      </ol>
    </section>
  );
}
