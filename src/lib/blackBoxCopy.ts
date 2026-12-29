/**
 * The words on /house: the permit pilot's first read of a home, then the ask.
 * Short on purpose. Every line is the city's fact or plainly ours, and nothing
 * here counts a partial record as the whole (houseReport `partial`).
 * Tested in blackBoxCopy.test.ts.
 */
import { docsPhrase, type HistoryPeek } from "./historyPeek";

export const HOUSE_PAGE = {
  tag: "your permit pilot",
  askEyebrow: "Your permit pilot · San José",
  askTitle: "What's on file",
  askTurn: "for your house?",
  askSub: "Type your address. Your pilot reads the city's whole permit file on it and gives you the first read right here.",
  placeholder: "5343 Lenora Ave, 95124",
  button: "Read my house",
  needZip: "Add your 5-digit ZIP, like 5343 Lenora Ave, 95124.",
  needStreet: "Add the house number and street, like 5343 Lenora Ave.",
  eyebrow: "Your pilot's first read",
  reading: ["> pulling every permit the city has on your address…", "> cross-checking inspections…", "> putting it in plain words…"],
  another: "Look up another house",
};

export const PAYWALL = {
  button: "Get the whole history (PDF)",
  price: "$4.99",
  /** The regular price, struck through: $4.99 is a limited-time promo. */
  was: "$10.99",
  terms: "per home · limited-time promo",
  sample: "see a sample first",
  signInTitle: "First, save it to you.",
  signInSub: "So it's kept in your Haleo account, to open again anytime. Then the payment, one step.",
  google: "Continue with Google",
  email: "Use email instead",
  emailOnly: "Continue with email",
  owned: "Open your home's history",
  ownedSub: "It's yours, kept in your Haleo account. Every permit, every inspection and every document the city filed, ready to download.",
};

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export type PilotRead = {
  /** "14 permits on file, back to 1960." */
  headline: string;
  /** One honest line on what the rest holds. */
  note: string;
  /** "12 more permits", for under the rows. */
  rest: string | null;
  /** Whether there's a history worth paying for. */
  sell: boolean;
};

/** The pilot's first read, from this home's own numbers. */
export function pilotRead(peek: HistoryPeek, since: number | null): PilotRead {
  if (!peek.permits)
    return {
      headline: "No permits on file for this house.",
      note: "The city's online file has nothing on it. Older work may only be in the city's paper archive, and work done without a permit never shows up anywhere.",
      rest: null,
      sell: false,
    };
  const headline = `${plural(peek.permits, "permit")} on file${since ? `, back to ${since}` : ""}.`;
  const docs = peek.scans ? docsPhrase(peek.scans, peek.kinds) : null;
  const and = (xs: (string | null)[]) => {
    const v = xs.filter(Boolean) as string[];
    return v.length > 1 ? `${v.slice(0, -1).join(", ")} and ${v[v.length - 1]}` : v[0];
  };
  const inspections = peek.notes ? `the result of ${peek.notes === 1 ? "its one inspection" : `all ${peek.notes} inspections`}` : null;
  // "Every one" only when every one has the city's final sign-off; otherwise the count, never more.
  const note = peek.loose
    ? `${peek.loose === peek.permits && peek.permits > 1 ? "None of them got" : `${plural(peek.loose, "permit")} never got`} a final sign-off from the city. The whole history shows ${peek.loose === 1 ? "which one" : "which ones"}, ${and(["who pulled each", inspections, docs])}.`
    : peek.signed === peek.permits
      ? `The city signed off on every one. The whole history shows ${and(["when each job was done", "who did it", inspections, docs])}.`
      : `${peek.signed ? `${peek.signed} of the ${peek.permits} have the city's final sign-off.` : "None has the city's final sign-off yet."} The whole history shows where each one stands, ${and(["who did it", inspections, docs])}.`;
  // Just how much more there is: what's unfinished is said once, in the note.
  return { headline, note, rest: peek.rest ? peek.rest.split(" · ")[0] : null, sell: true };
}

/** Every visitor-facing line, for the copy tests. */
export const ALL_HOUSE_COPY: string[] = [...Object.values(HOUSE_PAGE).flat(), ...Object.values(PAYWALL)];
