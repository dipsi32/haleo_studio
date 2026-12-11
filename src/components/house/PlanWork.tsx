// The end of a home's history (/house/history): "Planning work on this home?"
// They've just read every permit on the house. The next useful thing is that
// contractors have a record like this too, and we read those the same way.
// One fact from this home's own record (permits without a final sign-off,
// worth raising at the first visit), then one button into the project
// questions with the address already filled in: never asked twice. When
// they've paid for this history, what comes next costs only the difference:
// the receipt says so, quietly, under the free step.
import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { track } from "@/lib/analytics";
import { unsigned, unsignedLine } from "@/lib/planWork";
import { projectAskUrl } from "@/lib/projectScope";
import CreditReceipt from "@/components/find/CreditReceipt";

type Row = { state: string; year?: number | null };

export default function PlanWork({ street, zip, rows, credit = 0, paidLabel, card = null }: { street: string; zip: string; rows: Row[]; credit?: number; paidLabel?: string; card?: string | null }) {
  const navigate = useNavigate();
  const loose = unsignedLine(rows);
  return (
    <section aria-labelledby="plan-work" className="mt-10 rounded-3xl border border-[#EBEBEB] bg-card p-5 shadow-soft md:p-7 print:hidden">
      <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-accent-soft-foreground">Planning work on this home?</p>
      <h2 id="plan-work" className="mt-2 font-display text-[22px] font-semibold leading-tight tracking-[-0.01em] md:text-[26px]">
        Every contractor has a record like this one. <span className="text-muted-foreground">We read theirs, too.</span>
      </h2>
      <p className="mt-3 text-[16px] leading-relaxed text-foreground/80">
        The same city files show who's done work like yours near here, and whether the city signed it off. Tell us what you're planning and we'll bring you the three who fit, ranked by their permit records, not reviews.
      </p>
      {loose && (
        <p className="mt-4 border-l-2 border-accent pl-3 text-[15px] leading-relaxed text-foreground/85">
          <span className="font-semibold">Before you hire:</span> {loose} Mention {unsigned(rows).n === 1 ? "it" : "them"} at the first visit, so {unsigned(rows).n === 1 ? "it's" : "they're"} part of the plan from the start.
        </p>
      )}
      <button
        type="button"
        onClick={() => {
          track("history_project_clicked", { unsigned: unsigned(rows).n, permits: rows.length });
          navigate(projectAskUrl(street, zip));
        }}
        className="mt-5 inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-foreground px-6 text-[16px] font-semibold text-background shadow-lift transition-smooth hover:bg-foreground/90 sm:w-auto"
      >
        Find contractors for this home <ArrowRight className="h-4 w-4" />
      </button>
      <p className="mt-2 text-[14px] text-muted-foreground">Free. You won't type this address again.</p>
      {credit > 0 && (
        <div className="mt-6 border-t border-border pt-5">
          <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-accent-soft-foreground">Your {paidLabel ?? "payment"} already counts</p>
          <p className="mt-1.5 text-[15px] leading-relaxed text-foreground/80">
            Once you've picked your three, Haleo can do the chasing: text each one your brief, set up the visits, and take every bid apart. This history is part of that, so you'd only pay the difference.
          </p>
          <CreditReceipt credit={credit} className="mt-3 max-w-sm" />
          {card && <p className="mt-2 text-[14px] text-muted-foreground">One tap on your {card}. No second checkout.</p>}
        </div>
      )}
    </section>
  );
}
