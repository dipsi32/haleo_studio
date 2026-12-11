// The quote verdict in four parts: price, scope, payments, contract. A price can sit
// in range while the terms cost the homeowner thousands, so a single green "Fair" is
// never the whole answer (docs/quote-verdict.md).
//
// Pure and deterministic: the model reads the document (roast-proposal pulls out the
// payment steps, what's excluded and the clauses), and this file decides what to say.
// Shared by the edge function and the app; no imports, so Deno and Vite both load it.

export type Tone = "good" | "watch" | "risk" | "unknown";

export interface PaymentStep {
  label: string;
  /** Share of the total, 0–100. */
  percent: number;
  /** True when it's due at signing or before any construction work starts. */
  beforeWork: boolean;
  /** True when it's due only once the city's final inspection is done (or final completion). */
  atFinal: boolean;
}

export interface Clause {
  /** The contract's own words, short. */
  quote: string;
  /** What it means for the homeowner, plain. */
  why: string;
  /** What to ask for instead. */
  ask: string;
}

export interface QuoteTerms {
  payments: PaymentStep[];
  /** Items the quote says it leaves out, or leaves to the owner. */
  excluded: string[];
  clauses: Clause[];
  /** The total the quote states, and the sum of its lines, when both are readable. */
  statedTotal?: number | null;
  linesTotal?: number | null;
}

export interface PriceRead {
  total: number;
  low: number;
  high: number;
}

export interface Axis {
  key: "price" | "scope" | "payments" | "contract";
  label: string;
  value: string;
  tone: Tone;
}

export interface Finding {
  title: string;
  detail: string;
  /** What to send the contractor, ready to copy. */
  ask: string;
}

export interface QuoteVerdict {
  headline: string;
  axes: Axis[];
  biggest: Finding | null;
  /** Every finding, biggest first. */
  findings: Finding[];
  /** Share paid before work starts, and held to the end, for the bar under the finding. */
  upfrontPct: number | null;
  finalPct: number | null;
  /** True when the price range is too wide to say much (high is 1.8× low or more). */
  wideRange: boolean;
}

const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const pct = (n: number) => `${Math.round(n)}%`;

/** California: a home improvement down payment can't be more than $1,000 or 10% of the price, whichever is less (B&P Code §7159.5). */
export const legalDeposit = (total: number) => Math.min(1000, total * 0.1);

/** "a" or "an", by sound for the words a quote uses. */
export const article = (word: string) => (/^[aeiou]/i.test(word.trim()) && !/^(uni|use|one)/i.test(word.trim()) ? "an" : "a");

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Which finding leads, when there are several: the law first, then money that's gone early, then totals that don't add up, then the words, then price, then gaps. */
const RANK = { deposit: 0, upfront: 1, mismatch: 2, clause: 3, price: 4, scope: 5 } as const;

export function quoteVerdict(price: PriceRead | null, terms: QuoteTerms | null): QuoteVerdict {
  const ranked: { rank: number; f: Finding }[] = [];
  const add = (kind: keyof typeof RANK, f: Finding) => ranked.push({ rank: RANK[kind], f });

  // Price: where it sits, and whether the range is narrow enough to mean anything.
  const wideRange = !!price && price.low > 0 && price.high / price.low >= 1.8;
  let priceAxis: Axis;
  if (!price || !price.total || !price.high) {
    priceAxis = { key: "price", label: "Price", value: "Not checked", tone: "unknown" };
  } else if (price.total > price.high) {
    priceAxis = { key: "price", label: "Price", value: `${usd(price.total - price.high)} over range`, tone: "risk" };
    add("price", {
      title: `The price is ${usd(price.total - price.high)} above the top of the local range.`,
      detail: `Jobs like this near you ran ${usd(price.low)} to ${usd(price.high)}, from local cost guides and permit values in your ZIP.`,
      ask: "Could you walk me through the lines that drive the total? I'd like to understand what's different about this job.",
    });
  } else if (wideRange) {
    priceAxis = { key: "price", label: "Price", value: "Wide range", tone: "watch" };
  } else if (price.total < price.low) {
    priceAxis = { key: "price", label: "Price", value: "Below range", tone: "watch" };
  } else {
    priceAxis = { key: "price", label: "Price", value: "In range", tone: "good" };
  }

  // Totals that don't add up are the first thing to fix.
  if (terms?.statedTotal && terms?.linesTotal && Math.abs(terms.statedTotal - terms.linesTotal) >= 100) {
    const gap = Math.abs(terms.statedTotal - terms.linesTotal);
    add("mismatch", {
      title: `The lines and the total are ${usd(gap)} apart.`,
      detail: `The quote says ${usd(terms.statedTotal)}, but its lines add up to ${usd(terms.linesTotal)}.`,
      ask: `The lines add up to ${usd(terms.linesTotal)} but the total says ${usd(terms.statedTotal)}. Which number is right?`,
    });
  }

  // Payments: what's due before work starts, and what's held to the end.
  const steps = terms?.payments?.filter((p) => p.percent > 0) ?? [];
  const upfrontPct = steps.length ? sum(steps.filter((p) => p.beforeWork).map((p) => p.percent)) : null;
  const finalPct = steps.length ? sum(steps.filter((p) => p.atFinal).map((p) => p.percent)) : null;
  const deposit = steps.find((p) => p.beforeWork);
  let paymentsAxis: Axis = { key: "payments", label: "Payments", value: "Not stated", tone: "unknown" };
  if (steps.length && price?.total) {
    const limit = legalDeposit(price.total);
    const depositUsd = deposit ? (deposit.percent / 100) * price.total : 0;
    const overLimit = depositUsd > limit + 1;
    const frontLoaded = (upfrontPct ?? 0) >= 15 || (finalPct ?? 0) < 5;
    if (overLimit) {
      paymentsAxis = { key: "payments", label: "Payments", value: "Deposit over the limit", tone: "risk" };
      add("deposit", {
        title: `The deposit is ${usd(depositUsd)}. California caps it at ${usd(limit)}.`,
        detail: "For home improvement, the down payment can't be more than $1,000 or 10% of the price, whichever is less (Business and Professions Code §7159.5).",
        ask: `Could we bring the deposit to ${usd(limit)}, the California limit, and tie the rest to work done?`,
      });
    } else if (frontLoaded) {
      paymentsAxis = { key: "payments", label: "Payments", value: "Front-loaded", tone: "risk" };
    } else {
      paymentsAxis = { key: "payments", label: "Payments", value: "Tied to progress", tone: "good" };
    }
    if (frontLoaded && upfrontPct !== null && finalPct !== null) {
      add("upfront", {
        title: `${pct(upfrontPct)} of the price is due before any construction starts.`,
        detail: `Only ${pct(finalPct)} is held until the final inspection, so most of your leverage is gone early.`,
        ask: "Could each payment follow work the city has inspected, with a holdback until the final inspection?",
      });
    }
  } else if (steps.length) {
    paymentsAxis = { key: "payments", label: "Payments", value: "Read, total unclear", tone: "unknown" };
  }

  // Scope: what the quote leaves out.
  const excluded = terms?.excluded?.filter(Boolean) ?? [];
  const scopeAxis: Axis = terms
    ? excluded.length
      ? { key: "scope", label: "Scope", value: `${excluded.length} ${excluded.length === 1 ? "gap" : "gaps"}`, tone: "watch" }
      : { key: "scope", label: "Scope", value: "No exclusions found", tone: "good" }
    : { key: "scope", label: "Scope", value: "Not checked", tone: "unknown" };
  if (excluded.length) {
    const shown = excluded.slice(0, 3).join(", ");
    add("scope", {
      title: `The quote leaves out ${excluded.length === 1 ? excluded[0] : `${excluded.length} things`}.`,
      detail: excluded.length === 1 ? "You'd pay for it separately, on top of this price." : `Including ${shown}. You'd pay for these separately, on top of this price.`,
      ask: `The quote excludes ${shown}. Could you price ${excluded.length === 1 ? "it" : "each"} so I can see the full cost?`,
    });
  }

  // Contract: clauses worth changing.
  const clauses = terms?.clauses?.filter((c) => c.quote) ?? [];
  const contractAxis: Axis = terms
    ? clauses.length
      ? { key: "contract", label: "Contract", value: `${clauses.length} ${clauses.length === 1 ? "clause" : "clauses"} to change`, tone: "risk" }
      : { key: "contract", label: "Contract", value: "No clauses flagged", tone: "good" }
    : { key: "contract", label: "Contract", value: "Not checked", tone: "unknown" };
  for (const c of clauses) add("clause", { title: `"${c.quote}"`, detail: c.why, ask: c.ask });
  const findings = ranked.sort((a, b) => a.rank - b.rank).map((r) => r.f);

  const axes = [priceAxis, scopeAxis, paymentsAxis, contractAxis];
  const termsBad = [scopeAxis, paymentsAxis, contractAxis].some((a) => a.tone === "risk" || a.tone === "watch");
  const priceWord =
    priceAxis.tone === "good"
      ? "Price looks fair."
      : priceAxis.value === "Wide range"
        ? "Price is hard to pin down."
        : priceAxis.tone === "risk"
          ? "Price runs high."
          : priceAxis.value === "Below range"
            ? "Price is low."
            : "Price not checked.";
  const termsWord = !terms ? "" : termsBad ? (priceAxis.tone === "good" ? "The terms don't." : "The terms need work too.") : "Nothing in the terms stood out.";
  const headline = [priceWord, termsWord].filter(Boolean).join(" ");

  return {
    headline,
    axes,
    biggest: findings[0] ?? null,
    findings,
    upfrontPct,
    finalPct,
    wideRange,
  };
}
