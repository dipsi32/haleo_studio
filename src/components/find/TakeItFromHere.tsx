// /find, under the three: the one paid thing, "we take it from here" ($49,
// docs/concierge.md). The names are free and stay free. What we sell is the
// weeks after them: the scope, the calls and visits, reading each bid, the
// home's history, and watching the permit. Said like a friend who's offering
// to do the legwork, not an ad. Words from OFFER, so the screen and the email
// after paying say the same thing.
//
// Two pieces, so the ask comes first and the detail never stands in its way:
//   OfferAsk: right under the names. One question, one button, the refund.
//   TakeItFromHere (default): further down, after the story. What the $49 covers.
import { forwardRef } from "react";
import { ArrowRight, MapPin } from "lucide-react";
import { CONCIERGE, OFFER, ONLY_HERE } from "../../../supabase/functions/_shared/concierge";
import { HOME_PRICE, PROJECT_PRICE } from "@/lib/billing";

const HISTORY = "Your home's full history";

type AskProps = {
  /** "your kitchen": what they'll come out to see. */
  space: string;
  /** How many they've picked. */
  count: number;
  onTake: () => void;
  className?: string;
};

/** The ask, the moment they have their names. The ref lets the page hide its sticky button while this one is on screen. */
export const OfferAsk = forwardRef<HTMLButtonElement, AskProps>(function OfferAsk({ space, count, onTake, className = "" }, ref) {
  const WORD = ["", "", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  const them = count === 1 ? "them" : count === 2 ? "both" : `all ${WORD[count] ?? count}`;
  return (
    <section aria-labelledby="offer-ask" className={`rounded-3xl bg-foreground p-5 text-background md:p-6 ${className}`}>
      <h2 id="offer-ask" className="font-display text-[22px] font-semibold leading-[1.2] tracking-[-0.01em]">
        Want us to take it from here?
      </h2>
      <p className="mt-2 text-[15px] leading-relaxed text-background/75">
        We call {them}, get them out to see {space}, and make sure every bid prices the same job. You just pick.
      </p>
      <button
        ref={ref}
        type="button"
        disabled={!count}
        onClick={onTake}
        className="mt-4 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-background px-5 text-[16px] font-semibold text-foreground transition-smooth hover:bg-background/90 disabled:opacity-50"
      >
        {count ? `Yes, take it from here · ${PROJECT_PRICE}` : "Pick who we should reach"} <ArrowRight className="h-4 w-4" />
      </button>
      <p className="mt-2.5 text-center text-[13px] leading-snug text-background/65">
        {CONCIERGE.guarantee ? `${CONCIERGE.guarantee.replace(/\.$/, "")}. ` : ""}Or tap a name and call them yourself, free.
      </p>
    </section>
  );
});

type Props = {
  /** "12 Willow St": whose history comes with it. */
  address: string | null;
  /** Permits on file for this home, and the oldest year, once the record has loaded. */
  permits: number;
  since: number | null;
  className?: string;
};

/** What the $49 covers, in the order it happens. Read after the story, by the ones who want the detail. */
export default function TakeItFromHere({ address, permits, since, className = "" }: Props) {
  // The history line in this home's own numbers, when we have them.
  const history =
    permits && address
      ? `All ${permits} permit${permits === 1 ? "" : "s"} on ${address}${since && permits > 1 ? `, back to ${since}` : ""}, with every inspection note, to download.`
      : null;
  return (
    <section aria-labelledby="take-it-title" className={`rounded-3xl border border-border bg-card p-5 md:p-7 ${className}`}>
      <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">What {PROJECT_PRICE} covers</p>
      <h2 id="take-it-title" className="mt-2 font-display text-[22px] font-semibold leading-[1.2] tracking-[-0.01em]">
        Finding them took seconds. <span className="text-muted-foreground">We'll take the weeks after.</span>
      </h2>

      <ol className="mt-4 border-t border-border">
        {OFFER.map((o, i) => (
          <li key={o.title} className="flex gap-3 border-b border-border py-3">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/10 text-[12px] font-semibold text-accent">{i + 1}</span>
            <span className="min-w-0">
              <span className="block text-[15px] font-semibold leading-snug">{o.title}</span>
              <span className="mt-0.5 block text-[14px] leading-snug text-muted-foreground">{(o.title === HISTORY && history) || o.line}</span>
            </span>
          </li>
        ))}
      </ol>

      <p className="mt-4 text-[15px] leading-snug text-foreground/85">
        <span className="font-semibold">{PROJECT_PRICE} once</span> for all of it (the history alone is {HOME_PRICE}). You still choose who to hire.
      </p>
      <p className="mt-3 flex items-start gap-2 text-[13px] leading-snug text-muted-foreground">
        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage" /> {ONLY_HERE} Ranked by the city's permit records, not reviews. We don't vet or endorse anyone.
      </p>
    </section>
  );
}
