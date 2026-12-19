// What they already paid for the history, shown as part of "we take it from here": three
// lines like a receipt, so the next step reads as the difference, not a new
// price. Shown only when the credit is real (projectCredit: a paid Stripe
// unlock of this home), and the checkout applies the same credit.
import { centsLabel, PROJECT_CENTS } from "@/lib/billing";

export default function CreditReceipt({ credit, className = "" }: { credit: number; className?: string }) {
  if (!credit) return null;
  return (
    <dl className={`rounded-2xl border border-border bg-background/70 px-4 py-3 text-[14px] ${className}`}>
      <div className="flex items-baseline justify-between gap-3">
        <dt className="text-muted-foreground">We take it from here</dt>
        <dd className="tabular-nums text-muted-foreground">{centsLabel(PROJECT_CENTS)}</dd>
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-3">
        <dt className="text-foreground/80">Your home's history, already paid</dt>
        <dd className="tabular-nums text-foreground/80">−{centsLabel(credit)}</dd>
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-3 border-t border-border pt-2">
        <dt className="font-semibold">Just the difference</dt>
        <dd className="font-semibold tabular-nums">{centsLabel(PROJECT_CENTS - credit)}</dd>
      </div>
    </dl>
  );
}
