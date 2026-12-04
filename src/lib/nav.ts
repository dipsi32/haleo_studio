// Every way into Haleo, named once.
//
// Card-sorted by what the person is trying to get done, which is the same
// question the homepage asks ("What's the plan?"):
//
//   Hire a contractor  → who fits my project / are these names any good /
//                        is this one any good / is this quote fair
//   Your home          → what's on file for my house / tell me when my permit moves / the one I'm buying /
//                        the one I'm selling / can I build an ADU
//   For contractors
//
// Hiring sits together because every card in it ends with a contractor; the
// quote check lives there, not on its own, since a quote is how hiring ends.
// Every card under "Your home" starts from an address.
//
// The top nav, the mobile menu, the homepage tiles and each page's eyebrow
// all read their words from here, so a name means the same thing everywhere.
// Tested in nav.test.ts.
import type { GatewayPath } from "@/lib/homeGateway";

export type NavId = "start" | "names" | "one" | "quote" | "house" | "watch" | "buy" | "sell" | "adu" | "pro";

export type NavItem = {
  id: NavId;
  /** The name used everywhere: menu, page eyebrow, tile tag. */
  label: string;
  /** One line on what you get, in the homeowner's words. */
  hint: string;
  /** Where space is tight (the homepage demo's tabs). */
  short: string;
  href: string;
  /** Other pages that are this same door further in (the find flow is "Find contractors who fit"). */
  also?: string[];
  /** The homepage tile this is the same door as, if any. */
  gateway?: GatewayPath;
};

export type NavGroup = { id: "hire" | "home" | "pro"; label: string; items: NavItem[] };

export const NAV: Record<NavId, NavItem> = {
  start: { id: "start", short: "New project", label: "Find contractors who fit", hint: "See the three who've built it near you", href: "/?for=project", also: ["/find", "/brief"], gateway: "scratch" },
  names: { id: "names", short: "Your names", label: "Check names you've got", hint: "From Nextdoor, a group chat or a friend", href: "/shortlist", gateway: "thread" },
  one: { id: "one", short: "One contractor", label: "Check one contractor", hint: "Their city record, read against your job", href: "/shortlist?one=1", gateway: "one" },
  quote: { id: "quote", short: "A quote", label: "Check a quote", hint: "Line by line, before you sign", href: "/roast", also: ["/proposal"], gateway: "quote" },
  house: { id: "house", short: "Your house", label: "Look up your house", hint: "Permits, sign-offs and hazard zones", href: "/house", also: ["/house/history"] },
  watch: { id: "watch", short: "Permit alerts", label: "Permit alerts", hint: "An email when the city updates your permit", href: "/watch" },
  buy: { id: "buy", short: "Buying", label: "Buying a home", hint: "What to ask before you make an offer", href: "/?for=buy", also: ["/house?as=buyer"] },
  sell: { id: "sell", short: "Selling", label: "Getting ready to sell", hint: "Close out old permits before escrow", href: "/?for=sell", also: ["/house?as=seller"] },
  adu: { id: "adu", short: "ADU check", label: "ADU check", hint: "Can you build one on your lot?", href: "/adu" },
  pro: { id: "pro", short: "Contractors", label: "For contractors", hint: "Know the job before you make the trip", href: "/pro" },
};

export const NAV_GROUPS: NavGroup[] = [
  { id: "hire", label: "Hire a contractor", items: [NAV.start, NAV.names, NAV.one, NAV.quote] },
  { id: "home", label: "Your home", items: [NAV.house, NAV.watch, NAV.buy, NAV.sell, NAV.adu] },
  { id: "pro", label: "For contractors", items: [NAV.pro] },
];

/**
 * Is this the page they're on? A door with a query (?for=buy, ?one=1) matches
 * only with it; a plain door matches its path unless a more specific door
 * (one with that query) does.
 */
export function navHere(item: NavItem, path: string, search: string): boolean {
  const q = new URLSearchParams(search);
  const fits = (href: string) => {
    const [p, query] = href.split("?");
    if (p !== path) return false;
    if (!query) return true;
    return [...new URLSearchParams(query)].every(([k, v]) => q.get(k) === v);
  };
  if (![item.href, ...(item.also ?? [])].some(fits)) return false;
  // A plain door gives way to a more specific one on the same path.
  const plain = !item.href.includes("?");
  if (!plain) return true;
  return !Object.values(NAV).some((o) => o.id !== item.id && [o.href, ...(o.also ?? [])].some((h) => h.includes("?") && fits(h)));
}

/** The menu item that is the same door as a homepage tile. */
export const navForGateway = (path: GatewayPath): NavItem | undefined => Object.values(NAV).find((n) => n.gateway === path);
