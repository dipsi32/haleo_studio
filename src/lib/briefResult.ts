// The brief result page (/brief/result), told in the order a homeowner needs
// it: the answer first ("Your kitchen remodel, ready to send."), a glance at
// what the contractor gets, then the detail one tap away. Pure helpers only;
// the page stays thin. Nothing here invents a fact: a missing number reads as
// not shared, never as a guess.
import type { BriefReadiness, TradeGroup } from "@/lib/brief";
import type { Fact } from "@/lib/projectSummary";
import type { IntakeData, MediaAsset } from "@/lib/intake";
import { projectLabel } from "@/lib/projectName";

const fmtMoney = (v?: number) => (v == null ? "" : v >= 500 ? "$500K+" : `$${v}K`);

/** "$60K – $90K", "Not shared" when they skipped it, "—" when never asked. */
export const budgetLabel = (d: IntakeData): string =>
  d.budgetSkipped ? "Not shared" : d.budgetMin != null ? `${fmtMoney(d.budgetMin)} – ${fmtMoney(d.budgetMax)}` : "—";

const TIMELINE: Record<string, string> = { asap: "Ready to start", "1-3": "1–3 months", "3-6": "3–6 months", exploring: "Exploring" };
export const timelineLabel = (d: IntakeData): string => (d.timeline ? TIMELINE[d.timeline] ?? "—" : "—");

const SCOPE: Record<string, string> = { refresh: "Design refresh", remodel: "Full remodel", reconfigure: "Reconfigure", structural: "Add space" };
export const scopeLabel = (d: IntakeData): string => (d.scope ? SCOPE[d.scope] ?? "—" : "—");

/**
 * The answer, as a display headline with an italic turn. Only says "ready"
 * when the readiness score says a contractor can quote from it.
 */
export const briefHeadline = (level: BriefReadiness["level"], title: string): { lead: string; turn: string } => {
  const job = title.trim() ? title.trim().charAt(0).toLowerCase() + title.trim().slice(1) : "project";
  const turn = level === "biddable" ? "ready to send." : level === "shareable" ? "good to send." : "a good start.";
  return { lead: `Your ${job},`, turn };
};

/** The line under the headline: who sees it. One sentence; the nudge below says what's missing. */
export const briefIntro = (contractor?: string): string =>
  `This is what ${contractor || "contractors"} see${contractor ? "s" : ""} before deciding to come out.`;

const HERO_ORDER = ["Budget", "Start", "Scope", "Size", "Finish"];

/** The few numbers they price from, in the order a homeowner cares about. At most four. */
export const heroFacts = (facts: Fact[], max = 4): Fact[] =>
  [...facts].sort((a, b) => rank(a.label) - rank(b.label)).slice(0, max);

const rank = (label: string) => {
  const i = HERO_ORDER.indexOf(label);
  return i === -1 ? HERO_ORDER.length : i;
};

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "3 photos, 1 floor plan and 1 look you like". Empty string when there's nothing. */
export const mediaLine = (media: MediaAsset[]): string => {
  const count = (k: MediaAsset["kind"]) => media.filter((m) => m.kind === k).length;
  const parts = [
    count("photo") && plural(count("photo"), "photo"),
    count("video") && plural(count("video"), "walkthrough video"),
    count("floorplan") && plural(count("floorplan"), "floor plan"),
    count("inspiration") && plural(count("inspiration"), "look you like", "looks you like"),
  ].filter(Boolean) as string[];
  return joinAnd(parts);
};

/** ["a","b","c"] → "a, b and c". */
export const joinAnd = (parts: string[]): string =>
  parts.length <= 1 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;

/** The trades in plain words for the row preview: "Cabinets, electrical and finishes". */
export const workLine = (groups: TradeGroup[]): string => {
  const names = groups.filter((g) => g.trade !== "context").map((g) => g.meta.label);
  if (!names.length) return "";
  const line = joinAnd(names.slice(0, 3).map((n, i) => (i === 0 ? n : n.toLowerCase())));
  return names.length > 3 ? `${line} and ${names.length - 3} more` : line;
};

export type Detail = { label: string; value: string; open?: boolean };

/**
 * Everything they told us, as plain label/value pairs for the "Your words"
 * sheet. Additions get their own facts (type, size, permit status).
 */
export const briefDetails = (d: IntakeData): Detail[] => {
  const budget = budgetLabel(d);
  const timeline = timelineLabel(d);
  const place = d.address?.skipped || !d.address?.city ? null : [d.address.city, d.address.state].filter(Boolean).join(", ");
  const open = (v: string) => v === "—" || v === "Not shared";
  const rows: Detail[] = [];
  if (d.room === "addition") {
    const kind = d.additionKind === "adu" ? "ADU" : d.additionKind === "jadu" ? "JADU" : "Addition";
    rows.push({ label: "Type", value: kind });
    rows.push(d.additionSize ? { label: "Size", value: `${d.additionSize.toLocaleString("en-US")} sq ft` } : { label: "Size", value: "Not shared", open: true });
    const permitStatus =
      d.permitStatus === "yes" ? "Permit active"
      : d.permitStatus === "in-progress" ? "Permit in progress"
      : d.permitStatus === "not-yet" ? "No permit yet"
      : null;
    if (permitStatus) rows.push({ label: "Permit", value: permitStatus });
  } else {
    rows.push({ label: d.room === "other" ? "Project" : "Room", value: d.room ? projectLabel(d) : "—", open: !d.room });
    const scope = scopeLabel(d);
    rows.push({ label: "Project type", value: scope, open: open(scope) });
  }
  rows.push({ label: "Budget", value: budget, open: open(budget) });
  rows.push({ label: "Timeline", value: timeline, open: open(timeline) });
  rows.push({ label: "Where", value: place ?? "Not shared", open: !place });
  if (d.dimensions && (d.dimensions.length || d.dimensions.width)) {
    const u = d.dimensions.unit;
    rows.push({
      label: "Measurements",
      value: `${d.dimensions.length ?? "?"} × ${d.dimensions.width ?? "?"} ${u}${d.dimensions.height ? ` · ${d.dimensions.height} ${u} ceiling` : ""}`,
    });
  } else if (d.measurements?.trim()) {
    rows.push({ label: "Measurements", value: d.measurements.trim() });
  }
  return rows;
};

/** The permit line, said as our inference, never as a ruling. */
export const permitLine = (permit: { likely: boolean }): string =>
  permit.likely ? "A permit is likely" : "Probably no permit";

/** The street line for the home-record row, or null when we can't look it up. */
export const recordStreet = (d: IntakeData): string | null =>
  d.address?.street?.trim() && d.address.city && !d.address.skipped ? d.address.street.trim() : null;
