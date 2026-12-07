// /find, under the three: the one paid thing, "we take it from here" ($49,
// docs/concierge.md). The names are free and stay free. What we sell is the
// weeks after them: the scope, the calls and visits, reading each bid, the
// home's history, and watching the permit. Said like a friend who's offering
// to do the legwork, not an ad. Words from OFFER, so the screen and the email
// after paying say the same thing.
import { MapPin } from "lucide-react";
import { CONCIERGE, OFFER, ONLY_HERE } from "../../../supabase/functions/_shared/concierge";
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
  const history =
    permits && address
      ? `All ${permits} permit${permits === 1 ? "" : "s"} on ${address}${since && permits > 1 ? `, back to ${since}` : ""}, with every inspection note. What to deal with first, and any of it to download.`
      : null;
  return (
    <section aria-labelledby="take-it-title" className={`rounded-3xl border border-border bg-card p-5 md:p-7 ${className}`}>
      <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{PROJECT_PRICE} · San José homes</p>
      <h2 id="take-it-title" className="mt-2 font-display text-[24px] font-semibold leading-[1.15] tracking-[-0.02em]">
        We found your three in seconds. <span className="text-muted-foreground">Let us take the weeks that come next.</span>
      </h2>
      <p className="mt-3 text-[16px] leading-relaxed text-foreground/80">
        Calling around. Getting each one out to see it. Making sure they all quote the same job, then working out what each bid really covers. That's the part that eats weeks, and it's the part we'd like to do for you.
      </p>

      <ol className="mt-5 border-t border-border">
        {OFFER.map((o, i) => (
          <li key={o.title} className="flex gap-3 border-b border-border py-3.5">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/10 text-[12px] font-semibold text-accent">{i + 1}</span>
            <span className="min-w-0">
              <span className="block text-[16px] font-semibold leading-snug">{o.title}</span>
              <span className="mt-0.5 block text-[14px] leading-snug text-muted-foreground">{(o.title === HISTORY && history) || o.line}</span>
            </span>
          </li>
        ))}
      </ol>

      <p className="mt-4 flex items-start gap-2 text-[14px] leading-snug text-foreground/80">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sage" /> {ONLY_HERE}
      </p>

      <p className="mt-5 flex flex-wrap items-baseline gap-x-2">
        <span className="font-display text-[28px] font-semibold leading-none tracking-[-0.02em]">{PROJECT_PRICE}</span>
        <span className="text-[15px] text-muted-foreground">once, for all of it. The history alone is {HOME_PRICE}.</span>
      </p>
      {CONCIERGE.guarantee && <p className="mt-2 text-[14px] leading-snug text-foreground/85">{CONCIERGE.guarantee}</p>}
      <p className="mt-4 text-[15px] leading-snug text-foreground/85">You still choose who to hire. We just make sure you're choosing between real numbers.</p>
      <p className="mt-3 text-[12px] leading-snug text-muted-foreground">Ranked by the city's permit records, not reviews. We don't vet or endorse anyone.</p>
    </section>
  );
}
