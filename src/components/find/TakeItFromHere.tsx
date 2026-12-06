// /find, under the three: the one paid thing, "we take it from here" ($49,
// docs/concierge.md). The names are free and stay free. This is the part that
// eats weeks: getting them to call back, come out and quote the same job, and
// knowing your own home's record before they do. Words from OFFER, so the
// screen and the email after paying say the same thing.
import { CONCIERGE, OFFER } from "../../../supabase/functions/_shared/concierge";
import { HOME_PRICE, PROJECT_PRICE } from "@/lib/billing";

const HISTORY = "Your home's full history";

type Props = {
  /** "12 Willow St": whose history comes with it. */
  address: string | null;
  /** Permits on file for this home, and the oldest year, once the record has loaded. */
  permits: number;
  since: number | null;
  className?: string;
};

export default function TakeItFromHere({ address, permits, since, className = "" }: Props) {
  // The history line in this home's own numbers, when we have them.
  const history = permits && address ? `All ${permits} permit${permits === 1 ? "" : "s"} on file for ${address}${since ? `, back to ${since}` : ""}. One download.` : null;
  return (
    <section aria-labelledby="take-it-title" className={`rounded-3xl border border-border bg-card p-5 md:p-7 ${className}`}>
      <h2 id="take-it-title" className="font-display text-[24px] font-semibold leading-[1.15] tracking-[-0.02em]">
        Finding them was the quick part. <span className="text-muted-foreground">Getting them out here is the slow one.</span>
      </h2>
      <p className="mt-3 text-[16px] leading-relaxed text-foreground/75">Voicemails. Callbacks a week later. Bids that don't line up. That's where the weeks go, and it's the part we take off your hands.</p>

      <ul className="mt-5 border-t border-border">
        {OFFER.map((o) => (
          <li key={o.title} className="border-b border-border py-3.5">
            <p className="text-[16px] font-semibold leading-snug">{o.title}</p>
            <p className="mt-0.5 text-[14px] leading-snug text-muted-foreground">{(o.title === HISTORY && history) || o.line}</p>
          </li>
        ))}
      </ul>

      <p className="mt-5 flex flex-wrap items-baseline gap-x-2">
        <span className="font-display text-[28px] font-semibold leading-none tracking-[-0.02em]">{PROJECT_PRICE}</span>
        <span className="text-[15px] text-muted-foreground">once, for all of it. The history alone is {HOME_PRICE}.</span>
      </p>
      {CONCIERGE.guarantee && <p className="mt-2 text-[14px] leading-snug text-foreground/85">{CONCIERGE.guarantee}</p>}
      <p className="mt-4 text-[12px] leading-snug text-muted-foreground">Ranked by the city's permit records, not reviews. We don't vet or endorse anyone. You choose who to hire.</p>
    </section>
  );
}
