// /find: "Find the three who fit" (docs/find-flow.md). The homeowner's project,
// said in one sentence on the homepage, answered with the three contractors
// who fit, then a quote request in as few taps as it takes:
//   crews   → the three, ranked and explained (crewFit). Free, and they stay
//             free: tap a name to call them yourself. Under them, the one paid
//             thing: "we take it from here", $49 (TakeItFromHere, docs/concierge.md).
//             A slideout asks two things: how big, and when.
//   more    → photos for sharper quotes, Haleo's read in place, what to fix.
//   preview → the request exactly as each contractor gets it, how to reach
//             them, when a visit works. Pay (Stripe Checkout, kind "project").
//   sent    → back from paying: who we're reaching, what happens now, and
//             their home's history, unlocked.
// The step lives in the URL (?step=), so the phone's Back button walks back.
// Nothing else on any screen: no house card, no story, no share bar.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Loader2, MapPin } from "lucide-react";
import Logo from "@/components/Logo";
import DetailSheet from "@/components/house/DetailSheet";
import { CrewCard, HowRanked } from "@/components/house/HouseLead";
import { useContractorJump } from "@/components/house/ContractorJump";
import BriefEmailPreview from "@/components/brief/BriefEmailPreview";
import Chips from "@/components/find/Chips";
import SharperQuotes from "@/components/find/SharperQuotes";
import TakeItFromHere from "@/components/find/TakeItFromHere";
import RequestNext from "@/components/find/RequestNext";
import BeforeYouCall from "@/components/find/BeforeYouCall";
import AduPlannerSoon from "@/components/find/AduPlannerSoon";
import PremiumStory from "@/components/find/PremiumStory";
import PermitReadCard from "@/components/find/PermitReadCard";
import { closeOutNote } from "@/lib/closeOut";
import { TIMELINE_WORDS } from "../../supabase/functions/_shared/permitTimeline";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { track } from "@/lib/analytics";
import { houseAddress, isSanJoseZip, looksLikeStreet } from "@/lib/houseLookup";
import { useHomeData } from "@/lib/useHomeData";
import { houseReport, lower } from "@/lib/houseReport";
import { useAreaContractors } from "@/lib/useAreaData";
import { crewsForJob, jobOf, type Job } from "@/lib/projectCrews";
import { forContractor, headsUps, homeWork, leadLine, type HeadsUp } from "@/lib/crewFit";
import { addressOf, streetOf } from "@/lib/areaContractors";
import { nameList, START_OPTIONS } from "@/lib/findFlow";
import { headJobs, partSize, PARTS, permitNote, projectAskUrl, recordWork, scopeBrief, scopeFromParams, scopeJob, scopeLabel, scopeSentence, scopeSpace, scopeTitle, sizesLine, type PartKey, type Scope } from "@/lib/projectScope";
import { shortlistUrl } from "@/lib/homeGateway";
import { painOptionsFor, useIntake, type IntakeData, type Timeline } from "@/lib/intake";
import type { RoomSize } from "@/lib/roomFacts";
import { useSpaceAnalysis, getSessionId as mediaSession, uploadMediaIfNeeded } from "@/lib/spaceAnalysis";
import { readOf } from "@/lib/spaceFindings";
import { buildBriefSnapshot, projectTypeLabel } from "@/lib/contractors";
import { canBeReached, sendBrief } from "@/lib/sendBrief";
import { unsignedLine } from "@/lib/planWork";
import { cardLabel, centsLabel, homeCredit, homeKey, PROJECT_CENTS, PROJECT_PRICE, savedCard, startCheckout, type SavedCard } from "@/lib/billing";
import { CONCIERGE, VISIT_TIMES } from "../../supabase/functions/_shared/concierge";

type Step = "crews" | "more" | "preview" | "sent";
const STEPS: Step[] = ["crews", "more", "preview", "sent"];
const TOP = 3;

const eyebrow = "text-[12px] font-semibold uppercase tracking-[0.1em] text-accent-soft-foreground";
const headline = "mt-2 font-display text-[26px] font-semibold leading-[1.15] tracking-[-0.02em] min-[390px]:text-[26px] md:text-[26px]";
const primary =
  "inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-foreground px-6 text-[16px] font-semibold text-background shadow-lift transition-smooth hover:bg-foreground/90 disabled:opacity-40";

/** The request, once it exists: reused if they come back from checkout and try again. */
type Sent = { names: string[]; reach: string | null; batchId?: string };
const sentKey = (k: string) => `haleo:find:sent:${k}`;
const readSent = (k: string): Sent | null => {
  try {
    return JSON.parse(sessionStorage.getItem(sentKey(k)) ?? "null");
  } catch {
    return null;
  }
};

export default function Find() {
  const [params, setParams] = useSearchParams();
  const street = params.get("street") ?? "";
  const zip = params.get("zip") ?? "";
  // What they're doing: a whole home, up to three rooms (each its own goal), one big job, or one trade.
  const scope = scopeFromParams(params);
  const scopeKey = scope.map((p) => `${p.key}:${p.vibe ?? ""}:${p.words ?? ""}`).join("|");
  const step: Step = STEPS.includes(params.get("step") as Step) ? (params.get("step") as Step) : "crews";
  const ok = looksLikeStreet(street) && isSanJoseZip(zip);
  if (!ok) return <Navigate to="/?for=project" replace />;
  return <Flow key={`${street}|${zip}|${scopeKey}`} street={street} zip={zip} scope={scope} scopeKey={scopeKey} step={step} params={params} setParams={setParams} />;
}

function Flow({
  street,
  zip,
  scope,
  scopeKey,
  step,
  params,
  setParams,
}: {
  street: string;
  zip: string;
  scope: Scope;
  scopeKey: string;
  step: Step;
  params: URLSearchParams;
  setParams: ReturnType<typeof useSearchParams>[1];
}) {
  const job = useMemo(() => scopeJob(scope), [scopeKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // For the events: the first thing they named ("kitchen", "whole", "flooring") and how many rooms.
  const jobKey = scope[0].key;
  // An ADU (or a garage turned into a home): the ADU planner offer follows the names.
  const isAdu = jobKey === "adu" || jobKey === "garage";
  const rooms = scope.length;
  const scopeParts = useMemo(() => scope.map((x) => x.key), [scopeKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // Arrived from /house to close out an unfinished permit: keep that reason in view.
  const from = params.get("from") === "closeout" ? "closeout" : null;
  // A trade the city rarely permits: said plainly, never guessed at.
  const noPermits = permitNote(scope);
  const { user } = useAuth();
  const hk = homeKey(street, zip);
  const go = (s: Step) => {
    const next = new URLSearchParams(params);
    if (s === "crews") next.delete("step");
    else next.set("step", s);
    setParams(next);
    window.scrollTo({ top: 0 });
  };

  // The home's own record: the heads-ups for this job, and later its history.
  const address = useMemo(() => houseAddress(street, zip), [street, zip]);
  const homeData = useHomeData(address);
  const report = useMemo(
    () => houseReport({ street, zip, signal: homeData.signal, parcel: homeData.parcel, inspections: homeData.inspections, reader: "project" }),
    [street, zip, homeData.signal, homeData.parcel, homeData.inspections],
  );
  const home = useMemo(() => homeWork(report.rows), [report.rows]);
  const streetName = report.street?.name ?? streetOf(street);
  const recordReady = homeData.settled || !!(homeData.parcel && homeData.cityDone);
  // What this home's record means for the work: each room's heads-ups, once each.
  const heads = useMemo(() => {
    const many = scope.length > 1 || jobKey === "whole";
    const out: HeadsUp[] = [];
    for (const k of headJobs(scope)) {
      const j = jobOf(k);
      if (!j) continue;
      for (const h of headsUps(many ? ({ ...j, ask: scopeLabel(scope) } as Job) : j, home)) if (!out.some((x) => x.id === h.id)) out.push(h);
    }
    return out.slice(0, 2);
  }, [home, scopeKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const unfinished = report.rows.filter((x) => x.state === "expired" || x.state === "open");
  // Everything on file for this home, for "We read all 14 permits…" and the history offer.
  const realRows = report.rows.filter((x) => x.state !== "cancelled");
  const since = realRows.reduce<number | null>((m, x) => (x.year && (!m || x.year < m) ? x.year : m), null);
  const recordLine = heads.length
    ? forContractor(heads)
    : unfinished.length
      ? `${unfinished.length === 1 ? "an earlier permit" : `${unfinished.length} earlier permits`} never got a final sign-off (latest: ${lower(unfinished[0].what)}${unfinished[0].year ? `, ${unfinished[0].year}` : ""}).`
      : null;

  // Who fits.
  const area = useAreaContractors(zip, true);
  const ranked = useMemo(() => crewsForJob(area.crews, job, streetName, 10), [area.crews, job, streetName]);
  const [more, setMore] = useState(false);
  const [picked, setPicked] = useState<Set<string> | null>(null);
  const chosen = picked ?? new Set(ranked.slice(0, TOP).map((c) => c.id));
  const chosenCrews = ranked.filter((c) => chosen.has(c.id));
  const toggle = (id: string) => {
    const next = new Set(chosen);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setPicked(next);
  };
  const loading = area.status === "idle" || area.status === "loading";
  const found = !loading && area.status !== "failed" && ranked.length > 0;
  // The inline ask and the sticky one are the same button: only one shows at a time.
  // (Watched by element, not ref: the button only appears once the list has loaded.)
  const [askEl, askRef] = useState<HTMLButtonElement | null>(null);
  const [hideSticky, setHideSticky] = useState(true);
  useEffect(() => {
    if (!askEl || typeof IntersectionObserver === "undefined") return setHideSticky(true);
    // Hidden until they've scrolled past the offer: before it, the offer is the next thing they read.
    const io = new IntersectionObserver(([e]) => setHideSticky(e.isIntersecting || e.boundingClientRect.top > 0), { threshold: 0.6 });
    io.observe(askEl);
    return () => io.disconnect();
  }, [askEl]);
  const jump = useContractorJump({ from: window.location.pathname + window.location.search, zip, street: streetName });

  // The brief they're building, fresh for this project.
  const { data, setData, update, addMedia, removeMedia } = useIntake();
  const fresh = useRef(false);
  useEffect(() => {
    if (fresh.current) return;
    fresh.current = true;
    const key = `${hk}|${scopeKey}`;
    let same = false;
    try {
      same = sessionStorage.getItem("haleo:find:brief") === key;
      sessionStorage.setItem("haleo:find:brief", key);
    } catch {
      /* fine */
    }
    if (!same) setData({ ...scopeBrief(street, zip, scope) } as IntakeData);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (step === "crews" && !loading) track(noPermits?.kind === "none" ? "find_no_permit_trade" : "find_crews_viewed", { job: jobKey, rooms, count: ranked.length, zip, from });
    if (step === "crews" && !loading && ranked.length && noPermits?.kind !== "none") track("find_offer_viewed", { job: jobKey, count: ranked.length });
    if (step === "preview") track("find_preview_viewed", { job: jobKey, photos: data.media.length });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, loading]);

  // The free finding, counted once: trust earned before anything is asked.
  const finding = recordReady ? heads[0]?.id ?? null : null;
  useEffect(() => {
    if (finding) track("find_finding_shown", { job: jobKey, finding });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finding]);

  // The slideout: how big (one row per room, none for a plumber), and when.
  const [details, setDetails] = useState(false);
  const sized = scope.map((p) => ({ key: p.key, size: partSize(p.key) })).filter((x): x is { key: PartKey; size: NonNullable<ReturnType<typeof partSize>> } => !!x.size);
  // The first room's size is the brief's own; the others ride along in its size line.
  const [sizes, setSizes] = useState<Partial<Record<PartKey, RoomSize["bucket"]>>>({});
  const sizeOf = (k: PartKey) => (k === sized[0]?.key ? data.roomSize?.bucket : sizes[k]) ?? null;
  const pickSize = (k: PartKey, v: RoomSize["bucket"]) => (k === sized[0]?.key ? update({ roomSize: { bucket: v } }) : setSizes((s) => ({ ...s, [k]: v })));

  // Photos and the read.
  const analysis = useSpaceAnalysis(data);
  const read = readOf(analysis.analysis?.read);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const room = data.room && data.room !== "addition" ? data.room : "other";
  const fixOptions = painOptionsFor(room, data.goals ?? []);
  const keepRead = () => {
    const a = analysis.analysis;
    if (analysis.status !== "ready" || !a) return;
    update({
      approvedAnalysis: {
        summary: a.summary,
        sections: a.sections,
        findings: a.findings,
        read: a.read,
        answers: (a.read?.questions ?? []).filter((q) => answers[q.id]).map((q) => ({ id: q.id, question: q.question, answer: answers[q.id] })),
        approvedAt: new Date().toISOString(),
        mediaIds: data.media.map((m) => m.id),
      },
    });
  };

  // Sending.
  const [guest, setGuest] = useState({ name: "", phone: "", email: "" });
  // When a visit could happen (optional): goes in the brief, and into the call script.
  const [visitTimes, setVisitTimes] = useState<string[]>([]);
  const [nudge, setNudge] = useState(false);
  const [sending, setSending] = useState(false);
  // What's happening right now, said on the button: saving the request, then paying.
  const [stage, setStage] = useState<string | null>(null);
  // Already bought this home's history? It's part of "we take it from here", so it comes off (the checkout applies the same credit).
  const [credit, setCredit] = useState(0);
  // The card Stripe kept from their first payment: then paying is one tap here, never a second checkout.
  const [card, setCard] = useState<SavedCard | null>(null);
  useEffect(() => {
    if (!user || user.is_anonymous) {
      setCredit(0);
      setCard(null);
      return;
    }
    let alive = true;
    homeCredit(street, zip).then((c) => alive && setCredit(c));
    savedCard().then((c) => alive && setCard(c));
    return () => {
      alive = false;
    };
  }, [user, street, zip]);
  const projectPrice = credit ? centsLabel(PROJECT_CENTS - credit) : PROJECT_PRICE;
  const [sent, setSent] = useState<Sent | null>(() => readSent(hk));
  const projectLabel = scopeLabel(scope) || projectTypeLabel(data);
  const homeownerName = (user?.user_metadata?.full_name as string | undefined) ?? undefined;
  const record = recordLine ? recordLine[0].toUpperCase() + recordLine.slice(1) : null;
  // The size in the terms they picked it in (a roof is the home's size, not a room's).
  const snapshotOf = (d: IntakeData) => {
    const base = buildBriefSnapshot(d, homeownerName);
    const size = sizesLine(scope, { ...sizes, ...(sized[0] ? { [sized[0].key]: d.roomSize?.bucket } : {}) });
    return {
      ...base,
      room_size: size ?? (d.roomSize?.bucket ? base.room_size : undefined),
      projectType: projectLabel,
      ...(record ? { home_record: record } : {}),
      ...(visitTimes.length ? { visit_times: visitTimes } : {}),
    };
  };
  const summary = useMemo(() => snapshotOf(data), [data, sizes, homeownerName, projectLabel, record, visitTimes]); // eslint-disable-line react-hooks/exhaustive-deps

  // Build the request once, then hand it to Stripe. Coming back from a cancelled
  // checkout reuses it, so nothing goes out twice.
  const send = async () => {
    if (!chosenCrews.length) return go("crews");
    if (!canBeReached(user, guest)) return setNudge(true);
    setSending(true);
    let paying = false;
    try {
      const names = chosenCrews.map((c) => c.name);
      let batchId = sent && sent.names.join("|") === names.join("|") ? sent.batchId : undefined;
      if (!batchId) {
        setStage(data.media.length ? "Saving your request and photos…" : "Saving your request…");
        // Their photos travel with the brief: uploaded once, linked in it.
        const session = mediaSession();
        const media = await Promise.all(data.media.map(async (m) => ({ ...m, uploadedUrl: m.uploadedUrl ?? (await uploadMediaIfNeeded(m, session)) ?? undefined })));
        const withMedia = { ...data, media, homeownerName: guest.name.trim() || data.homeownerName, homeownerPhone: guest.phone.trim() || data.homeownerPhone };
        setData(withMedia);
        const ids = chosenCrews.map((c) => c.id);
        const { data: contacts } = await supabase.from("contractors").select("id, email").in("id", ids);
        const emailOf = new Map(((contacts ?? []) as { id: string; email: string | null }[]).map((c) => [c.id, c.email]));
        ({ batchId } = await sendBrief({
          data: withMedia,
          summary: snapshotOf(withMedia),
          recipients: chosenCrews.map((c) => ({ id: c.id, name: c.name, email: emailOf.get(c.id) ?? null })),
          user: user ? { id: user.id, email: user.email } : null,
          guest,
          homeownerName,
          neighborhood: streetName ? `${streetName}, San Jose` : "San Jose",
          // We reach them, once it's paid. Nothing goes to them before.
          notify: false,
        }));
        const done: Sent = { names, reach: guest.phone.trim() || guest.email.trim() || user?.email || null, batchId };
        try {
          sessionStorage.setItem(sentKey(hk), JSON.stringify(done));
        } catch {
          /* fine */
        }
        setSent(done);
        track("find_request_sent", { job: jobKey, rooms, from, count: ids.length, photos: media.length, read: !!withMedia.approvedAnalysis, size: !!data.roomSize, start: data.timeline ?? null, visit_times: visitTimes.length });
      }
      // Back to this same /find, on the sent step once paid, on the preview if they back out.
      const back = new URLSearchParams(params);
      back.delete("step");
      back.delete("paid");
      paying = true;
      setStage(card ? `Paying ${projectPrice} on ${cardLabel(card)}…` : "Opening secure checkout…");
      const res = await startCheckout({ kind: "project", batchId: batchId!, street, zip, returnPath: `/find?${back.toString()}`, oneTap: !!card });
      if ("granted" in res) {
        if (res.why === "one_tap") track("find_concierge_paid", { job: jobKey, count: chosenCrews.length, one_tap: true, credit });
        go("sent");
      }
      else if ("error" in res) {
        toast({ title: "We couldn't open the payment", description: res.error, variant: "destructive" });
        setSending(false);
        setStage(null);
      }
    } catch (e) {
      track("error_edge_function", { where: "find_send", message: e instanceof Error ? e.message : String(e) });
      // Paying on a saved card can't charge twice: a retry reuses the same payment.
      toast({
        title: "That didn't go through",
        description: paying && card ? "Try again in a moment. You won't be charged twice." : "Nothing was charged. Try again in a moment.",
        variant: "destructive",
      });
      setSending(false);
      setStage(null);
    }
  };

  // Back from Stripe, paid: counted once (the webhook is what actually opens the request).
  const paid = params.get("paid") === "1";
  useEffect(() => {
    if (step === "sent" && paid) track("find_concierge_paid", { job: jobKey, count: sent?.names.length ?? null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Landing on a step that isn't ready yet (a reload, a shared link): back to the start.
  const lost = (step === "more" || step === "preview") && !loading && !chosenCrews.length;
  useEffect(() => {
    if (lost) go("crews");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lost]);
  const said = scopeSentence(scope);

  return (
    <div className="min-h-screen bg-cream">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4 sm:px-6">
        <Logo />
        {step !== "sent" && (
          <button
            type="button"
            onClick={() => (step === "crews" ? (window.location.href = projectAskUrl(street, zip)) : window.history.back())}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 text-[14px] text-foreground/70 transition-smooth hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </button>
        )}
      </header>

      <main className="mx-auto max-w-3xl px-5 pb-36 sm:px-6">
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            {step === "crews" && (
              <>
                <p className={eyebrow}>
                  {jobKey === "other" ? "Your project" : job.label} · {zip}
                </p>
                <h1 className={headline}>
                  {noPermits?.kind === "none" ? (
                    <>
                      Who fits <em className="not-italic text-muted-foreground">your {scopeTitle(scope)}.</em>
                    </>
                  ) : noPermits ? (
                    <>
                      Three remodelers near you, <em className="not-italic text-muted-foreground">for your {scopeTitle(scope)}.</em>
                    </>
                  ) : found ? (
                    // The moment they have names: say it like good news, then what it's for.
                    <>
                      Found them. <em className="not-italic text-muted-foreground">{ranked.length < TOP ? `The ${ranked.length === 1 ? "one" : "two"} who fit` : "The three who fit"} your {scopeTitle(scope)}.</em>
                    </>
                  ) : (
                    <>
                      The three who fit <em className="not-italic text-muted-foreground">your {scopeTitle(scope)}.</em>
                    </>
                  )}
                </h1>
                {from ? (
                  <p className="mt-3 text-[16px] leading-relaxed text-foreground/75">
                    {closeOutNote(report.rows) ?? "Closing out an unfinished permit. These contractors have pulled permits for work like it near you."}
                  </p>
                ) : (
                  <p className="mt-3 text-[16px] leading-relaxed text-foreground/75 md:text-[16px]">
                    <span className="italic">"{said}"</span>
                    {!noPermits && ` We read every permit in ${zip} and found who's done work like yours.`}
                  </p>
                )}

                {noPermits?.kind === "none" ? (
                  // Landscaping, fences: nothing in the records to match on, so no list. Their own names, read instead.
                  <div className="mt-7 rounded-2xl bg-card p-5 shadow-soft md:p-6">
                    <p className="text-[15px] leading-relaxed text-foreground/85">{noPermits.text}</p>
                    <p className="mt-4 text-[15px] font-semibold">Got a few names from a neighbor or a thread?</p>
                    <p className="mt-0.5 text-[14px] text-muted-foreground">Paste the thread or the names. We'll pull out each one and read their city record.</p>
                    <Link
                      to={shortlistUrl({ zip })}
                      onClick={() => track("find_someone_in_mind", { via: "no_permit_trade" })}
                      className="mt-4 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-foreground px-5 text-[15px] font-semibold text-background transition-smooth hover:bg-foreground/90"
                    >
                      Check the names I have <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                ) : loading ? (
                  <p className="mt-8 flex items-start gap-2.5 rounded-2xl bg-card p-5 text-[14px] text-muted-foreground shadow-soft">
                    <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-accent" />
                    <span>Reading every permit in {zip} from the city. The first look at a ZIP can take a minute; after that it's instant.</span>
                  </p>
                ) : area.status === "failed" ? (
                  <p className="mt-8 rounded-2xl bg-card p-5 text-[14px] text-muted-foreground shadow-soft">We couldn't read {zip}'s permits just now. Try again in a minute.</p>
                ) : !ranked.length ? (
                  <>
                  <p className="mt-8 rounded-2xl bg-card p-5 text-[14px] leading-relaxed text-muted-foreground shadow-soft">
                    No one has pulled {job.permits} in {zip} in the records we hold yet. We won't pad the list.
                  </p>
                  {/* No names yet, but the bigger question still stands: where it'd go and how big. */}
                  {isAdu && <AduPlannerSoon street={street} zip={zip} place={addressOf(street) ?? "your lot"} className="mt-6" />}
                  </>
                ) : (
                  <>
                    {area.status === "growing" && (
                      <p className="mt-5 flex items-center gap-2 text-[12px] text-muted-foreground">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" /> Reading the rest of {zip}. The list may still shift.
                      </p>
                    )}
                    {noPermits && <p className="mt-6 rounded-2xl border border-border bg-card/70 p-4 text-[14px] leading-relaxed text-foreground/80">{noPermits.text}</p>}
                    <ul className="mt-6 space-y-2.5">
                      {(more ? ranked : ranked.slice(0, TOP)).map((c, i) => (
                        <li key={c.id}>
                          <CrewCard
                            crew={c}
                            lead={i === 0 ? leadLine(c, ranked, job, zip, { home, street: streetName }) : null}
                            job={job}
                            zip={zip}
                            home={home}
                            check={i < TOP}
                            fold
                            on={chosen.has(c.id)}
                            onToggle={() => toggle(c.id)}
                            onOpen={() => {
                              track("house_area_crew_opened", { on_street: c.mine, job: jobKey, general: c.general, from: "find" });
                              jump.open(c.name, c.id);
                            }}
                          />
                        </li>
                      ))}
                    </ul>
                    {ranked.length < TOP && (
                      <p className="mt-3 text-[14px] text-muted-foreground">
                        Only {ranked.length} contractor{ranked.length === 1 ? " has" : "s have"} {job.permits} in {zip} in the records we hold. We won't pad the list.
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <HowRanked job={job} />
                      {ranked.length > TOP && (
                        <button type="button" onClick={() => setMore((x) => !x)} className="min-h-[40px] text-[14px] font-semibold underline-offset-4 hover:underline">
                          {more ? "Just the top three" : `See ${ranked.length - TOP} more`}
                        </button>
                      )}
                    </div>
                    {/* The moment they have names: everything we'd do, said once, and one button. */}
                    <TakeItFromHere
                      ref={askRef}
                      count={chosenCrews.length}
                      onTake={() => {
                        track("find_offer_clicked", { job: jobKey, count: chosenCrews.length, where: "inline" });
                        setDetails(true);
                      }}
                      address={recordReady ? addressOf(street) : null}
                      permits={recordReady ? realRows.length : 0}
                      since={since}
                      credit={credit}
                      card={card ? cardLabel(card) : null}
                      className="mt-6"
                    />
                    {/* An ADU is a bigger decision than who builds it: where it'd go and how big, coming as a premium planner. */}
                    {isAdu && <AduPlannerSoon street={street} zip={zip} place={addressOf(street) ?? "your lot"} className="mt-10" />}
                    {/* Then the story, in two acts: what we just did for them, then what's next. */}
                    <p className="mt-12 text-[12px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Two neighbors, the same remodel</p>
                    <PremiumStory
                      from="find"
                      className="mt-3"
                      acts={{
                        done: "This part's done. Mike's still reading 40 replies. You got your three in seconds.",
                        next: "You've got your three. Now what? Here's how the rest goes, with us and without.",
                      }}
                    />
                    {/* Last, what we noticed reading the records, left with them like a friend would. */}
                    <BeforeYouCall
                      timeline={rooms === 1 && TIMELINE_WORDS[jobKey] ? { zip, job: jobKey, permits: job.permits } : null}
                      heads={recordReady ? heads : []}
                      permits={realRows.length}
                      since={since}
                      address={addressOf(street)}
                      project={projectLabel}
                      className="mt-12"
                    />
                    {/* The same button, at the bottom of the screen, whenever the one above is out of sight. */}
                    <Sticky hidden={hideSticky}>
                      <button
                        type="button"
                        disabled={!chosenCrews.length}
                        onClick={() => {
                          track("find_offer_clicked", { job: jobKey, count: chosenCrews.length, where: "sticky" });
                          setDetails(true);
                        }}
                        className={primary}
                      >
                        {chosenCrews.length ? `Yes, take it from here · ${projectPrice}` : "Pick who we should reach"} <ArrowRight className="h-4 w-4" />
                      </button>
                    </Sticky>
                    <p className="mt-6 text-[12px] leading-snug text-muted-foreground">Ranked by San José's permit records, not reviews. We don't vet or endorse anyone.</p>
                  </>
                )}
              </>
            )}

            {step === "more" && (
              <>
                <p className={eyebrow}>Optional · about a minute</p>
                <h1 className={headline}>
                  Add a few photos, <em className="not-italic text-muted-foreground">get sharper quotes.</em>
                </h1>
                <p className="mt-3 text-[16px] leading-relaxed text-foreground/75">Contractors quote closer to the real number when they can see the space. Share only what you're comfortable with.</p>
                <div className="mt-5">
                  <PermitReadCard
                    parts={scopeParts}
                    fixes={data.painPoints}
                    note={[data.notes ?? "", ...scope.map((x) => x.words ?? "")].join(" ")}
                    timeline={rooms === 1 && TIMELINE_WORDS[jobKey] && job ? { zip, job: jobKey, permits: job.permits } : null}
                  />
                </div>
                <div className="mt-7">
                  <SharperQuotes
                    media={data.media}
                    onAdd={addMedia}
                    onRemove={removeMedia}
                    status={analysis.status}
                    read={read}
                    readNotes={analysis.analysis?.notes}
                    readError={analysis.error}
                    onRetry={analysis.retry}
                    answers={answers}
                    onAnswer={(id, a) => setAnswers((cur) => ({ ...cur, [id]: a }))}
                    fixOptions={fixOptions}
                    fixes={data.painPoints}
                    onFix={(v) => update({ painPoints: data.painPoints.includes(v) ? data.painPoints.filter((x) => x !== v) : [...data.painPoints, v] })}
                    note={data.notes ?? ""}
                    onNote={(v) => update({ notes: v })}
                    space={scopeSpace(scope)}
                    rooms={scope.length > 1 ? scope.map((x) => PARTS[x.key].label) : undefined}
                  />
                </div>
                <Sticky>
                  <button
                    type="button"
                    onClick={() => {
                      keepRead();
                      go("preview");
                    }}
                    className={primary}
                  >
                    Continue <ArrowRight className="h-4 w-4" />
                  </button>
                </Sticky>
              </>
            )}

            {step === "preview" && (
              <>
                <p className={eyebrow}>Your request</p>
                <h1 className={headline}>
                  This is what <em className="not-italic text-muted-foreground">your contractor will see.</em>
                </h1>
                <p className="mt-3 text-[16px] leading-relaxed text-foreground/75">
                  {nameList(chosenCrews.map((c) => c.name)).replace(/\.$/, "")} {chosenCrews.length === 1 ? "gets" : "each get"} exactly this.
                </p>
                <div className="mt-6">
                  <BriefEmailPreview projectLabel={projectLabel} recordWork={scope.length > 1 || jobKey === "whole" || PARTS[jobKey].group === "trade" ? recordWork(scope) : projectLabel} neighborhood={streetName ? `${streetName}, San Jose` : "San Jose"} zip={zip} summary={summary} media={data.media} />
                </div>

                {/* When a visit could work: it goes in the brief, and into the first call. */}
                <div className="mt-5">
                  <p className="text-[15px] font-semibold">
                    When could they come see it? <span className="font-normal text-muted-foreground">Optional</span>
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="When a visit could work">
                    {VISIT_TIMES.map((t) => {
                      const on = visitTimes.includes(t);
                      return (
                        <button
                          key={t}
                          type="button"
                          aria-pressed={on}
                          onClick={() => setVisitTimes((v) => (on ? v.filter((x) => x !== t) : [...v, t]))}
                          className={`min-h-[44px] rounded-full border px-4 text-[14px] transition-colors duration-100 active:scale-[0.98] ${on ? "border-foreground bg-foreground text-background" : "border-border bg-background hover:border-foreground/40"}`}
                        >
                          {t}
                        </button>
                      );
                    })}
                  </div>
                </div>
                {/* Then the one decision: Haleo does the chasing, or they do. Sign-up and payment only once they pick Haleo. */}
                <RequestNext
                  crews={chosenCrews.map((c) => ({ id: c.id, name: c.name }))}
                  price={projectPrice}
                  job={jobKey}
                  onProfile={(c) => jump.open(c.name, c.id)}
                  checkout={
                    <>
                {!user?.email && (
                  <div className="mb-4">
                    <p className="text-[15px] font-semibold">First, where should Haleo reach you?</p>
                    <p className="mt-0.5 text-[14px] text-muted-foreground">A phone or an email, so you hear who's coming, and when.</p>
                    <div className="mt-3 grid gap-2 sm:grid-cols-3">
                      {(
                        [
                          { k: "name", label: "First name", type: "text", auto: "given-name", mode: "text" },
                          { k: "phone", label: "Phone", type: "tel", auto: "tel", mode: "tel" },
                          { k: "email", label: "Email", type: "email", auto: "email", mode: "email" },
                        ] as const
                      ).map((f) => (
                        <input
                          key={f.k}
                          aria-label={f.label}
                          placeholder={f.label}
                          type={f.type}
                          inputMode={f.mode}
                          autoComplete={f.auto}
                          value={guest[f.k]}
                          onChange={(e) => {
                            setGuest((g) => ({ ...g, [f.k]: e.target.value }));
                            setNudge(false);
                          }}
                          className="h-12 min-w-0 rounded-xl border border-border bg-background px-4 text-[16px] outline-none transition-smooth focus:border-foreground"
                        />
                      ))}
                    </div>
                    {nudge && <p className="mt-2 text-[14px] text-destructive">Add a phone or an email so we can keep you posted.</p>}
                  </div>
                )}
                  <button type="button" onClick={send} disabled={sending} className={`${primary} !bg-amber-500 !text-foreground hover:!bg-amber-400`}>
                    {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} {sending ? (stage ?? (card ? "Paying…" : "Opening checkout…")) : card ? `Pay ${projectPrice} · ${cardLabel(card)}` : `Pay ${projectPrice}, we take it from here`} {!sending && <ArrowRight className="h-4 w-4" />}
                  </button>
                  <p className="mt-2 text-center text-[12px] text-muted-foreground">
                    {card ? "One tap, on the card you used for your home's history. No second checkout." : "Secure checkout by Stripe."}
                  </p>
                    </>
                  }
                />
              </>
            )}

            {step === "sent" && (
              <>
                <motion.span
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 240, damping: 18 }}
                  className="grid h-14 w-14 place-items-center rounded-full bg-sage-soft text-sage"
                >
                  <Check className="h-7 w-7" strokeWidth={2.5} />
                </motion.span>
                <h1 className={`${headline} mt-5`}>
                  Thank you. <em className="not-italic text-muted-foreground">Haleo takes it from here.</em>
                </h1>
                {sent && (
                  <ul className="mt-5 space-y-2">
                    {sent.names.map((n, i) => (
                      <motion.li
                        key={n}
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.2 + i * 0.15 }}
                        className="flex items-center gap-3 rounded-2xl bg-card px-4 py-3.5 text-[16px] font-semibold shadow-soft"
                      >
                        <Check className="h-4 w-4 shrink-0 text-sage" strokeWidth={2.5} /> {n}
                      </motion.li>
                    ))}
                  </ul>
                )}
                <p className="mt-5 text-[16px] leading-relaxed text-foreground/80">
                  Haleo texts each of them your brief {CONCIERGE.within} and sets up the visits. You'll hear from Haleo as visits get booked and bids come in{sent?.reach ? `, at ${sent.reach}` : ""}.
                </p>
                {/* One thing from their own record worth raising at every visit, read, not guessed. */}
                {unsignedLine(realRows) && (
                  <div className="mt-6 rounded-2xl border border-border bg-card p-5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[12px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">Bring this up at each visit</span>
                      <span className="rounded-full border border-border px-2 py-0.5 text-[11px] font-medium text-muted-foreground">Public record</span>
                    </div>
                    <p className="mt-2 text-[16px] leading-snug">{unsignedLine(realRows)}</p>
                    <p className="mt-1.5 text-[14px] leading-snug text-muted-foreground">
                      Ask each of them whether it touches the work you want done. A good contractor will want to know before they quote.
                    </p>
                  </div>
                )}
                {/* Theirs now: the home's whole record, one tap away. */}
                {/^\d/.test(street) && (
                  <Link
                    to={`/house/history?${new URLSearchParams({ street, zip, paid: "1", with: "us" }).toString()}`}
                    onClick={() => track("find_history_opened_after_paid", { job: jobKey })}
                    className="mt-8 flex items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 transition-smooth hover:border-foreground/40"
                  >
                    <span className="min-w-0">
                      <span className="block text-[16px] font-semibold">Your home's history is ready</span>
                      <span className="mt-0.5 block text-[14px] text-muted-foreground">
                        {realRows.length && !report.partial ? `All ${realRows.length} permit${realRows.length === 1 ? "" : "s"} on file for ${addressOf(street)}, in one download.` : `Everything the city holds on ${addressOf(street)}, in one download.`}
                      </span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </Link>
                )}
                <p className="mt-8 text-center text-[14px] text-muted-foreground">
                  <MapPin className="mr-1 inline h-3.5 w-3.5" />
                  {streetName ?? "Your home"}, {zip} ·{" "}
                  <Link to="/" className="underline underline-offset-4 hover:text-foreground">
                    Back to Haleo
                  </Link>
                </p>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Two quick things, then on to photos. */}
      <DetailSheet
        open={details}
        onOpenChange={setDetails}
        title={<>{sized.length ? "Two quick things" : "One quick thing"}</>}
      >
        <div className="space-y-7 pt-1">
          {sized.map(({ key, size }) => (
            <div key={key}>
              <p className="text-[16px] font-semibold">{size.question}</p>
              <div className="mt-3">
                <Chips
                  big
                  label={size.question}
                  options={size.options.map((o) => ({ value: o.value, label: o.label, sub: o.range }))}
                  value={sizeOf(key)}
                  onPick={(v) => pickSize(key, v as RoomSize["bucket"])}
                />
              </div>
            </div>
          ))}
          <div>
            <p className="text-[16px] font-semibold">When do you want to start?</p>
            <div className="mt-3">
              <Chips big label="When to start" options={START_OPTIONS} value={data.timeline ?? null} onPick={(v) => update({ timeline: v as Timeline })} />
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              track("find_details_done", { job: jobKey, rooms, size: data.roomSize?.bucket ?? null, start: data.timeline ?? null });
              setDetails(false);
              go("more");
            }}
            className={primary}
          >
            Continue <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </DetailSheet>
      {jump.element}
    </div>
  );
}

/** The one action, pinned to the bottom of the screen on a phone and at the end of the content on a computer. */
function Sticky({ children, hidden = false }: { children: React.ReactNode; hidden?: boolean }) {
  return (
    <div
      aria-hidden={hidden || undefined}
      className={`sticky bottom-0 z-10 -mx-5 mt-6 bg-gradient-to-t from-cream via-cream to-cream/0 px-5 pb-4 pt-6 transition-all duration-300 sm:-mx-6 sm:px-6 ${hidden ? "pointer-events-none translate-y-4 opacity-0" : ""}`}
    >
      {children}
    </div>
  );
}
