// For the homeowner only, beside the request preview (never in the email):
// we already pulled their home's whole permit history, and they can keep it
// as one PDF instead of looking each permit up on the city's site. Same words
// as HistoryUnlock and the homepage's "Inside a home's history".
import { ArrowUpRight, ScrollText } from "lucide-react";
import { HOME_PRICE } from "@/lib/billing";

type Props = { permits: number; loose: number; since: number | null; href: string; onOpen?: () => void };

export default function HistoryOffer({ permits, loose, since, href, onOpen }: Props) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onOpen}
      className="group mt-4 flex items-start gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft transition-smooth hover:border-foreground/30"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-soft-foreground">
        <ScrollText className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">For you · not sent to contractors</span>
        <span className="mt-1 block text-[15.5px] font-medium leading-snug text-foreground">
          We pulled your home's whole permit history: {permits} permit{permits === 1 ? "" : "s"}
          {since ? `, back to ${since}` : ""}.
        </span>
        <span className="mt-1 block text-[13.5px] leading-snug text-muted-foreground">
          Every project on record, with the city's inspection notes{loose ? `, including the ${loose} never signed off` : ""}. Get all of it in one PDF for {HOME_PRICE}, one time, without looking up each permit on the city's site.
        </span>
        <span className="mt-2 inline-flex items-center gap-1 text-[14px] font-semibold text-accent-soft-foreground underline-offset-4 group-hover:underline">
          See your home's history <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
      </span>
    </a>
  );
}
