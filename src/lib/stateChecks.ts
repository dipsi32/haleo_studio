// License, bond, workers' comp: the three things the state board's list says
// about a contractor, each in plain words, with the message to send when one
// needs asking. Read only from the board's own county lists (import-cslb-bulk);
// nothing here is a rating or an endorsement, and "not on the list" is said as
// not checked, never as fine (docs/license-bond-comp.md). Pure; tested in
// stateChecks.test.ts.
import { classWords, readStateLicense, type StateLicense } from "./stateLicense";

export type CheckMark = "good" | "plain" | "note" | "unknown" | "checking";
export type StateCheck = {
  id: "license" | "bond" | "comp";
  label: string;
  value: string;
  mark: CheckMark;
  /** A message they can send the contractor, when this one is worth asking about. */
  ask?: string;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthOf = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
const DAY = 864e5;
/** "TRAVELERS CASUALTY AND SURETY CO OF AMERICA" → "Travelers Casualty and Surety Co of America". */
export const tidyCompany = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/\b([a-z])/g, (c) => c.toUpperCase())
    .replace(/\b(And|Of|The|For)\b/g, (w) => w.toLowerCase())
    .replace(/\b(Llc|Inc|Co|Corp|Usa)\b/g, (w) => (w === "Co" || w === "Corp" ? w : w.toUpperCase()));

/** The state's minimum contractor's bond since January 2023 (Business and Professions Code §7071.6). */
export const BOND_MINIMUM = "$25,000";

const LABEL = { license: "License", bond: "Bond", comp: "Workers' comp" } as const;

export function stateChecks(l: StateLicense | null | undefined, now = new Date()): StateCheck[] {
  if (l === undefined) return (["license", "bond", "comp"] as const).map((id) => ({ id, label: LABEL[id], value: "Looking it up on the state's list…", mark: "checking" }));

  const later = "Not checked: we need their license first.";
  if (!l) {
    return [
      { id: "license", label: LABEL.license, value: "No license matched by name yet.", mark: "unknown", ask: "Hi, could you send me your California contractor's license number? I'd like to look it up before we go further." },
      { id: "bond", label: LABEL.bond, value: later, mark: "unknown" },
      { id: "comp", label: LABEL.comp, value: later, mark: "unknown" },
    ];
  }

  const how = l.via === "name" ? "matched by business name" : "the number they gave";
  const read = readStateLicense(l, now);
  if (read === "unlisted") {
    return [
      { id: "license", label: LABEL.license, value: `#${l.number} (${how}) isn't on the Bay Area lists we hold. Check it on the state board's site.`, mark: "unknown" },
      { id: "bond", label: LABEL.bond, value: later, mark: "unknown" },
      { id: "comp", label: LABEL.comp, value: later, mark: "unknown" },
    ];
  }

  // 1. The license itself.
  const what = classWords(l.classes);
  const license: StateCheck =
    read === "inactive"
      ? {
          id: "license",
          label: LABEL.license,
          value: `Not active on the state's list. #${l.number}, ${how}.`,
          mark: "note",
          ask: `Hi, the state board's list shows license #${l.number} as not active. Is there a newer license I should look at?`,
        }
      : {
          id: "license",
          label: LABEL.license,
          value: `Active${read === "expiring" && l.expires ? `, until ${monthOf(l.expires)}` : ""}${what ? `, for ${what}` : ""}. #${l.number}, ${how}.`,
          mark: read === "expiring" ? "plain" : "good",
          ask: read === "expiring" && l.expires ? `Hi, your license shows it's up for renewal in ${monthOf(l.expires)}. Will it stay active through my project?` : undefined,
        };

  // 2. The bond. Small next to a remodel, which is worth knowing.
  const bond: StateCheck = l.bondCompany
    ? { id: "bond", label: LABEL.bond, value: `On file, with ${tidyCompany(l.bondCompany)}. The state's minimum is ${BOND_MINIMUM}, small next to a remodel, so it's no reason to pay ahead of the work.`, mark: "good" }
    : {
        id: "bond",
        label: LABEL.bond,
        value: "None on the state's list.",
        mark: "note",
        ask: "Hi, I couldn't find a contractor's bond for your license on the state board's list. Could you send me proof of your bond?",
      };

  // 3. Workers' comp: who covers anyone hurt working on your home.
  const wc = l.workersComp ?? "";
  let comp: StateCheck;
  if (/exempt/i.test(wc)) {
    comp = {
      id: "comp",
      label: LABEL.comp,
      value: "Exempt: the license says they have no employees. If anyone else will work on your home, ask who covers them, and check what your homeowner's insurance covers.",
      mark: "note",
      ask: "Hi, your license is listed as exempt from workers' comp. Will anyone besides you work on my home? If so, who covers them if they're hurt?",
    };
  } else if (/self/i.test(wc)) {
    comp = { id: "comp", label: LABEL.comp, value: "Self-insured, with the state's approval.", mark: "good" };
  } else if (/insurance/i.test(wc)) {
    const who = l.wcCompany ? `, with ${tidyCompany(l.wcCompany)}` : "";
    const end = l.wcExpires ? new Date(l.wcExpires).getTime() : null;
    if (end !== null && end < now.getTime()) {
      comp = {
        id: "comp",
        label: LABEL.comp,
        value: `The policy on the state's list ended ${monthOf(l.wcExpires!)}${who}.`,
        mark: "note",
        ask: "Hi, the workers' comp policy on your license looks like it has ended. Could you send me your current certificate?",
      };
    } else if (end !== null && end - now.getTime() < 90 * DAY) {
      comp = {
        id: "comp",
        label: LABEL.comp,
        value: `Covered${who}, until ${monthOf(l.wcExpires!)}.`,
        mark: "plain",
        ask: `Hi, your workers' comp policy runs to ${monthOf(l.wcExpires!)}. Will it be renewed before my project starts?`,
      };
    } else {
      comp = { id: "comp", label: LABEL.comp, value: `Covered${who}${l.wcExpires ? `, through ${monthOf(l.wcExpires)}` : ""}.`, mark: "good" };
    }
  } else {
    comp = {
      id: "comp",
      label: LABEL.comp,
      value: "Not on the state's list.",
      mark: "unknown",
      ask: "Hi, could you send me your workers' comp certificate, or let me know if you're exempt?",
    };
  }

  return [license, bond, comp];
}

/** "2 of 3 look fine" — only counts what the list shows as good. Never says "verified". */
export const checksSummary = (rows: StateCheck[]): string => {
  if (rows.some((r) => r.mark === "checking")) return "Checking the state's list…";
  const good = rows.filter((r) => r.mark === "good").length;
  const ask = rows.filter((r) => r.ask).length;
  if (good === rows.length) return "All three are on the state's list.";
  return ask ? `${ask === 1 ? "One thing" : `${ask} things`} worth asking about.` : `${good} of ${rows.length} on the state's list.`;
};
