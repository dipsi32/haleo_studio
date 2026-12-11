// Pure helpers for the Contractor Discovery feature.
// Trust score, project-type matching, and brief snapshots — kept testable.
import { photoLine } from "@/lib/photoRooms";
import { finishLabel, primaryRoom, sizeLabel } from "@/lib/roomFacts";
import type { IntakeData } from "@/lib/intake";
import { ROOM_LABELS, scopeFor } from "@/lib/intake";
import { projectLabel, projectNoun } from "@/lib/projectName";
import { buildHomeownerLayer, buildContractorLayer, groupContractorLinesByTrade } from "@/lib/brief";
import type { HomeownerContext, ParcelFacts } from "@/lib/prepTypes";
import { findingsSection, siteBriefSections } from "@/lib/spaceFindings";

export type Contractor = {
  id: string;
  license_number: string;
  name: string;
  company: string | null;
  specialty: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  lat: number | null;
  lng: number | null;
  permit_count: number;
  last_permit_date: string | null;
};

export type Permit = {
  id: string;
  contractor_id: string;
  permit_number: string;
  work_type: string | null;
  description: string | null;
  valuation: number | null;
  address: string | null;
  city: string | null;
  zip: string | null;
  lat: number | null;
  lng: number | null;
  issued_date: string | null;
  completed_date: string | null;
  status: string | null;
  /** When Haleo last saw it in the city's open data. A status is current only if seen recently. */
  seen_at?: string | null;
};

export type LicenseStatus = {
  license_number: string;
  status: string | null;
  business_name: string | null;
  classifications: string[] | null;
  issue_date: string | null;
  expiration_date: string | null;
  has_disciplinary_action: boolean;
  disciplinary_notes: string | null;
  workers_comp_status: string | null;
  bond_status: string | null;
  scrape_succeeded: boolean;
  last_checked_at: string;
  deep_link: string;
};

// CSLB deep-link
export const cslbDeepLink = (license: string) =>
  `https://www.cslb.ca.gov/OnlineServices/CheckLicenseII/LicenseDetail.aspx?LicNum=${encodeURIComponent(license)}`;

// ───── Haleo Trust Index — v2 ─────
// Scored out of 100 with a DYNAMIC denominator: signals we couldn't read
// yet (CSLB scrape failed, no SJ trust-signals row, etc.) drop their
// weight from BOTH numerator and denominator instead of inflating the
// score with free credit. Penalties apply *after* normalization.
//
  //  Permit-derived (San Jose open data)
  //   35  Local permit history       (total ≥20 = 20 pts; 8+ in last 12mo = 15 pts)
  //   12  Right kind of work         (project-type keyword match)
//
//  CSLB-derived (only when license scrape succeeded)
//   18  License standing           (active=18, expiring=14, expired/suspended=0)
//    5  Bond on file
//    5  Workers' Comp on file
//
//  Permit-site checks
//    5  No code violations on past jobs (when addresses checked > 0)
//
//  Penalties (subtracted from final 0–100 score, then clamped)
//  −15  CSLB has disciplinary actions on record
//  −10  Business name mismatch (CSLB record vs. permits)
export type ComponentStatus = 'live' | 'pending' | 'penalty' | 'coming_soon';

// ───── Permit-intelligence tier — how to *talk* about the score ─────
// Haleo does NOT vet, endorse, or rate contractors. Tiers are a grouping
// based on public permit history + CSLB license records. The label tells
// the homeowner what the data shows — nothing more.
export type TrustTier = {
  label: string;        // chip text
  blurb: string;        // one-line meaning (always frames it as "based on records")
  tone: 'sage' | 'accent' | 'amber' | 'muted' | 'destructive';
};
export const trustTier = (score: number, hasPenalty = false): TrustTier => {
  if (hasPenalty) return {
    label: 'Flag on file',
    blurb: 'CSLB has a disciplinary record on this contractor — read it before reaching out.',
    tone: 'destructive',
  };
  if (score >= 65) return { label: 'Heavy local footprint', blurb: 'Lots of recent permits in your area and a clean license on file.', tone: 'sage' };
  if (score >= 45) return { label: 'Strong local footprint', blurb: 'Active permit history nearby with a clean license.', tone: 'sage' };
  if (score >= 28) return { label: 'Active locally', blurb: 'Licensed and pulling permits in your area.', tone: 'accent' };
  if (score >= 12) return { label: 'Light footprint', blurb: 'Licensed, with a smaller local permit trail.', tone: 'amber' };
  return { label: 'Sparse record', blurb: "Not much public permit history yet — doesn't mean bad, just less data.", tone: 'muted' };
};

export const tierChipClass = (tone: TrustTier['tone']): string => {
  switch (tone) {
    case 'sage': return 'border-sage/30 bg-sage/10 text-sage';
    case 'accent': return 'border-accent/30 bg-accent/10 text-accent';
    case 'amber': return 'border-amber-400/40 bg-amber-50 text-amber-700';
    case 'destructive': return 'border-destructive/30 bg-destructive/10 text-destructive';
    default: return 'border-border bg-secondary text-muted-foreground';
  }
};

// "5 of 6 records line up" — counts live components with at least partial credit.
export const trustChecks = (breakdown: TrustScoreBreakdown): { passed: number; total: number } => {
  const live = breakdown.components.filter(c => c.weight > 0);
  const passed = live.filter(c => c.earned >= c.weight * 0.4).length;
  return { passed, total: live.length };
};

export type TrustScoreBreakdown = {
  total: number;
  components: {
    label: string;
    what: string;
    weight: number;   // contribution to denominator (0 when not yet measurable)
    earned: number;   // contribution to numerator
    detail: string;
    status: ComponentStatus;
  }[];
};

export type TrustSignals = {
  open_code_violations: number;
  addresses_with_violations: number;
  addresses_checked: number;
  expired_without_final: number;
  permits_old_enough: number;
} | null;

const monthsBetween = (a: Date, b: Date) =>
  Math.abs((b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()));

export const computeTrustScore = (
  contractor: Contractor,
  permits: Permit[],
  license: LicenseStatus | null,
  projectKeywords: string[],
  signals: TrustSignals = null,
): TrustScoreBreakdown => {
  const components: TrustScoreBreakdown['components'] = [];
  const now = new Date();

  // ── Permit-derived signals ──────────────────────────────────────────────

  // Shared matcher — "like yours" means the permit description mentions the
  // project keywords we derived from the homeowner's brief.
  const matchesProject = (p: Permit) => {
    const hay = `${p.work_type ?? ''} ${p.description ?? ''}`.toLowerCase();
    return projectKeywords.some(k => hay.includes(k.toLowerCase()));
  };
  const projectWord = projectKeywords[0] ?? 'similar';

  // 1. Local permit history — combined local + recent (35 pts)
  //    ≥20 permits total in area = 20 pts; 8+ in last 12 months = 15 pts.
  const localCount = permits.length;
  const recent = permits.filter(p => {
    if (!p.issued_date) return false;
    return monthsBetween(new Date(p.issued_date), now) <= 12;
  });
  const recentLikeYours = recent.filter(matchesProject).length;
  const localScore = Math.min(20, Math.round((localCount / 20) * 20));
  const recencyScore = Math.min(15, Math.round((recent.length / 8) * 15));
  const likeYoursSuffix = recentLikeYours > 0
    ? ` · ${recentLikeYours} like yours`
    : '';
  components.push({
    label: 'Local permit history',
    what: "How much real, permitted work they've done nearby — and how much of it is recent. More local permits, especially recent ones, mean they actually build here and are active now.",
    weight: 35, earned: localScore + recencyScore,
    detail: `${localCount} permit${localCount === 1 ? '' : 's'} on record · ${recent.length} in the last 12 months${likeYoursSuffix}`,
    status: 'live',
  });

  // 3. Right kind of work — 12 pts (5+ matches = full)
  const matchCount = permits.filter(matchesProject).length;
  const matchScore = Math.min(12, Math.round((matchCount / 5) * 12));
  components.push({
    label: 'Right kind of work',
    what: `How often their past jobs match what you're building. We look for ${projectWord}-type work in their permit history.`,
    weight: 12, earned: matchScore,
    detail: `${matchCount} ${projectWord} job${matchCount === 1 ? '' : 's'} of ${permits.length} on record`,
    status: 'live',
  });


  // (Removed: "Finishes what they start" and "No abandoned permits" —
  // SJ Open Data drops finalized permits from its feeds, so completed_date
  // is unreliable and these metrics were misleading.)

  // ── CSLB-derived signals (only when scrape succeeded) ───────────────────
  const cslbReady = !!(license && license.scrape_succeeded);

  if (cslbReady && license) {
    // 6. License standing — 18 pts
    const status = (license.status ?? '').toLowerCase();
    const exp = license.expiration_date;
    const monthsLeft = exp
      ? (new Date(exp).getFullYear() - now.getFullYear()) * 12 + (new Date(exp).getMonth() - now.getMonth())
      : null;
    const isExpired = monthsLeft != null && monthsLeft < 0;
    const isSuspended = /suspend|revoked|inactive/.test(status);
    const isActive = (/active|current/.test(status)) && !isExpired && !isSuspended;
    let licScore = 0;
    let licDetail = 'License not active';
    if (isSuspended) { licScore = 0; licDetail = /revoked/.test(status) ? 'License revoked by CSLB' : 'License suspended by CSLB'; }
    else if (isExpired) { licScore = 0; licDetail = 'License expired'; }
    else if (isActive && monthsLeft != null && monthsLeft <= 3) { licScore = 14; licDetail = 'License active but expires within 90 days'; }
    else if (isActive) { licScore = 18; licDetail = 'License active and in good standing'; }
    components.push({
      label: 'License in good standing',
      what: "We check the contractor's CSLB record directly. Active = legally allowed to do the work; expired or suspended is an immediate red flag.",
      weight: 18, earned: licScore, detail: licDetail, status: 'live',
    });

    // 7. Bond on file — 5 pts
    const bondVerified = !!license.bond_status &&
      /active|current|on file|filed|exempt|issued|valid|yes/i.test(license.bond_status) &&
      !/none|cancel|expired|no bond/i.test(license.bond_status);
    components.push({
      label: 'Bond on file',
      what: "California requires every licensed contractor to post a $25,000 bond. If they walk off your job, you can file a claim against it.",
      weight: 5, earned: bondVerified ? 5 : 0,
      detail: bondVerified ? 'Active contractor bond on file' : 'No active bond on CSLB record',
      status: 'live',
    });

    // 8. Workers' Comp — 5 pts
    const wcVerified = !!license.workers_comp_status &&
      /active|current|on file|filed|exempt|issued|valid|yes/i.test(license.workers_comp_status) &&
      !/none|cancel|expired|no .*comp/i.test(license.workers_comp_status);
    components.push({
      label: "Workers' Comp coverage",
      what: "If a worker is injured on your property and the contractor has no Workers' Comp, YOU can be held liable. We verify this directly with CSLB.",
      weight: 5, earned: wcVerified ? 5 : 0,
      detail: wcVerified ? "Workers' Comp on file" : "No Workers' Comp on file — homeowner liability risk",
      status: 'live',
    });
  } else {
    components.push({
      label: 'License in good standing',
      what: "We check the contractor's CSLB record directly for license status, bond, and Workers' Comp coverage.",
      weight: 0, earned: 0,
      detail: 'Not yet verified by Haleo — check CSLB directly',
      status: 'pending',
    });
  }

  // ── Phase-2 informational rows (visible, weight depends on data) ────
  // Conversational framing: lead with the finding, then say how many addresses
  // we checked. "0 of 7 have an open case" is confusing; "No open cases at the
  // 7 addresses we checked" reads like a neighbor explaining it.
  if (signals && signals.addresses_checked > 0) {
    const rate = signals.addresses_with_violations / signals.addresses_checked;
    const violationScore = Math.max(0, Math.round(5 * (1 - rate / 0.25)));
    const checked = signals.addresses_checked;
    const hasAny = signals.addresses_with_violations > 0;
    components.push({
      label: 'City code checks',
      what: "We look up the addresses they've worked at in San Jose's code-enforcement records. An open case means the city is still tracking an issue at that address.",
      weight: 5, earned: violationScore,
      detail: hasAny
        ? `Open cases at ${signals.addresses_with_violations} of the ${checked} past job address${checked === 1 ? '' : 'es'} we checked`
        : `No open cases at the ${checked} past job address${checked === 1 ? '' : 'es'} we checked`,
      status: 'live',
    });
  } else {
    components.push({
      label: 'City code checks',
      what: "We look up the addresses they've worked at in San Jose's code-enforcement records. An open case means the city is still tracking an issue at that address.",
      weight: 0, earned: 0,
      detail: "We haven't checked past job addresses for code cases yet",
      status: 'pending',
    });
  }


  // (Removed: "Inspection pass rate" — city portal doesn't publish a clean
  // pass/fail per-inspection feed, so we can't measure this honestly yet.)


  // ── Normalize to 100, then apply CSLB penalties ─────────────────────────
  const weightSum = components.reduce((s, c) => s + c.weight, 0);
  const earnedSum = components.reduce((s, c) => s + c.earned, 0);
  let normalized = weightSum > 0 ? Math.round((earnedSum / weightSum) * 100) : 0;

  // Penalty: disciplinary actions (−15)
  if (cslbReady && license && license.has_disciplinary_action) {
    normalized -= 15;
    components.push({
      label: 'CSLB disciplinary action on record',
      what: 'CSLB has formal complaints, citations, or disciplinary actions on this contractor. Read the details before contacting.',
      weight: 0, earned: -15,
      detail: license.disciplinary_notes ?? 'Disciplinary record found — review on CSLB before hiring',
      status: 'penalty',
    });
  }

  // Penalty: business name mismatch (−10)
  if (cslbReady && license && license.business_name && (contractor.company || contractor.name)) {
    const norm = (s: string) => s.toLowerCase()
      .replace(/[.,'"`]/g, '')
      .replace(/\b(inc|llc|corp|co|company|incorporated|the)\b/g, '')
      .replace(/\s+/g, ' ').trim();
    const a = norm(license.business_name);
    const b = norm(contractor.company ?? contractor.name);
    if (a && b && a !== b && !a.includes(b) && !b.includes(a)) {
      normalized -= 10;
      components.push({
        label: 'Business name mismatch',
        what: "The name on the CSLB license doesn't match the name on the permits they've pulled. Verify which entity you'd be contracting with.",
        weight: 0, earned: -10,
        detail: `CSLB: ${license.business_name} · Permits: ${contractor.company ?? contractor.name}`,
        status: 'penalty',
      });
    }
  }

  const total = Math.max(0, Math.min(100, normalized));
  return { total, components };
};

// ───── Project keyword extraction ─────
export const projectKeywords = (data: IntakeData): string[] => {
  if (!data.room) return ['remodel'];
  if (data.room === 'kitchen') return ['kitchen', 'remodel'];
  if (data.room === 'bathroom') return ['bath', 'remodel'];
  if (data.room === 'addition') return ['addition', 'add'];
  if (data.room === 'full-home') return ['remodel', 'alteration'];
  if (data.room === 'living') return ['living', 'remodel'];
  if (data.room === 'bedroom') return ['bedroom', 'remodel'];
  if (data.room === 'office') return ['office', 'remodel'];
  return ['remodel'];
};

// ───── Project label for headlines ─────
export const projectTypeLabel = (data: IntakeData): string => {
  if (!data.room) return 'remodel';
  if (data.room === 'addition') return 'addition';
  if (data.room === 'full-home') return 'whole-home remodel';
  if (data.room === 'other') return projectNoun(data);
  return `${ROOM_LABELS[data.room].toLowerCase()} remodel`;
};

// ───── Distance (Haversine, miles) ─────
export const milesBetween = (a: { lat?: number | null; lng?: number | null }, b: { lat?: number | null; lng?: number | null }): number | null => {
  if (a.lat == null || a.lng == null || b.lat == null || b.lng == null) return null;
  const R = 3958.8;
  const toRad = (v: number) => (v * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const sin = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(sin), Math.sqrt(1 - sin));
};

// ───── Brief snapshot for outreach ─────
// Kept as plain JSON so it's stable in the DB even if the brief logic evolves.
export type BriefSnapshot = {
  homeowner_name?: string;
  /** A heads-up from the home's own city record, in the contractor's terms ("An EV charger went in (2021), so please check panel capacity"). */
  home_record?: string;
  // The number they gave in the contractor's link, to call or text back.
  homeowner_phone?: string;
  // "Medium, 100–200 sq ft" or "About 150 sq ft", and "Mid-range": what contractors price from first.
  room_size?: string;
  /** What they typed about the project, in their own words (quoted as theirs). */
  goal_note?: string;
  finish_level?: string;
  neighborhood: string;
  scope_summary: string;
  vision: string;
  frustrations: string[];
  rooms: string[];
  scope_label?: string;
  timeline?: string;
  budget?: string;
  // Inspiration / reference imagery the homeowner attached
  rendering_urls: string[];
  // Actual photos & floorplans of the room (homeowner-uploaded)
  room_photo_urls: string[];
  /** "2 of the kitchen, 1 of the bathroom", when photos are split by room. */
  photo_rooms?: string;
  floorplan_urls: string[];
  // Haleo's grounded read of the space — shown to contractor as an attachment
  haleo_read?: {
    summary: string;
    sections: { title: string; items: { text: string; basis: "grounded" | "inferred" | "question" }[] }[];
    approvedAt?: string;
  };
  // Homeowner's correction note if they flagged Haleo's read as off
  read_feedback?: string;
  trade_groups: { trade: string; lines: string[] }[];
  // Addition-specific quick facts so contractors can scan-and-decide
  addition_size_sqft?: number;
  permit_status?: "yes" | "in-progress" | "not-yet";
  is_addition?: boolean;
  /** Bigger jobs: who's on the team, and whether floor plans are attached. */
  architect?: "yes" | "looking" | "no";
  designer?: "yes" | "looking" | "no";
  has_plans?: boolean;
  // City intelligence — surfaced so the contractor catches hazard-zone
  // implications (materials, insurance, soils reports) before they bid.
  address_risk?: {
    fire_hazard_class?: string | null;
    fire_hazard_zone?: string | null;
    flood_zone?: string | null;
    flood_zone_description?: string | null;
    in_special_flood_hazard_area?: boolean | null;
    seismic_hazard_type?: string | null;
    seismic_hazard_zone?: string | null;
  };
  // Public-record facts about the parcel, attached at send time (best effort).
  parcel?: ParcelFacts;
  // What only the homeowner can say, in their words. All optional.
  context?: HomeownerContext;
};

const fmtMoney = (v?: number) => (v == null ? '' : v >= 500 ? '$500K+' : `$${v}K`);

export const buildBriefSnapshot = (data: IntakeData, homeownerName?: string): BriefSnapshot => {
  const scope = scopeFor(data.scope);
  const timeline = data.timeline === 'asap' ? 'Ready to start'
    : data.timeline === '1-3' ? '1–3 months'
    : data.timeline === '3-6' ? '3–6 months'
    : data.timeline === 'exploring' ? 'Exploring' : undefined;
  const budget = data.budgetSkipped || data.budgetMin == null
    ? undefined
    : `${fmtMoney(data.budgetMin)} – ${fmtMoney(data.budgetMax)}`;
  const urlOf = (m: { url: string; uploadedUrl?: string }) => m.uploadedUrl || (m.url && !m.url.startsWith('blob:') ? m.url : '');
  const renderings = data.media
    .filter(m => m.kind === 'inspiration')
    .map(urlOf)
    .filter(Boolean);
  // Kept together by room ("Kitchen" photos, then "Bathroom"), so the brief can say which is which.
  const shots = data.media.filter(m => m.kind === 'photo' || m.kind === 'video')
  const roomOrder = [...new Set(shots.map(m => m.room ?? ''))]
  const roomPhotos = [...shots]
    .sort((a, b) => roomOrder.indexOf(a.room ?? '') - roomOrder.indexOf(b.room ?? ''))
    .map(urlOf)
    .filter(Boolean);
  const floorplans = data.media
    .filter(m => m.kind === 'floorplan')
    .map(urlOf)
    .filter(Boolean);
  const groups = groupContractorLinesByTrade(buildContractorLayer(data));
  // The compact read becomes the contractor's site brief, with the homeowner's
  // answers to its questions. Older reads carry their findings as
  // "Worth checking on site" instead.
  const read = data.approvedAnalysis?.read;
  const onSite = read ? null : findingsSection(data.approvedAnalysis?.findings ?? []);
  const readSections = read
    ? siteBriefSections(read.site_brief, (data.approvedAnalysis?.answers ?? []).map(a => ({ question: a.question, answer: a.answer })))
    : null;
  const haleo = data.approvedAnalysis ? {
    summary: data.approvedAnalysis.summary,
    sections: (readSections ?? [...(onSite ? [onSite] : []), ...data.approvedAnalysis.sections]).map(s => ({
      title: s.title,
      items: s.items.map(it => ({ text: it.text, basis: it.basis })),
    })),
    approvedAt: data.approvedAnalysis.approvedAt,
  } : undefined;
  return {
    // The name they gave in the contractor's link wins over an account name.
    homeowner_name: data.homeownerName || homeownerName,
    homeowner_phone: data.homeownerPhone || undefined,
    goal_note: data.goalNote?.trim() ? data.goalNote.trim().slice(0, 500) : undefined,
    room_size: sizeLabel(data.roomSize, primaryRoom(data)) ?? (data.dimensions?.length && data.dimensions?.width ? `About ${Math.round(data.dimensions.length * data.dimensions.width)} sq ${data.dimensions.unit === "m" ? "m" : "ft"}` : undefined),
    finish_level: finishLabel(data.finishLevel) ?? undefined,
    neighborhood: data.address?.city ?? 'your area',
    scope_summary: buildHomeownerLayer(data),
    vision: data.notes ?? '',
    frustrations: data.painPoints,
    rooms: data.room ? [data.room === 'other' ? projectLabel(data) : ROOM_LABELS[data.room]] : [],
    scope_label: scope?.label,
    timeline,
    budget,
    rendering_urls: renderings,
    room_photo_urls: roomPhotos,
    photo_rooms: photoLine(data.media) ?? undefined,
    floorplan_urls: floorplans,
    haleo_read: haleo,
    read_feedback: data.readFeedback?.note,
    trade_groups: groups.map(g => ({ trade: g.meta.label, lines: g.lines.map(l => l.text) })),
    addition_size_sqft: data.room === 'addition' ? data.additionSize : undefined,
    permit_status: data.room === 'addition' ? data.permitStatus : undefined,
    is_addition: data.room === 'addition',
    architect: data.architect,
    designer: data.designer,
    has_plans: data.media.some((m) => m.kind === 'floorplan') || undefined,
  };
};

// ───── Session id (matches space_analyses pattern) ─────
const SESSION_KEY = 'haleo:session_id';
export const getSessionId = (): string => {
  if (typeof window === 'undefined') return 'server';
  let id = localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(SESSION_KEY, id);
  }
  return id;
};
