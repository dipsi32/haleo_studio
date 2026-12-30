// Single source of truth for product analytics.
// PostHog client-side. Anonymous before auth; identified after.
// Dev mode → events are logged to console instead of sent.
import posthog from "posthog-js";

// phc_ keys are publishable by design — safe to ship in client code.
const POSTHOG_KEY = "phc_mWVyNiT4NULYmNdZUgsCntAk3HAjNnX8RT7wCRFJmmDj";
const POSTHOG_HOST = "https://us.i.posthog.com";

// Which Haleo sent the event: production, demo (research sessions) or dev.
// Dev never sends. Demo sends, tagged app_env=demo, so research sessions can be
// filtered out of the numbers that count (filter app_env = production).
const APP_ENV = (import.meta.env.VITE_APP_ENV as string | undefined) || "production";
const isDev = import.meta.env.DEV || APP_ENV === "dev" || APP_ENV === "staging";

let initialized = false;

export function initAnalytics() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  if (isDev) {
    // Don't pollute the prod project with localhost or staging traffic.
    // eslint-disable-next-line no-console
    console.info("[analytics] dev mode — events logged, not sent");
    return;
  }

  posthog.init(POSTHOG_KEY, {
    api_host: POSTHOG_HOST,
    person_profiles: "identified_only",
    capture_pageview: false, // we do this manually via RouteTracker
    capture_pageleave: true,
    autocapture: true,
    loaded: (ph) => {
      ph.register({ app_env: APP_ENV });
      // No PII — PostHog generates an anonymous distinct_id automatically.
      if (import.meta.env.MODE === "preview") ph.opt_out_capturing();
    },
  });
}

// Event names — central registry so we never typo them.
export type AnalyticsEvent =
  // Landing
  | "landing_viewed"
  | "cta_roast_clicked"
  | "cta_match_clicked"
  | "waitlist_joined"
  // Roast / Audit
  | "roast_started"
  | "proposal_uploaded"
  | "roast_completed"
  | "roast_ask_copied"
  | "license_check_seen"
  | "license_ask_copied"
  | "roast_cta_clicked"
  | "roast_abandoned"
  // Quote review (/proposal): the verdict shown (step: price | full), a detail opened
  // behind a tap (section), and the questions taken to the contractor (how: copy | email)
  | "quote_review_shown"
  | "quote_detail_opened"
  | "quote_questions_opened"
  | "quote_questions_sent"
  // Brief
  | "brief_started"
  | "brief_step_completed"
  | "brief_completed"
  | "brief_abandoned"
  // Brief result: which detail a homeowner opened before sending (section: preview|record|photos|work|words)
  | "brief_detail_opened"
  // Match
  | "contractors_viewed"
  | "contractor_profile_clicked"
  | "contractor_invited"
  | "contractors_compared"
  | "contractor_card_hovered"
  // Auth
  | "signup_started"
  | "signup_completed"
  | "login_completed"
  | "login_failed"
  | "access_gate_hit"
  // Contractor side
  | "contractor_profile_viewed"
  | "contractor_profile_cslb"
  | "contractor_profile_question_copied"
  | "contractor_profile_check"
  | "contractor_claim_started"
  | "contractor_claimed_profile"
  | "contractor_onboarded"
  | "lead_unlock_attempted"
  | "lead_unlock_completed"
  // Contractor-owned brief links (the contractor's funnel, then the homeowner's)
  | "invite_created"
  | "invite_revoked"
  | "buy_box_saved"
  | "invite_opened"
  | "contractor_reply_sent"
  | "visit_prep_viewed"
  | "visit_prep_copied"
  | "visit_prep_question_added"
  // Shortlist: names from neighbors, checked against public records
  | "home_door_clicked"
  // The homepage question, "So, what's the plan?": project, buy, sell or look
  | "home_intent_chosen"
  | "home_start_project"
  | "home_door_chosen"
  | "home_faq_opened"
  // Homepage hook: typed an address to read their home's history (from: hero, sticky, history)
  | "home_history_started"
  // Homepage: opened the sample home's history from Step 1
  | "home_sample_opened"
  | "contractor_record_shared"
  | "contractor_record_opened"
  | "record_highlight_shown"
  | "record_companion_opened"
  | "record_glance_opened"
  | "password_reset_requested"
  | "password_reset_opened"
  | "password_reset_completed"
  | "shortlist_started"
  | "shortlist_project_after"
  | "nav_clicked"
  | "shortlist_ask_read"
  | "shortlist_extracted"
  | "shortlist_checked"
  | "shortlist_match_rejected"
  | "shortlist_request_opened"
  | "shortlist_brief_started"
  | "shortlist_bid_requested"
  | "visibility_scan_run"
  | "visibility_scan_blocked"
  | "invite_brief_started"
  // Homeowner answered the welcome in a contractor's link (name, and phone if given).
  | "homeowner_welcome_completed"
  // Contractor tapped Call or Text on a homeowner's number.
  | "homeowner_contacted"
  // A lead readiness read was shown to a contractor (level: ready, serious, early, unclear).
  | "lead_readiness_shown"
  // Pilot measurement (the launch scorecard): what contractors did with each brief…
  | "brief_decision_made"
  | "brief_effort_rated"
  | "brief_visit_reported"
  | "brief_result_reported"
  // …what they tell us each week, and whether they'd pay…
  | "weekly_inquiries_reported"
  | "would_pay_answered"
  | "pilot_prompt_dismissed"
  // …how homeowners found it, and how contractors share their link.
  | "homeowner_ease_rated"
  | "your_link_copied"
  | "your_link_shared"
  | "pilot_contractor_added"
  | "pilot_updated"
  // Intake: the two facts contractors price from first.
  | "room_size_picked"
  | "finish_level_picked"
  | "project_summary_viewed"
  // Job fit (homeowner side): which of the five answers they open, and shares in from other apps
  | "job_fit_opened"
  | "share_received"
  // Homepage: the one box, and which door it found (project, names, quote)
  | "home_entry_started"
  // A screen threw while rendering (src/components/ErrorBoundary.tsx): message, path, component
  | "app_crashed"
  // /house: the free home-record lookup, its share, and the step to a project
  | "house_lookup"
  // Is the house ready (src/lib/homeReady.ts): the quake card's crawl-space answer, its
  // program links, the insurer questions copied, and the quake check sent to a neighbor.
  // /quake-ready is where that neighbor lands (opened), and types their address (started).
  | "house_quake_answer"
  | "house_quake_program"
  | "house_cover_copied"
  | "quake_check_shared"
  | "quake_ready_opened"
  | "quake_ready_started"
  | "house_reader"
  | "house_action"
  | "house_report_shared"
  | "house_summary_copied"
  | "house_card_shared"
  | "house_card_downloaded"
  | "house_permit_opened"
  | "house_permit_file"
  | "house_permit_copied"
  | "house_drill_opened"
  | "house_crew_opened"
  | "house_area_opened"
  | "house_area_crew_opened"
  | "house_history_opened"
  // A bought history kept current (docs/home-history-updates.md): what changed since their last visit,
  // the weekly email's switch, and the email bringing them back (house_history_opened from: "changes").
  | "history_changes_shown"
  | "history_updates_toggled"
  | "history_updates_stopped"
  | "house_history_door_shown"
  | "house_card_opened"
  // Find the three who fit (/find, docs/find-flow.md). The funnel:
  // find_started → find_offer_viewed → find_offer_clicked → find_request_sent (at checkout) → find_concierge_paid.
  | "find_started"
  | "find_someone_in_mind"
  // The scope: a second or third room, a whole home instead, and no list for a trade the city doesn't permit.
  | "find_room_added"
  | "find_whole_home_chosen"
  | "find_no_permit_trade"
  | "find_crews_viewed"
  | "find_finding_shown"
  | "find_history_peek_clicked"
  | "how_ranked_opened"
  | "find_details_done"
  | "find_photos_added"
  | "find_preview_viewed"
  | "find_next_chosen"
  | "find_self_call_clicked"
  | "find_request_sent"
  | "find_history_offer_viewed"
  // We take it from here ($49, docs/concierge.md): the offer under the three, tapped, paid (back from Stripe), and the history opened after.
  // The YC number: find_offer_viewed → find_concierge_paid. find_request_sent now means "reached checkout".
  | "find_offer_viewed"
  | "find_offer_clicked"
  | "find_concierge_paid"
  | "find_history_opened_after_paid"
  // The $49 story (PremiumStory, on /find): started in view, watched to the end, replayed.
  | "premium_story_started"
  | "premium_story_finished"
  | "premium_story_replayed"
  | "find_history_unlock_clicked"
  | "find_history_signin"
  // The unlocked history (/house/history): downloaded as one PDF.
  | "house_history_downloaded"
  // The history, read for why they came (HomeTriage): which reason, what they copied, the closeout hook.
  | "history_intent_chosen"
  // House-age card: what's aged, and who nearby has pulled permits for that work (lead routing).
  | "history_age_viewed"
  | "history_age_pros_opened"
  | "history_age_tuneup_opened"
  | "history_joblist_started"
  | "history_joblist_added"
  | "history_joblist_removed"
  | "history_joblist_crew_opened"
  | "history_joblist_request_opened"
  | "history_nav_clicked"
  | "history_permit_opened"
  // The permit history's stamp tally, used as a filter (attention, sealed, rest, or back to all).
  | "history_stamps_filtered"
  | "history_age_pro_clicked"
  | "history_age_quotes_clicked"
  // The intent ask, now at the bottom, after everything they paid for.
  | "history_intent_shown"
  | "history_note_copied"
  | "history_note_shared"
  | "account_home_opened"
  // Around the Block (docs/around-the-block.md): a free daily neighborhood feed, and the doors out of it.
  | "block_viewed"
  | "block_shared"
  | "block_kind_filtered"
  | "block_contractor_opened"
  | "block_me_too"
  | "block_doorway_clicked"
  | "block_join_shown"
  | "block_join_skipped"
  | "block_subscribed"
  | "block_confirmed"
  | "block_stopped"
  | "block_sponsor_clicked"
  | "block_advertise_clicked"
  // Realtor gifts (docs/realtor-gifts.md): realtors give clients their home's history.
  | "realtor_profile_saved"
  | "realtor_gift_sent"
  | "realtor_gift_shared"
  | "realtor_credit_used"
  | "gift_opened"
  | "gift_claimed"
  // Thumbs up or down after finishing something, and the short survey (docs/feedback.md).
  | "feedback_voted"
  | "feedback_sent"
  | "paywall_ask_shown"
  | "paywall_ask_sent"
  | "paywall_ask_dismissed"
  | "history_path_chosen"
  | "history_action_clicked"
  | "history_closeout_interest"
  | "history_closeout_waitlist_joined"
  // Read their home's history, then asked for contractors: the address carries into the project questions (never asked twice).
  | "history_project_clicked"
  // Opened a shared house card's link (/house?ref=card…): the homeowner → homeowner loop. Then home_door_clicked with where: "card".
  | "house_card_arrived"
  // The made-up sample history (/house/history/sample): opened, then "Look up your home".
  // The ADU planner (premium, coming soon) on /find for ADU jobs: seen, then "Tell me when it's ready" with who it's for and what they want answered.
  | "adu_planner_viewed"
  | "adu_planner_interest"
  | "house_history_sample_opened"
  | "house_history_sample_cta"
  // The address box: they picked one of the city's addresses instead of typing it out (where: which box).
  | "address_suggestion_picked"
  | "house_job_started"
  // A next step on the house page used: a note copied, the city's site opened, a record checked
  | "house_step_used"
  // The quote request from the house page: opened, sent (text, email or copy), shared with a partner, sharpened with photos
  | "quote_request_opened"
  | "quote_request_sent"
  | "quote_request_shared"
  | "quote_request_sharpen"
  | "quote_request_find_contact"
  // "Tell me when it's ready" on sending from inside Haleo (coming soon)
  | "inapp_messaging_interest"
  // Payments: Checkout opened, granted without paying (admin, code, already theirs), failed to start
  | "checkout_granted"
  | "checkout_failed"
  | "checkout_started"
  // House Wrapped: opened, watched to the card, shared or saved (every share carries /wrapped)
  | "house_wrapped_opened"
  | "house_wrapped_completed"
  | "house_wrapped_shared"
  | "house_wrapped_downloaded"
  // The birth certificate: opened, then printed (has_from = a realtor's gift)
  | "house_certificate_opened"
  | "house_certificate_printed"
  // The unlock: the blurred certificate, the sign-in it leads to, and what they open once in
  | "house_gate_viewed"
  | "house_gate_google"
  | "house_gate_email"
  | "house_unlocked"
  // Their photo of the home, the cover of its story: offered, added, removed
  | "house_photo_opened"
  | "house_photo_added"
  | "house_photo_removed"
  | "house_sheet_opened"
  // Which city next: the demand map outside San José
  | "city_next_viewed"
  | "city_vote_cast"
  | "city_vote_shared"
  | "house_shared"
  | "house_next"
  // Close-out (/house, an unfinished permit): seen, the ready message used, /find opened from it.
  // The YC number: lookups that become bid requests (house_closeout_find → find_request_sent with from=closeout).
  | "house_closeout_shown"
  | "house_closeout_ask"
  | "house_closeout_find"
  // "Keep me posted" on an open permit (/house), and the email links (/watch).
  // /house for a home outside San José's city limits: shown (why: zip or place, county pocket or not).
  // Moves: city_vote_cast from=house_outside.
  | "house_outside_shown"
  | "house_outside_retry"
  // /house "In short": a step's button used (which step), a permit opened in the plain-words list.
  | "house_summary_step"
  | "house_summary_permit"
  | "permit_watch_opened"
  | "permit_watch_started"
  | "permit_watch_confirmed"
  | "permit_watch_stopped"
  // The front door to permit alerts: the homepage tile / menu opened /watch, an address was looked up there,
  // and what it found (open permits, permits in review, or none). Moves: permit_watch_started from=watch;
  // from=review_match for a permit in review found by address; from=number when they typed the number.
  // /permit-check ($19, docs/permit-check.md): opened, looked a permit up (stage, who, paid),
  // asked to buy (member or not), saw the full read, copied the message written for them.
  // /house, under the briefing: why they came (curious, fix, hire, buyer, seller), and sharing it.
  | "house_intent_chosen"
  | "house_briefing_shared"
  | "permit_check_opened"
  | "permit_check_looked"
  | "permit_check_buy"
  | "permit_check_read"
  | "permit_check_copied"
  | "permit_watch_door"
  | "permit_watch_lookup"
  // /find: the "how long permits took here" line was shown.
  | "find_timeline_shown"
  | "find_record_opened"
  // /find: a folded card's five checks opened (do people want the detail, or is the one line enough?).
  | "find_crew_checks_opened"
  // /find, sharper quotes: "Likely needs a city permit" (or maybe / probably not) was shown.
  | "find_permit_read_shown"
  // Match page: asked contractors if they're interested (before or after the brief)
  | "match_interest_requested"
  // Bigger jobs: floor plans shared or declined
  | "plans_added"
  | "plans_skipped"
  | "invite_brief_sent"
  // Contractor front door (/c/:slug): their website, Google and text replies
  | "front_door_viewed"
  | "front_door_started"
  | "front_door_link_copied"
  | "front_door_color_saved"
  | "front_door_handle_saved"
  // Contractor demo (/demo/:slug)
  | "demo_opened"
  | "demo_door_chosen"
  | "demo_link_tapped"
  | "demo_brief_sent"
  | "demo_matt_viewed"
  // The contractor tapped the notification and opened the brief in the demo.
  | "demo_brief_opened"
  | "demo_cta_clicked"
  // Haleo's read of the homeowner's photos
  | "space_read_completed"
  | "space_read_failed"
  | "space_read_retried"
  | "space_finding_photo_opened"
  | "design_ideas_interest"
  | "space_read_question_answered"
  | "space_read_photo_requested"
  | "space_read_confirmed"
  // ADU feasibility
  | "adu_started"
  | "adu_address_submitted"
  | "adu_parcel_resolved"
  | "adu_parcel_failed"
  | "adu_feasibility_completed"
  | "adu_diagram_viewed"
  | "adu_annotation_method_chosen"
  | "adu_size_entered"
  | "adu_type_selected"
  | "adu_brief_generated"
  | "adu_brief_edited"
  | "adu_contractor_matched"
  | "adu_waitlist_joined"
  | "adu_data_enriched"
  | "adu_gaps_filled_manually"
  // Hero story (interactive "Text From Mike" hero)
  | "hero_story_started"
  | "hero_story_beat"
  | "hero_story_choice"
  | "hero_story_completed"
  | "hero_story_skipped"
  // Errors
  | "error_proposal_upload"
  | "error_brief_generation"
  | "error_edge_function"
  // Generic page view
  | "$pageview";

// While a contractor plays their own lead in the demo, only demo events count,
// so demo runs never inflate the real funnel (briefs started, records shown…).
// Reads storage directly to keep this module free of app imports.
const inDemo = (): boolean => {
  try {
    const raw = localStorage.getItem("haleo:active_invite");
    return !!raw && JSON.parse(raw)?.demo === true;
  } catch {
    return false;
  }
};

export function track(event: AnalyticsEvent, properties?: Record<string, unknown>) {
  if (!initialized) return;
  if (!event.startsWith("demo_") && inDemo()) return;
  if (isDev) {
    // eslint-disable-next-line no-console
    console.info("[analytics]", event, properties ?? {});
    return;
  }
  try {
    posthog.capture(event, properties);
  } catch (e) {
    // never let analytics break the app
    // eslint-disable-next-line no-console
    console.warn("[analytics] capture failed", e);
  }
}

export type IdentifyProps = {
  user_type?: "homeowner" | "contractor";
  is_pilot_user?: boolean;
  signup_method?: "email" | "google";
  city?: string;
  created_at?: string;
};

export function identify(distinctId: string, props?: IdentifyProps) {
  if (!initialized) return;
  if (isDev) {
    // eslint-disable-next-line no-console
    console.info("[analytics] identify", distinctId, props ?? {});
    return;
  }
  try {
    posthog.identify(distinctId, props as Record<string, unknown>);
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn("[analytics] identify failed", e);
  }
}

export function resetAnalytics() {
  if (!initialized || isDev) return;
  try {
    posthog.reset();
  } catch {
    /* noop */
  }
}

export function setPersonProperties(props: Record<string, unknown>) {
  if (!initialized) return;
  if (isDev) {
    // eslint-disable-next-line no-console
    console.info("[analytics] set person props", props);
    return;
  }
  try {
    posthog.setPersonProperties(props);
  } catch {
    /* noop */
  }
}
