// Everything behind a tap on the quote review. One sheet at a time
// (DetailSheet: bottom sheet on phones, side panel on a computer).
import { useState } from "react";
import { Check, Copy, ExternalLink, Mail, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import DetailSheet from "@/components/house/DetailSheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import {
  fmtMoney,
  given,
  paymentRead,
  questionMessage,
  rangePosition,
  rangeSources,
  readSentences,
  sourceOf,
} from "@/lib/quoteReview";
import { Field, SourceBadge } from "./QuoteBits";
import type { ContractResult, PricingResult, RedFlag } from "./types";

export type Section =
  | "quoted"
  | "range"
  | "read"
  | "comparable"
  | "fix"
  | "good"
  | "license"
  | "permits"
  | "payment"
  | "checklist"
  | "everything"
  | "score"
  | "message";

const TITLES: Record<Section, string> = {
  quoted: "What they quoted",
  range: "How we got the range",
  read: "Our read on the price",
  comparable: "A nearby permit like this",
  fix: "What to sort out",
  good: "What checks out",
  license: "Their license",
  permits: "Their San José permits",
  payment: "Payment and timeline",
  checklist: "Your checklist",
  everything: "Everything we read",
  score: "How the fine print scored",
  message: "Your questions, ready to send",
};

type Props = {
  section: Section | null;
  onClose: () => void;
  pricing: PricingResult | null;
  contract: ContractResult | null;
  contractorName: string;
  questions: string[];
};

export default function QuoteDetails({ section, onClose, pricing, contract, contractorName, questions }: Props) {
  return (
    <DetailSheet open={section !== null} onOpenChange={(o) => !o && onClose()} title={section ? TITLES[section] : ""}>
      {section && <Body section={section} pricing={pricing} contract={contract} contractorName={contractorName} questions={questions} />}
    </DetailSheet>
  );
}

const Note = ({ children }: { children: React.ReactNode }) => <p className="mt-4 text-[14px] leading-relaxed text-muted-foreground">{children}</p>;
const Empty = ({ children }: { children: React.ReactNode }) => <p className="text-sm text-muted-foreground">{children}</p>;

function Body({ section, pricing, contract, contractorName, questions }: Omit<Props, "onClose" | "section"> & { section: Section }) {
  const ep = pricing?.extractedProposal;
  const ex = contract?.extracted || {};
  switch (section) {
    case "quoted": {
      if (!ep) return <Empty>We couldn't read the line items from this quote.</Empty>;
      return (
        <div>
          <SourceBadge source="theirs" />
          <div className="mt-3">
            <Field label="Contractor" value={ep.contractorName || "Not on the quote"} />
            <Field label="Total" value={fmtMoney(ep.totalCost)} />
            {ep.spaceType && <Field label="Project" value={<span className="capitalize">{[ep.spaceType, ep.scope].filter(Boolean).join(", ")}</span>} />}
            {ep.zipCode && <Field label="ZIP" value={ep.zipCode} />}
            {ep.squareFootage ? <Field label="Area" value={`${ep.squareFootage} sq ft`} /> : null}
          </div>
          {ep.lineItems?.length > 0 && (
            <>
              <p className="mt-5 text-[14px] font-semibold text-muted-foreground">Line items</p>
              <div className="mt-1">
                {ep.lineItems.map((li, i) => (
                  <Field
                    key={i}
                    label={li.item}
                    value={
                      <>
                        {fmtMoney(li.cost)}
                        {/allowance/i.test(li.item) && <span className="block text-[12px] font-normal text-amber-700">Allowance: the final cost depends on what you pick</span>}
                      </>
                    }
                  />
                ))}
              </div>
            </>
          )}
          {ep.summary && <Note>{ep.summary}</Note>}
        </div>
      );
    }
    case "range": {
      if (!pricing) return <Empty>No price range for this quote.</Empty>;
      const { low, high, average } = pricing.marketRange;
      const cost = pricing.proposalAnalysis?.providedCost ?? ep?.totalCost ?? 0;
      const srcs = rangeSources(pricing.sources, pricing.dataSource);
      return (
        <div>
          <SourceBadge source="ours" />
          <div className="mt-4 flex justify-between text-[12px] text-muted-foreground">
            <span>{fmtMoney(low)}</span>
            <span>typical {fmtMoney(average)}</span>
            <span>{fmtMoney(high)}</span>
          </div>
          <div className="relative mt-1 h-2.5 rounded-full bg-sage/20">
            <span
              className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-foreground shadow"
              style={{ left: `${rangePosition(cost, low, high)}%` }}
              aria-label={`Your quote, ${fmtMoney(cost)}`}
            />
          </div>
          <p className="mt-2 text-[14px] text-foreground">Your quote: {fmtMoney(cost)}</p>
          <p className="mt-5 text-[14px] font-semibold text-foreground">
            Built from {srcs.length} source{srcs.length === 1 ? "" : "s"}
          </p>
          <ul className="mt-2 space-y-1.5 text-[14px] text-muted-foreground">
            {srcs.map((s) => (
              <li key={s.name}>
                {s.detail ? <span className="font-semibold text-foreground">{s.detail}</span> : null}
                {s.detail ? " from " : ""}
                {s.name}
              </li>
            ))}
          </ul>
          {pricing.confidence === "low" && <Note>We found limited local data for this exact job. Treat the range as a rough guide.</Note>}
          <Note>A range to help you talk price, not an appraisal. Your job's details can move it either way.</Note>
        </div>
      );
    }
    case "read": {
      const lines = readSentences(pricing?.haleoInsight || pricing?.proposalAnalysis?.reasoning);
      if (!lines.length) return <Empty>No written read for this quote.</Empty>;
      return (
        <div>
          <SourceBadge source="ours" />
          <div className="mt-3 space-y-2.5">
            {lines.map((s, i) => (
              <p key={i} className="text-[15px] leading-relaxed text-foreground">
                {s}
              </p>
            ))}
          </div>
        </div>
      );
    }
    case "comparable": {
      const p = pricing?.comparableProjects?.[0];
      if (!p) return <Empty>No close match in the permit records.</Empty>;
      return (
        <div>
          <SourceBadge source="record" />
          <div className="mt-3">
            <Field label="Where" value={p.address} />
            <Field label="Permit value" value={fmtMoney(p.cost)} />
            <Field label="Work" value={p.workDescription || p.type} />
            {p.squareFootage ? <Field label="Area" value={`${p.squareFootage.toLocaleString()} sq ft`} /> : null}
            <Field label="Status" value={p.status} />
            {p.daysToComplete ? <Field label="Took" value={`About ${Math.round(p.daysToComplete / 7)} weeks`} /> : null}
            {p.completionDate ? <Field label="Finished" value={new Date(p.completionDate).getFullYear()} /> : null}
          </div>
          <Note>The closest match we found in City of San José permit records. Permit values are what was declared to the city, which can differ from what the owner paid.</Note>
        </div>
      );
    }
    case "fix": {
      const flags = contract?.red_flags || [];
      if (!flags.length) return <Empty>Nothing to sort out that we could see.</Empty>;
      return (
        <div className="space-y-3">
          {flags.map((f, i) => (
            <FlagCard key={i} flag={f} />
          ))}
        </div>
      );
    }
    case "good": {
      const list = (contract?.insights || []).filter((i) => i.type !== "neutral");
      if (!list.length) return <Empty>Nothing stood out either way.</Empty>;
      return (
        <ul className="space-y-3">
          {list.map((ins, i) => (
            <li key={i} className="rounded-xl border border-border p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[15px] font-semibold text-foreground">{ins.title}</p>
                <SourceBadge source={sourceOf(ins.source)} />
              </div>
              <p className="mt-1 text-[14px] leading-relaxed text-muted-foreground">{ins.detail}</p>
            </li>
          ))}
        </ul>
      );
    }
    case "license": {
      const l = contract?.license_verification || {};
      if (l.status === "not_checked")
        return (
          <div>
            <SourceBadge source="theirs" />
            <p className="mt-3 text-[15px] text-foreground">We didn't find a license number on the quote, so we couldn't check it.</p>
            <Note>Ask them for it. You can look it up yourself on the state's license board site.</Note>
          </div>
        );
      if (l.status === "error" || l.status === "lookup_failed" || l.status === "invalid_number")
        return <Empty>{l.message || "We couldn't check this license automatically. You can look it up on the state's license board site."}</Empty>;
      return (
        <div>
          <SourceBadge source="record" />
          <div className="mt-3">
            {l.license_number && <Field label="License" value={l.license_number} />}
            {l.business_name && <Field label="Business" value={l.business_name} />}
            {l.status && <Field label="Status" value={<span className={l.is_active ? "text-sage" : "text-[hsl(var(--danger))]"}>{l.status}</span>} />}
            {l.classification && <Field label="Licensed for" value={l.classification} />}
            {l.expire_date && <Field label="Expires" value={l.expire_date} />}
            {l.workers_comp && <Field label="Workers' comp" value={l.workers_comp} />}
            {l.complaint_count > 0 && <Field label="Complaints" value={`${l.complaint_count} on file`} />}
          </div>
          {l.detail_url && (
            <a href={l.detail_url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1 text-sm text-accent hover:underline">
              See it on the state board's site <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      );
    }
    case "permits": {
      const pi = contract?.permit_intelligence;
      const stats = pi?.stats;
      const list = pi?.permits || [];
      return (
        <div>
          <SourceBadge source="record" />
          {stats?.total_permits > 0 ? (
            <div className="mt-3">
              <Field label="Permits under this name" value={stats.total_permits} />
              {stats.finaled_percentage !== undefined && <Field label="Signed off by inspectors" value={`${stats.finaled_percentage}%`} />}
              {stats.avg_duration_weeks ? <Field label="Typical length" value={`About ${stats.avg_duration_weeks} weeks`} /> : null}
              {stats.years_active ? <Field label="Active in San José" value={`About ${stats.years_active} years`} /> : null}
            </div>
          ) : (
            <p className="mt-3 text-[15px] text-foreground">
              We didn't find San José permits under “{contractorName || "this name"}”. They may work in other cities or file under a different business name. Worth asking.
            </p>
          )}
          {list.length > 0 && (
            <ul className="mt-4 space-y-2">
              {list.map((p, i) => (
                <li key={i} className="rounded-xl border border-border p-3 text-[14px]">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-foreground">{p.permit_number}</span>
                    <span className={cn("text-[12px]", p.status === "Finaled" ? "text-sage" : "text-muted-foreground")}>{p.status === "Finaled" ? "Signed off" : p.status}</span>
                  </div>
                  <p className="mt-0.5 text-muted-foreground">{p.description}</p>
                </li>
              ))}
            </ul>
          )}
          <Note>From the City of San José's open permit data (data.sanjoseca.gov).</Note>
        </div>
      );
    }
    case "payment": {
      const pay = paymentRead(ex.payment_schedule);
      const roadmap = contract?.roadmap || [];
      return (
        <div>
          <p className="text-[14px] font-semibold text-muted-foreground">Payment</p>
          {pay.text ? (
            <div className="mt-2 rounded-xl border border-border p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[15px] text-foreground">{pay.text}</p>
                <SourceBadge source="theirs" />
              </div>
              {pay.frontLoaded && (
                <p className="mt-2 text-[14px] leading-relaxed text-amber-700">A big share is due before work starts. Ask to tie payments to finished work instead.</p>
              )}
            </div>
          ) : (
            <p className="mt-2 text-[15px] text-foreground">The quote doesn't say when payments are due. Ask for a schedule tied to finished work.</p>
          )}
          {(given(ex.timeline) || given(ex.start_date) || given(ex.end_date)) && (
            <div className="mt-4">
              {given(ex.timeline) && <Field label="Their timeline" value={ex.timeline} />}
              {given(ex.start_date) && <Field label="Start" value={ex.start_date} />}
              <Field label="Finish" value={given(ex.end_date) ? ex.end_date : "Not on the quote"} />
            </div>
          )}
          {roadmap.length > 0 && (
            <>
              <div className="mt-6 flex items-center justify-between gap-2">
                <p className="text-[14px] font-semibold text-muted-foreground">Typical phases for a job like this</p>
                <SourceBadge source="ours" />
              </div>
              <ol className="mt-2 space-y-3">
                {roadmap.map((s, i) => (
                  <li key={s.stage} className="flex gap-3">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-secondary text-[12px] font-semibold">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-foreground">{s.stage}</span>
                        <span className="shrink-0 text-[12px] text-muted-foreground">{s.duration}</span>
                      </div>
                      <p className="text-[14px] text-muted-foreground">
                        {s.description}
                        {s.inspections > 0 ? ` ${s.inspections} inspection${s.inspections > 1 ? "s" : ""}.` : ""}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>
      );
    }
    case "checklist": {
      const order: Record<string, number> = { high: 0, medium: 1, low: 2 };
      const list = [...(contract?.next_actions || [])].sort((a, b) => (order[a.priority] ?? 2) - (order[b.priority] ?? 2));
      if (!list.length) return <Empty>Nothing else on the list.</Empty>;
      return (
        <ul className="space-y-3">
          {list.map((a, i) => (
            <li key={i} className="rounded-xl border border-border p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[15px] font-semibold text-foreground">{a.action}</p>
                <span className="shrink-0 text-[12px] text-muted-foreground">{a.deadline}</span>
              </div>
              <p className="mt-1 text-[14px] text-muted-foreground">{a.detail}</p>
              {a.url && (
                <a href={a.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-[14px] text-accent hover:underline">
                  Open <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </li>
          ))}
        </ul>
      );
    }
    case "everything": {
      const fields: [string, unknown][] = [
        ["Contractor", ex.contractor_name],
        ["License", ex.license_number],
        ["Address", ex.project_address],
        ["Price", ex.contract_value],
        ["Payment", ex.payment_schedule],
        ["Deposit", ex.deposit_percentage],
        ["Timeline", ex.timeline],
        ["Start", ex.start_date],
        ["Finish", ex.end_date],
        ["Changes", ex.change_order_policy],
        ["Warranty", ex.warranty_terms],
        ["Disputes", ex.dispute_resolution],
        ["Scope", ex.project_scope],
      ];
      const shown = fields.filter((f): f is [string, string] => given(f[1]));
      const missing = fields.filter(([, v]) => !given(v)).map(([k]) => k);
      return (
        <div>
          <SourceBadge source="theirs" />
          <div className="mt-3">
            {shown.map(([k, v]) => (
              <Field key={k} label={k} value={v} />
            ))}
          </div>
          {missing.length > 0 && <Note>Not on the quote: {missing.join(", ").toLowerCase()}.</Note>}
        </div>
      );
    }
    case "score": {
      const rs = contract?.risk_score;
      if (!rs) return <Empty>No score for this quote.</Empty>;
      return (
        <div>
          <SourceBadge source="ours" />
          <p className="mt-3 font-display text-3xl font-normal">
            {rs.overall}
            <span className="text-base text-muted-foreground"> / 100</span>
          </p>
          {rs.summary && <p className="mt-1 text-sm text-muted-foreground">{rs.summary}</p>}
          {rs.categories?.length > 0 && (
            <ul className="mt-5 space-y-3">
              {rs.categories.map((c) => (
                <li key={c.name}>
                  <div className="flex justify-between text-[14px]">
                    <span className="text-foreground">{c.name}</span>
                    <span className="text-muted-foreground">{c.score}</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-secondary">
                    <div className={cn("h-1.5 rounded-full", c.score >= 80 ? "bg-sage" : c.score >= 50 ? "bg-amber-500" : "bg-[hsl(var(--danger))]")} style={{ width: `${Math.max(2, Math.min(100, c.score))}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Note>A checklist score for what's written in this quote. It isn't a rating of the contractor.</Note>
        </div>
      );
    }
    case "message":
      return <MessageBody contractorName={contractorName} questions={questions} />;
  }
}

const SEVERITY: Record<RedFlag["severity"], { label: string; cls: string }> = {
  critical: { label: "Before you sign", cls: "text-[hsl(var(--danger))]" },
  warning: { label: "Worth asking", cls: "text-amber-700" },
  notice: { label: "Good to know", cls: "text-muted-foreground" },
};

function FlagCard({ flag }: { flag: RedFlag }) {
  const s = SEVERITY[flag.severity] || SEVERITY.notice;
  return (
    <div className="rounded-xl border border-border p-4">
      <p className={cn("text-[12px] font-semibold uppercase tracking-[0.12em]", s.cls)}>{s.label}</p>
      <p className="mt-1 text-[15px] font-semibold text-foreground">{flag.title}</p>
      <p className="mt-1 text-[14px] leading-relaxed text-muted-foreground">{flag.detail}</p>
      {flag.evidence && (
        <p className="mt-2 text-[14px] leading-relaxed text-foreground/80">
          {flag.evidence} <SourceBadge source={sourceOf(flag.source)} />
        </p>
      )}
      {flag.whatToDo && <p className="mt-2 rounded-lg bg-secondary px-3 py-2 text-[14px] text-foreground">{flag.whatToDo}</p>}
    </div>
  );
}

function MessageBody({ contractorName, questions }: { contractorName: string; questions: string[] }) {
  const [body, setBody] = useState(() => questionMessage(contractorName, questions));
  const [copied, setCopied] = useState(false);
  const subject = `Questions about your quote${contractorName ? `, ${contractorName}` : ""}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(body);
      setCopied(true);
      toast.success("Copied. Paste it into a text or email.");
      track("quote_questions_sent", { how: "copy", count: questions.length });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy. Select the text and copy it yourself.");
    }
  };
  return (
    <div>
      <p className="text-[14px] text-muted-foreground">Edit anything you like. Nothing is sent until you send it.</p>
      <Textarea value={body} onChange={(e) => setBody(e.target.value)} className="mt-3 min-h-[260px] text-[15px] leading-relaxed" aria-label="Message to the contractor" />
      <Button onClick={copy} className="mt-4 w-full rounded-full" size="lg">
        {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
        {copied ? "Copied" : "Copy message"}
      </Button>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Button variant="outline" className="rounded-full" asChild>
          <a href={`sms:?&body=${encodeURIComponent(body)}`} onClick={() => track("quote_questions_sent", { how: "text", count: questions.length })}>
            <MessageSquare className="mr-2 h-4 w-4" /> Text
          </a>
        </Button>
        <Button variant="outline" className="rounded-full" asChild>
          <a
            href={`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}
            onClick={() => track("quote_questions_sent", { how: "email", count: questions.length })}
          >
            <Mail className="mr-2 h-4 w-4" /> Email
          </a>
        </Button>
      </div>
    </div>
  );
}
