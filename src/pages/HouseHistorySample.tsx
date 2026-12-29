// /house/history/sample: "See a sample home's history". A made-up home
// (src/lib/sampleHistory.ts), drawn exactly like a real unlocked history, so
// people see what they'd get without anyone's real address on screen. It says
// it's a sample at the top, and ends with the way to their own home's.
import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import Logo from "@/components/Logo";
import HistoryRows from "@/components/house/HistoryRows";
import { ON_SCREEN } from "@/lib/historyFold";
import { track } from "@/lib/analytics";
import { HOME_LIST_PRICE, HOME_PRICE, HOME_PROMO } from "@/lib/billing";
import { historyCounts } from "@/lib/findFlow";
import { SAMPLE_HOME, SAMPLE_ROWS } from "@/lib/sampleHistory";

const rows = SAMPLE_ROWS;
const inspections = rows.reduce((n, x) => n + x.detail.inspections.length, 0);
const docs = rows.reduce((n, x) => n + x.docs.length, 0);
const since = Math.min(...rows.map((x) => x.year ?? 9999));

export default function HouseHistorySample() {
  const [params] = useSearchParams();
  const as = params.get("as");
  const yours = `/house${as === "buyer" || as === "seller" ? `?as=${as}` : ""}`;
  useEffect(() => {
    track("house_history_sample_opened", { as: as ?? "owner" });
  }, [as]);

  return (
    <div className="min-h-screen bg-cream">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4 sm:px-6">
        <Logo />
      </header>
      <main className="mx-auto max-w-3xl px-5 pb-24 sm:px-6">
        <p className="inline-flex rounded-full bg-accent-soft px-3 py-1 text-[13px] font-semibold text-accent-soft-foreground">Sample · a made-up home, so no one's real address is shown</p>
        <p className="mt-5 text-[12px] font-semibold uppercase tracking-[0.1em] text-accent-soft-foreground">A home's history · City of San José records</p>
        <h1 className="mt-2 font-display text-[26px] font-semibold leading-[1.15] tracking-[-0.02em]">
          {SAMPLE_HOME.place} <span className="text-muted-foreground">· {SAMPLE_HOME.area}</span>
        </h1>
        <p className="mt-2 text-[16px] text-foreground/75">{historyCounts({ permits: rows.length, inspections, docs, since })}.</p>

        {/* The kind of thing a history turns up, said once, before the list. */}
        <p className="mt-5 border-l-2 border-accent pl-3 text-[15px] leading-relaxed text-foreground/85">
          <span className="font-semibold">The kind of thing it turns up:</span> the 2016 reroof passed its sheathing check, but nobody ever asked for the final inspection, so the permit expired. Now you'd know before a buyer or a contractor finds it.
        </p>

        <div className="mt-8">
          <HistoryRows rows={rows} onScreen={ON_SCREEN} />
        </div>

        <section className="mt-10 rounded-3xl border border-[#EBEBEB] bg-card p-5 shadow-soft md:p-7">
          <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-accent-soft-foreground">Your home has one too</p>
          <h2 className="mt-2 font-display text-[22px] font-semibold leading-tight tracking-[-0.01em] md:text-[26px]">
            Every permit and inspection result on your home. <span className="text-muted-foreground">One page, one PDF.</span>
          </h2>
          <p className="mt-3 text-[16px] leading-relaxed text-foreground/80">Looking your home up is free. The full history, with a link to each of the city's documents, is <s>{HOME_LIST_PRICE}</s> {HOME_PRICE} per home, a {HOME_PROMO}. It's kept in your Haleo account.</p>
          <Link
            to={yours}
            onClick={() => track("house_history_sample_cta", { as: as ?? "owner" })}
            className="mt-5 inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-foreground px-6 text-[16px] font-semibold text-background shadow-lift transition-smooth hover:bg-foreground/90 sm:w-auto"
          >
            Look up your home <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
        <p className="mt-8 text-[12px] text-muted-foreground">A sample, made up to show what a home's history holds. Names, permit numbers and dates are invented. Haleo doesn't vet, endorse or rate anyone.</p>
      </main>
    </div>
  );
}
