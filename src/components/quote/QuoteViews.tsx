// The two answers on /proposal. Each leads with one plain verdict and one next
// step; everything else is a row that opens a sheet.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { track } from "@/lib/analytics";
import {
  fmtMoney,
  licenseLine,
  paymentRead,
  permitLine,
  priceRead,
  questionsToAsk,
  quoteVerdict,
  rangeLine,
} from "@/lib/quoteReview";
import { Card, Eyebrow, Headline, Row, RowList, SourceBadge, StickyAction } from "./QuoteBits";
import QuoteDetails, { type Section } from "./QuoteDetails";
import type { ContractResult, PricingResult } from "./types";

type FooterProps = {
  canCompare: boolean;
  onFindContractors: () => void;
  onNew: () => void;
};

function useSheet(step: "price" | "full") {
  const [section, setSection] = useState<Section | null>(null);
  const open = (s: Section) => {
    setSection(s);
    if (s === "message") track("quote_questions_opened", { step });
    else track("quote_detail_opened", { step, section: s });
  };
  return { section, open, close: () => setSection(null) };
}

const Footer = ({ canCompare, onFindContractors, onNew }: FooterProps) => (
  <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-2 text-sm">
    {canCompare && (
      <Link to="/proposal/compare" className="text-accent hover:underline">
        Compare with other bids
      </Link>
    )}
    <button type="button" onClick={onFindContractors} className="text-accent hover:underline">
      Find other contractors
    </button>
    <button type="button" onClick={onNew} className="text-muted-foreground hover:text-foreground">
      Check another quote
    </button>
  </div>
);

// ─── Step 1: the price ────────────────────────────────────────────────

export function PriceView({
  pricing,
  onCheckFinePrint,
  error,
  ...footer
}: FooterProps & { pricing: PricingResult; onCheckFinePrint: () => void; error: string | null }) {
  const sheet = useSheet("price");
  const read = priceRead(pricing);
  const range = rangeLine(pricing);
  const ep = pricing.extractedProposal;
  const shown = useRef(false);
  useEffect(() => {
    if (shown.current) return;
    shown.current = true;
    track("quote_review_shown", { step: "price", verdict: pricing.proposalAnalysis?.verdict ?? null });
  }, [pricing]);

  return (
    <motion.div key="price" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div>
        <Eyebrow>Quote check{ep?.contractorName ? ` · ${ep.contractorName}` : ""}</Eyebrow>
        {read ? <Headline lead={read.lead} turn={read.turn} /> : <Headline lead="We read your quote." turn="Here's the price." />}
        {range && (
          <p className="mt-3 text-[16px] leading-relaxed text-muted-foreground">
            {range} <SourceBadge source="ours" />
          </p>
        )}
        {read?.note && <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">{read.note}</p>}
      </div>

      <Card>
        <p className="text-[15px] font-semibold text-foreground">Next: the fine print</p>
        <p className="mt-1 text-[14px] leading-relaxed text-muted-foreground">
          Price is one part. We'll check their license with the state, their San José permits and the payment terms. No new upload.
        </p>
        {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
      </Card>

      <RowList title="More about this price">
        {ep && (
          <Row
            title="What they quoted"
            sub={`${fmtMoney(ep.totalCost)}${ep.lineItems?.length ? ` · ${ep.lineItems.length} line items` : ""}`}
            badge="theirs"
            onClick={() => sheet.open("quoted")}
          />
        )}
        <Row title="How we got the range" sub="Sources and how sure we are" onClick={() => sheet.open("range")} />
        {pricing.haleoInsight && <Row title="Our read on the price" onClick={() => sheet.open("read")} />}
        {pricing.comparableProjects?.length > 0 && (
          <Row title="A nearby permit like this" sub={pricing.comparableProjects[0].address} badge="record" onClick={() => sheet.open("comparable")} />
        )}
      </RowList>

      <Footer {...footer} />

      <StickyAction hint="License, permits and payment terms, from the same upload.">
        <Button onClick={onCheckFinePrint} size="lg" className="w-full rounded-full px-6">
          Check the fine print <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </StickyAction>

      <QuoteDetails section={sheet.section} onClose={sheet.close} pricing={pricing} contract={null} contractorName={ep?.contractorName || ""} questions={[]} />
    </motion.div>
  );
}

// ─── Step 2: the full review ──────────────────────────────────────────

export function FullView({
  pricing,
  contract,
  saved,
  signedIn,
  ...footer
}: FooterProps & { pricing: PricingResult | null; contract: ContractResult; saved: boolean; signedIn: boolean }) {
  const sheet = useSheet("full");
  const ex = contract.extracted || {};
  const name: string = ex.contractor_name && ex.contractor_name !== "Unknown" ? ex.contractor_name : pricing?.extractedProposal?.contractorName || "";
  const verdict = quoteVerdict(contract.red_flags);
  const price = priceRead(pricing);
  const questions = useMemo(() => questionsToAsk(contract.questions_to_ask, ex.payment_schedule), [contract.questions_to_ask, ex.payment_schedule]);
  const top = questions.slice(0, 3);
  const license = licenseLine(contract.license_verification);
  const permits = permitLine(contract.permit_intelligence?.stats);
  const pay = paymentRead(ex.payment_schedule);
  const flags = contract.red_flags || [];
  const toFix = flags.filter((f) => f.severity !== "notice");
  const good = (contract.insights || []).filter((i) => i.type === "positive");
  const shown = useRef(false);
  useEffect(() => {
    if (shown.current) return;
    shown.current = true;
    track("quote_review_shown", { step: "full", tone: verdict.tone, to_fix: verdict.count, questions: questions.length });
  }, [verdict.tone, verdict.count, questions.length]);

  return (
    <motion.div key="full" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div>
        <Eyebrow>Quote review{name ? ` · ${name}` : ""}</Eyebrow>
        <Headline lead={verdict.lead} turn={verdict.turn} />
        {price && pricing && (
          <p className="mt-3 text-[16px] leading-relaxed text-muted-foreground">
            The price, {fmtMoney(pricing.proposalAnalysis.providedCost)}, is {price.turn.replace(/\.$/, "")} for similar jobs. <SourceBadge source="ours" />
          </p>
        )}
      </div>

      {top.length > 0 && (
        <Card>
          <p className="text-[15px] font-semibold text-foreground">Ask before you sign</p>
          <ol className="mt-3 space-y-3">
            {top.map((q, i) => (
              <li key={i} className="flex gap-3 text-[15px] leading-snug text-foreground">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/10 text-[12px] font-semibold text-accent">{i + 1}</span>
                <span>{q}</span>
              </li>
            ))}
          </ol>
          {questions.length > top.length && (
            <p className="mt-3 text-[14px] text-muted-foreground">
              +{questions.length - top.length} more in the message we wrote for you.
            </p>
          )}
        </Card>
      )}

      <RowList title="What we checked">
        {toFix.length > 0 && (
          <Row
            title={`What to sort out (${toFix.length})`}
            sub={toFix.slice(0, 2).map((f) => f.title).join(" · ")}
            tone={flags.some((f) => f.severity === "critical") ? "stop" : "watch"}
            onClick={() => sheet.open("fix")}
          />
        )}
        {good.length > 0 && (
          <Row title={`What checks out (${good.length})`} sub={good.slice(0, 2).map((g) => g.title).join(" · ")} tone="good" onClick={() => sheet.open("good")} />
        )}
        {price && <Row title="Price" sub={price.short} tone={price.tone === "good" ? "good" : "watch"} badge="ours" onClick={() => sheet.open("range")} />}
        <Row title="License" sub={license.text} tone={license.tone} badge={license.source} onClick={() => sheet.open("license")} />
        <Row title="Permit history" sub={permits.text} tone={permits.tone} badge="record" onClick={() => sheet.open("permits")} />
        <Row
          title="Payment and timeline"
          sub={pay.text ? (pay.frontLoaded ? `${pay.text} (a lot up front)` : pay.text) : "No payment schedule on the quote"}
          tone={!pay.text || pay.frontLoaded ? "watch" : "neutral"}
          badge="theirs"
          onClick={() => sheet.open("payment")}
        />
      </RowList>

      <RowList title="More">
        {contract.next_actions?.length > 0 && <Row title="Your checklist" sub={`${contract.next_actions.length} steps before work starts`} onClick={() => sheet.open("checklist")} />}
        {pricing?.extractedProposal && <Row title="What they quoted" sub="Line items and totals" onClick={() => sheet.open("quoted")} />}
        <Row title="Everything we read" sub="Every term we found, and what's missing" onClick={() => sheet.open("everything")} />
        {contract.risk_score?.overall ? <Row title="How the fine print scored" onClick={() => sheet.open("score")} /> : null}
      </RowList>

      <p className="text-center text-[14px] text-muted-foreground">
        {signedIn ? (
          <>
            {saved ? "Saved to " : "Saving to "}
            <Link to="/my-reports" className="text-accent hover:underline">
              My reports
            </Link>
            .
          </>
        ) : (
          "Sign in to keep this review and find it later."
        )}
      </p>

      <Footer {...footer} />

      <p className="text-center text-[12px] leading-relaxed text-muted-foreground/80">
        Read from your quote and public records. Not legal or professional advice. Check anything important with the contractor and the city.
      </p>

      {questions.length > 0 && (
        <StickyAction hint={`${questions.length} questions, already written.`}>
          <Button onClick={() => sheet.open("message")} size="lg" className="w-full rounded-full px-6">
            <Send className="mr-2 h-4 w-4" /> Send these questions
          </Button>
        </StickyAction>
      )}

      <QuoteDetails section={sheet.section} onClose={sheet.close} pricing={pricing} contract={contract} contractorName={name} questions={questions} />
    </motion.div>
  );
}
