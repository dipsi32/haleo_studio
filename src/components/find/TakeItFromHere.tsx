// /find, right under the three names: the one paid thing, "we take it from
// here" ($49, docs/concierge.md). Said once, like a friend offering to do the
// legwork: what we'd do (OFFER, the same words as the email after paying),
// the price and the refund, and one button. The names stay free.
import { forwardRef } from "react";
import { ArrowRight } from "lucide-react";
import { CONCIERGE, OFFER } from "../../../supabase/functions/_shared/concierge";
import { centsLabel, PROJECT_CENTS, PROJECT_PRICE } from "@/lib/billing";
import CreditReceipt from "@/components/find/CreditReceipt";

const HISTORY = "Your home's full history";

type Props = {
  /** How many names they've picked; 0 disables the button. */
  count: number;
  onTake: () => void;
  /** "12 Willow St": whose history comes with it. */
  address: string | null;
  /** Permits on file for this home, and the oldest year, once the record has loaded. */
  permits: number;
  since: number | null;
  /** Cents they already paid for this home's history: it comes off (projectCredit). */
  credit?: number;
  /** "Visa •••• 4242": the card Stripe kept from their first payment. Paying is then one tap. */
  card?: string | null;
  className?: string;
};

/** The ref is the button, so the page can bring its sticky copy in once this one has scrolled away. */
const TakeItFromHere = forwardRef<HTMLButtonElement, Props>(function TakeItFromHere({ count, onTake, address, permits, since, credit = 0, card = null, className = "" }, ref) {
  const price = credit ? centsLabel(PROJECT_CENTS - credit) : PROJECT_PRICE;
  // The history line in this home's own numbers, when we have them.
  const history =
    permits && address ? `All ${permits} permit${permits === 1 ? "" : "s"} on ${address}${since && permits > 1 ? `, back to ${since}` : ""}, with every inspection result, to download.` : null;
  return (
    <section aria-labelledby="take-it-title" className={`rounded-3xl border border-border bg-card p-5 shadow-soft md:p-7 ${className}`}>
      <h2 id="take-it-title" className="font-display text-[24px] font-semibold leading-[1.15] tracking-[-0.02em]">
        You've got your {count === 1 ? "one" : count === 2 ? "two" : "three"}. <span className="text-muted-foreground">Now Haleo does the chasing.</span>
      </h2>
      <p className="mt-2.5 text-[16px] leading-relaxed text-foreground/80">
        The back-and-forth, the visits, the bids that never quite line up: this is the part that eats your evenings. Here's what Haleo takes off your plate.
      </p>

      <ol className="mt-5 space-y-3.5">
        {OFFER.map((o, i) => (
          <li key={o.title} className="flex gap-3">
            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent/10 text-[12px] font-semibold text-accent">{i + 1}</span>
            <span className="min-w-0">
              <span className="block text-[15px] font-semibold leading-snug">{o.title}</span>
              <span className="mt-0.5 block text-[14px] leading-snug text-muted-foreground">{(o.title === HISTORY && history) || o.line}</span>
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-6 border-t border-border pt-5">
        <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          {credit > 0 && <s className="font-display text-[20px] leading-none text-muted-foreground">{PROJECT_PRICE}</s>}
          <span className="font-display text-[30px] font-semibold leading-none tracking-[-0.02em]">{price}</span>
          <span className="text-[15px] text-foreground/80">{credit ? "for you, once, for all of it." : "once, for all of it."}</span>
        </p>
        {credit > 0 && (
          <>
            <p className="mt-1.5 text-[14px] leading-snug text-foreground/80">You already have this home's history, so it comes off.</p>
            <CreditReceipt credit={credit} className="mt-3" />
          </>
        )}
        {card && <p className="mt-2 text-[14px] leading-snug text-muted-foreground">One tap on your {card} when you're ready. No second checkout.</p>}
        {CONCIERGE.guarantee && <p className="mt-1.5 text-[14px] leading-snug text-muted-foreground">{CONCIERGE.guarantee}</p>}
        <button
          ref={ref}
          type="button"
          disabled={!count}
          onClick={onTake}
          className="mt-4 inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-foreground px-5 text-[16px] font-semibold text-background shadow-lift transition-smooth hover:bg-foreground/90 disabled:opacity-50"
        >
          {count ? `Yes, take it from here · ${price}` : "Pick who we should reach"} <ArrowRight className="h-4 w-4" />
        </button>
        <p className="mt-3 text-center text-[13px] leading-snug text-muted-foreground">You still choose who to hire. Rather call them yourself? Tap a name, that's free.</p>
      </div>
    </section>
  );
});

export default TakeItFromHere;
