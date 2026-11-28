// The quote review (/proposal): what to say first, and where each fact came from.
// The page leads with one plain verdict and the next step (the questions to ask);
// everything else waits behind a tap. These rules decide those few lines.

export type QuoteSource = "record" | "theirs" | "ours" | "law";

export const QUOTE_SOURCE_LABEL: Record<QuoteSource, string> = {
  record: "Public record",
  theirs: "Their words",
  ours: "Our read",
  law: "California law",
};

/** Map an analysis `source` string to one of our honest labels. */
export function sourceOf(raw: string | undefined | null): QuoteSource {
  const s = (raw || "").toLowerCase();
  if (s.includes("code") || s.includes("§") || s.includes("law")) return "law";
  if (s.includes("cslb") || s.includes("license board") || s.includes("permit") || s.includes("record")) return "record";
  if (s.includes("proposal") || s.includes("quote") || s.includes("contract")) return "theirs";
  return "ours";
}

export const fmtMoney = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

const NOT_GIVEN = new Set(["", "not specified", "n/a", "none", "unknown"]);
/** True when the quote actually says something for this field. */
export const given = (v: unknown): v is string => typeof v === "string" && !NOT_GIVEN.has(v.trim().toLowerCase());

// ─── Price ────────────────────────────────────────────────────────────

export type PriceTone = "good" | "watch" | "neutral";
export type PriceRead = { lead: string; turn: string; short: string; tone: PriceTone; note?: string };

type PricingLike = {
  marketRange?: { low: number; high: number };
  confidence?: "high" | "medium" | "low";
  extractedProposal?: { totalCost?: number; spaceType?: string; zipCode?: string };
  proposalAnalysis?: { providedCost?: number; verdict?: string };
};

/** The price verdict in plain words. Never says "fair" or "overpriced": we compare to a range, nothing more. */
export function priceRead(p: PricingLike | null | undefined): PriceRead | null {
  const cost = p?.proposalAnalysis?.providedCost ?? p?.extractedProposal?.totalCost;
  const v = p?.proposalAnalysis?.verdict;
  if (!p || !cost || !v) return null;
  const amount = fmtMoney(cost);
  const low = p.confidence === "low" ? "We found limited local data for this exact job, so treat the range as a rough guide." : undefined;
  switch (v) {
    case "fair":
      return { lead: `${amount} is`, turn: "in the usual range.", short: "In the usual range", tone: "good", note: low };
    case "above-market":
      return { lead: `${amount} is`, turn: "a bit above the usual range.", short: "A bit above the usual range", tone: "watch", note: low };
    case "significantly-above":
      return { lead: `${amount} is`, turn: "well above the usual range.", short: "Well above the usual range", tone: "watch", note: low };
    case "below-market":
      return {
        lead: `${amount} is`,
        turn: "below the usual range.",
        short: "Below the usual range",
        tone: "watch",
        note: ["Low can be fine. It's worth asking what's not included.", low].filter(Boolean).join(" "),
      };
    default:
      return null;
  }
}

/** "Similar kitchen projects near 95125: $38,000–$52,000." */
export function rangeLine(p: PricingLike | null | undefined): string | null {
  const r = p?.marketRange;
  if (!r || !r.low || !r.high) return null;
  const kind = (p?.extractedProposal?.spaceType || "").trim().toLowerCase();
  const zip = p?.extractedProposal?.zipCode;
  return `Similar ${kind ? `${kind} ` : ""}projects${zip ? ` near ${zip}` : ""}: ${fmtMoney(r.low)}–${fmtMoney(r.high)}.`;
}

/** Where the marker sits on the range bar, 0–100. */
export const rangePosition = (cost: number, low: number, high: number) =>
  Math.min(100, Math.max(0, ((cost - low) / Math.max(1, high - low)) * 100));

/** Range sources in words a homeowner knows, deduped. */
export function rangeSources(
  sources: { name: string; sampleSize?: number }[] | undefined,
  fallback?: string,
): { name: string; detail: string | null }[] {
  const raw = sources && sources.length > 0 ? sources : fallback ? [{ name: fallback }] : [];
  const clean = (n: string) => {
    const stripped = n.replace(/\s*\([^)]*\)\s*/g, "").trim();
    const lc = stripped.toLowerCase();
    if (lc.includes("cost guide") || lc.includes("homeadvisor") || lc.includes("angi") || lc.includes("cost vs")) return "Public cost guides";
    return stripped || n;
  };
  const detail = (name: string, n?: number) => {
    if (!n) return null;
    const lc = name.toLowerCase();
    if (lc.includes("permit")) return `${n.toLocaleString("en-US")} nearby permits`;
    if (lc.includes("haleo")) return `${n.toLocaleString("en-US")} prior Haleo projects`;
    return `${n.toLocaleString("en-US")} similar projects`;
  };
  const seen = new Set<string>();
  return raw
    .map((s) => ({ name: clean(s.name), detail: detail(s.name, s.sampleSize) }))
    .filter((s) => (seen.has(s.name) ? false : (seen.add(s.name), true)));
}

/** Sentences of the written read, minus greetings and claims about the project type we didn't make. */
export function readSentences(text: string | undefined): string[] {
  const skip = ["hello", "hi ", "thanks for sharing", "thank you for", "gut rebuild", "gut remodel", "gut renovation", "full gut", "complete gut", "this is a gut"];
  return (text || "")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s && !skip.some((p) => s.toLowerCase().includes(p)));
}

// ─── The fine print ───────────────────────────────────────────────────

type Flag = { severity: "critical" | "warning" | "notice"; title: string };

export type Verdict = { lead: string; turn: string; tone: "good" | "watch" | "stop"; count: number };

const things = (n: number) => `${n} thing${n === 1 ? "" : "s"}`;

/** The one line at the top of the full review. */
export function quoteVerdict(flags: Flag[] | undefined): Verdict {
  const list = flags || [];
  const critical = list.filter((f) => f.severity === "critical").length;
  const warning = list.filter((f) => f.severity === "warning").length;
  if (critical > 0) return { lead: `${things(critical + warning)} to sort out`, turn: "before you sign.", tone: "stop", count: critical + warning };
  if (warning > 0) return { lead: "Mostly clear.", turn: `Ask about ${things(warning)} first.`, tone: "watch", count: warning };
  return { lead: "Nothing big stood out.", turn: "A few questions are still worth asking.", tone: "good", count: 0 };
}

const PAYMENT_Q =
  "Can we agree on a payment schedule tied to finished work? For example, a small deposit, then payments at rough-in, drywall and the final walkthrough.";

/** Questions to ask, cleaned of wrapping quotes, payment first when the quote has no schedule. */
export function questionsToAsk(questions: string[] | undefined, paymentSchedule: string | undefined): string[] {
  const clean = (questions || []).map((q) => q.trim().replace(/^["“]|["”]$/g, "").trim()).filter(Boolean);
  const out = [...new Set(clean)];
  if (!given(paymentSchedule) && !out.some((q) => q.toLowerCase().includes("payment schedule"))) out.unshift(PAYMENT_Q);
  return out;
}

/** A message they can send as is. */
export function questionMessage(contractorName: string | undefined, questions: string[]): string {
  const name = (contractorName || "").trim();
  return [
    `Hi${name ? ` ${name}` : ""},`,
    "",
    "Thanks for the quote. Before I decide, could you help me with a few questions?",
    "",
    ...questions.map((q, i) => `${i + 1}. ${q}`),
    "",
    "Thank you!",
  ].join("\n");
}

/** What the quote says about payment. We only flag what we can see; we never call a schedule "fine". */
export function paymentRead(schedule: string | undefined): { text: string | null; frontLoaded: boolean } {
  if (!given(schedule)) return { text: null, frontLoaded: false };
  const lc = schedule.toLowerCase();
  const pct = [...lc.matchAll(/(\d{1,3})\s*%/g)].map((m) => Number(m[1]));
  const firstPct = pct[0];
  const upfrontWords = /(sign|deposit|upfront|up front|start|booking)/.test(lc);
  const frontLoaded = (firstPct !== undefined && firstPct >= 40 && upfrontWords) || /half (up ?front|upon|at sign)/.test(lc);
  return { text: schedule, frontLoaded };
}

type License = { status?: string; is_active?: boolean; verified?: boolean; message?: string };

/** One line for the license, with where it came from. "Not checked" never reads as fine. */
export function licenseLine(l: License | null | undefined): { text: string; source: QuoteSource; tone: "good" | "watch" | "neutral" } {
  if (!l || l.status === "not_checked") return { text: "No license number on the quote", source: "theirs", tone: "watch" };
  if (l.status === "error" || l.status === "lookup_failed" || l.status === "invalid_number")
    return { text: "Couldn't check it with the state", source: "ours", tone: "neutral" };
  if (l.is_active) return { text: "Active with the state board", source: "record", tone: "good" };
  if (l.status) return { text: `State board shows: ${l.status}`, source: "record", tone: "watch" };
  return { text: "Not checked", source: "ours", tone: "neutral" };
}

type PermitStats = { total_permits?: number; finaled_percentage?: number } | null | undefined;

export function permitLine(stats: PermitStats): { text: string; tone: "good" | "watch" | "neutral" } {
  const n = stats?.total_permits || 0;
  if (n === 0) return { text: "No San José permits found under this name", tone: "neutral" };
  const pct = stats?.finaled_percentage;
  return {
    text: `${n} San José permit${n === 1 ? "" : "s"}${pct !== undefined ? `, ${pct}% signed off` : ""}`,
    tone: n > 3 && (pct ?? 0) >= 60 ? "good" : "neutral",
  };
}
