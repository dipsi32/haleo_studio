// The bottom of the /house briefing, after the history: what brings you here, then
// who else should see this (docs/homepage.md, "Thirteenth pass"). The record
// suggests; the person confirms. Nothing here assumes a renovation just because
// the house has had one. Each answer opens the page made for it.
import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Share2 } from "lucide-react";
import { track } from "@/lib/analytics";
import { copyText } from "@/lib/copyText";
import { HOUSE_NEXT } from "@/lib/houseNextCopy";

type Props = {
  street: string;
  zip: string;
  /** Already told us (buyer or seller from the homepage): skip the question. */
  asked: boolean;
  /** The briefing as text with its link: for a partner, an agent, the contractor. */
  message: string;
  onProject: () => void;
  onKeep: () => void;
  onNeighbor: () => Promise<boolean>;
};

export default function HouseNext({ street, zip, asked, message, onProject, onKeep, onNeighbor }: Props) {
  const [shared, setShared] = useState(false);
  const [neighbor, setNeighbor] = useState(false);
  const q = new URLSearchParams({ street, zip });
  const pick = (intent: string) => track("house_intent_chosen", { intent });

  const share = async () => {
    track("house_briefing_shared", {});
    try {
      if (navigator.share) return void (await navigator.share({ text: message }));
      if (copyText(message)) {
        setShared(true);
        setTimeout(() => setShared(false), 2200);
      }
    } catch {
      /* closed the share sheet */
    }
  };

  const row = "group flex min-h-[72px] w-full items-center gap-4 py-4 text-left";
  const arrow = (
    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-border transition-smooth group-hover:border-foreground group-hover:bg-foreground group-hover:text-background">
      <ArrowRight className="h-4 w-4" />
    </span>
  );
  const body = (it: { title: string; line: string }) => (
    <span className="min-w-0 flex-1">
      <span className="block text-[17px] font-semibold leading-snug">{it.title}</span>
      <span className="mt-0.5 block text-[15px] leading-snug text-muted-foreground">{it.line}</span>
    </span>
  );
  const [curious, fix, hire, buy] = HOUSE_NEXT.intents;

  return (
    <div className="space-y-6">
      {!asked && (
        <section aria-labelledby="intent" className="rounded-3xl border border-border bg-card p-5 shadow-soft md:p-7">
          <h2 id="intent" className="font-display text-[26px] font-semibold leading-tight tracking-[-0.02em]">
            {HOUSE_NEXT.title}
          </h2>
          <p className="mt-1.5 text-[16px] leading-snug text-muted-foreground">{HOUSE_NEXT.sub}</p>
          <ul className="mt-3 divide-y divide-border border-t border-border">
            <li>
              <button
                type="button"
                className={row}
                onClick={() => {
                  pick("curious");
                  onKeep();
                }}
              >
                {body(curious)}
                {arrow}
              </button>
            </li>
            <li>
              <button
                type="button"
                className={row}
                onClick={() => {
                  pick("fix");
                  onProject();
                }}
              >
                {body(fix)}
                {arrow}
              </button>
            </li>
            <li>
              <Link to="/shortlist" className={row} onClick={() => pick("hire")}>
                {body(hire)}
                {arrow}
              </Link>
            </li>
            <li className="py-4">
              {body(buy)}
              <div className="mt-3 flex flex-wrap gap-2">
                {HOUSE_NEXT.buySell.map((b) => (
                  <Link
                    key={b.as}
                    to={`/house?${q}&as=${b.as}`}
                    onClick={() => pick(b.as)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border px-4 text-[15px] font-semibold transition-smooth hover:border-foreground"
                  >
                    {b.label} <ArrowRight className="h-4 w-4" />
                  </Link>
                ))}
              </div>
            </li>
          </ul>
        </section>
      )}

      <section aria-labelledby="share" className="rounded-3xl border border-accent/40 bg-accent/[0.08] p-6 shadow-soft md:p-8">
        <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#8a4a10]">{HOUSE_NEXT.share.eyebrow}</p>
        <h2 id="share" className="mt-2 font-display text-[26px] font-semibold leading-tight tracking-[-0.02em]">
          {HOUSE_NEXT.share.title}
        </h2>
        <p className="mt-2 text-[16px] leading-snug text-foreground/75">{HOUSE_NEXT.share.line}</p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <button type="button" onClick={share} className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-foreground px-6 text-[16px] font-semibold text-background transition-smooth hover:bg-foreground/90">
            {shared ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />} {shared ? HOUSE_NEXT.share.copied : HOUSE_NEXT.share.button}
          </button>
          <button
            type="button"
            onClick={async () => {
              if (await onNeighbor()) {
                setNeighbor(true);
                setTimeout(() => setNeighbor(false), 2200);
              }
            }}
            className="min-h-[44px] text-[15px] font-semibold text-foreground/80 underline decoration-border underline-offset-4 hover:text-foreground"
          >
            {neighbor ? HOUSE_NEXT.share.copied : HOUSE_NEXT.share.neighbor}
          </button>
        </div>
        <p className="mt-4 text-[13px] leading-snug text-muted-foreground">{HOUSE_NEXT.share.privacy}</p>
      </section>
    </div>
  );
}
