// The /house report: a home's public record, read for the person holding it.
// One thing per screen. A project leads with who fits the job. Everyone else
// (owner, buyer, seller) gets the takeaway card, free, then their home's whole
// history behind one wall: every permit and inspection note in one PDF
// (/house/history). Nothing else competes with those two.
// The reading lives in src/lib/houseReport.ts.
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Loader2 } from "lucide-react";
import { track } from "@/lib/analytics";
import { copyText } from "@/lib/copyText";
import { houseReport, lower, shareMessage, type Reader } from "@/lib/houseReport";
import type { HomeData } from "@/lib/useHomeData";
import { SHARE_TEXT } from "@/lib/houseLookup";
import HouseCard from "@/components/house/HouseCard";
import HouseWrapped from "@/components/house/HouseWrapped";
import HistoryUnlock from "@/components/find/HistoryUnlock";
import RecordFinding from "@/components/find/RecordFinding";
import { useAuth } from "@/context/AuthContext";
import { ProjectCrews } from "@/components/house/HouseLead";
import QuoteRequest from "@/components/house/QuoteRequest";
import CloseOut from "@/components/house/CloseOut";
import OutsideSanJose from "@/components/house/OutsideSanJose";
import HouseSummary from "@/components/house/HouseSummary";
import HistoryDoor from "@/components/house/HistoryDoor";
import { homeSummary } from "@/lib/homeSummary";
import KeepPosted from "@/components/house/KeepPosted";
import { loadRequest, shareRequest, type Picked, type SavedRequest } from "@/lib/quoteRequest";
import { hasHomeAccess, homeKey } from "@/lib/billing";
import { savePicks } from "@/lib/picks";
import { JOB_STARTS, jobOf, type JobKey, type JobStart } from "@/lib/projectCrews";
import type { HouseAs } from "@/lib/homeIntent";
import { useContractorJump } from "@/components/house/ContractorJump";
import { addressOf, streetOf } from "@/lib/areaContractors";
import { forContractor, headsUps, homeWork } from "@/lib/crewFit";

type Props = {
  street: string;
  zip: string;
  data: HomeData;
  reader: Reader;
  /** Who's reading, from the homepage: a buyer ("this home") or a seller. */
  as?: HouseAs | null;
  /** A project's job (?job=kitchen): who has built it nearby leads the page. */
  job?: JobKey | null;
  /** Picking the project on the house page (the crews' chips). */
  onJob?: (job: JobKey) => void;
  onReader: (r: Reader) => void;
  onProject: (job?: JobStart) => void;
  onCheck: (name: string) => void;
  onAnother: () => void;
  /** Arrived from /wrapped: play the house's story as soon as it's read. */
  autoWrap?: boolean;
};

/** While the lookups run: each source ticks off as it answers. */
function Reading({ data }: { data: HomeData }) {
  const lines = [
    { label: "Every permit and document on file with the city", done: data.cityDone },
    { label: "Inspector sign-offs", done: data.inspections.length > 0 || data.settled },
    { label: "Fire, flood and earthquake maps", done: !!data.signal || data.settled },
  ];
  return (
    <div className="mx-auto max-w-xl rounded-3xl border border-border bg-card p-6 shadow-soft md:p-8">
      <p className="font-display text-[22px] font-normal">Reading the record for you…</p>
      <ul className="mt-5 space-y-3">
        {lines.map((l) => (
          <li key={l.label} className="flex items-center gap-3 text-[15px]">
            {l.done ? (
              <motion.span initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="grid h-6 w-6 place-items-center rounded-full bg-sage/15 text-sage">
                <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
              </motion.span>
            ) : (
              <span className="grid h-6 w-6 place-items-center">
                <Loader2 className="h-4 w-4 animate-spin text-accent" />
              </span>
            )}
            <span className={l.done ? "text-foreground" : "text-muted-foreground"}>{l.label}</span>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-[14px] text-muted-foreground">The first look at an address can take up to 20 seconds.</p>
    </div>
  );
}

export default function HouseReport({ street, zip, data, reader, as, job, onJob, onProject, onAnother, autoWrap }: Props) {
  const project = reader === "project";
  const theJob = jobOf(job);
  // The quote request: who they picked, and what they already sent from here.
  const hk = homeKey(street, zip);
  const [requestFor, setRequestFor] = useState<Picked[] | null>(null);
  const [sentReq, setSentReq] = useState<SavedRequest | null>(() => loadRequest(hk));
  const [copied, setCopied] = useState(false);
  const { user } = useAuth();
  const member = !!user && !user.is_anonymous;
  // Arrived from someone's House Wrapped: their story plays, for members.
  const [wrapWanted, setWrapOpen] = useState(!!autoWrap);
  const wrapOpen = wrapWanted && member;
  // Already theirs? Then the history is one tap away, not a second payment.
  const [owned, setOwned] = useState(false);
  useEffect(() => {
    if (!member || project) return;
    let alive = true;
    hasHomeAccess(street, zip).then((yes) => alive && setOwned(yes));
    return () => {
      alive = false;
    };
  }, [member, project, street, zip]);
  const r = useMemo(
    () => houseReport({ street, zip, signal: data.signal, parcel: data.parcel, inspections: data.inspections, reader }),
    [street, zip, data.signal, data.parcel, data.inspections, reader],
  );
  const home = useMemo(() => homeWork(r.rows), [r.rows]);
  const summary = useMemo(() => homeSummary({ rows: r.rows, reader, buyer: as === "buyer" }), [r.rows, reader, as]);
  // They came back signed in from the unlock: count it once.
  useEffect(() => {
    if (!member) return;
    try {
      const from = sessionStorage.getItem("haleo:unlock");
      if (from) {
        sessionStorage.removeItem("haleo:unlock");
        track("house_unlocked", { reason: from });
      }
    } catch {
      /* fine */
    }
  }, [member]);

  const jump = useContractorJump({ from: typeof window !== "undefined" ? window.location.pathname + window.location.search : "/house", zip, street: r.street?.name ?? streetOf(street) });
  if (!data.settled && !(data.parcel && data.signal && data.cityDone)) return <Reading data={data} />;
  // The Census places this address outside San José's city limits (a split ZIP, or a county pocket).
  const place = data.signal?.raw_response?.place;
  if (place && place.inSanJose === false && "city" in place) return <OutsideSanJose street={street} zip={zip} city={place.city} county={place.county} why="place" onRetry={onAnother} />;

  const streetName = r.street?.name ?? streetOf(street);
  const historyUrl = `/house/history?${new URLSearchParams({ street, zip, ...(as ? { as } : {}) }).toString()}`;

  if (project) {
    // What's on the record worth telling a contractor before they quote.
    const unfinishedRows = r.rows.filter((x) => x.state === "expired" || x.state === "open");
    const unfinishedLine = unfinishedRows.length
      ? `${unfinishedRows.length === 1 ? "an earlier permit" : `${unfinishedRows.length} earlier permits`} never got a final sign-off (latest: ${lower(unfinishedRows[0].what)}${unfinishedRows[0].year ? `, ${unfinishedRows[0].year}` : ""}).`
      : null;
    const heads = headsUps(theJob, home);
    const recordLine = heads.length ? forContractor(heads) : unfinishedLine;
    const onFile = r.rows.filter((x) => x.state !== "cancelled");
    const finding = heads.length ? (
      <RecordFinding
        heads={heads}
        permits={onFile.length}
        since={onFile.reduce<number | null>((m, x) => (x.year && (!m || x.year < m) ? x.year : m), null)}
        address={addressOf(street)}
        project={theJob?.ask ?? ""}
        className="mt-4"
      />
    ) : null;
    return (
      <div className="space-y-7 lg:space-y-10">
        {jump.element}
        <ProjectCrews
          zip={zip}
          street={streetName}
          job={theJob}
          home={home}
          onJob={(k) => onJob?.(k)}
          onContractor={(name, id) => jump.open(name, id)}
          onRequest={setRequestFor}
          finding={finding}
          sentSummary={sentReq?.sent.length ? { names: sentReq.sent.map((s) => s.name), onShare: () => shareRequest(sentReq.job, streetName, sentReq.sent) } : null}
        />
        <QuoteRequest
          open={!!requestFor}
          onOpenChange={(o) => !o && setRequestFor(null)}
          homeKey={hk}
          picked={requestFor ?? []}
          job={theJob?.ask ?? null}
          street={streetName}
          zip={zip}
          record={recordLine}
          onSent={setSentReq}
          onSharpen={() => {
            // Sharpen with photos: these contractors stay picked through the brief, and come back ready to send.
            savePicks(requestFor ?? []);
            setRequestFor(null);
            onProject(JOB_STARTS.find((x) => x.label === theJob?.label));
          }}
        />
      </div>
    );
  }

  // The report itself, as text with a link, for a spouse, a client, a buyer's agent.
  const reportUrl = `${window.location.origin}/house?${new URLSearchParams({ street, zip, for: reader, ...(as ? { as } : {}) }).toString()}`;
  const message = shareMessage(r, street, reportUrl);
  // The neighbor gets the tool, never this address.
  const shareTool = async () => {
    const url = `${window.location.origin}/house`;
    track("house_shared", { reader });
    try {
      if (navigator.share) return void (await navigator.share({ text: `${SHARE_TEXT} ${url}` }));
      if (copyText(`${SHARE_TEXT} ${url}`)) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      }
    } catch {
      /* closed the share sheet */
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      {jump.element}
      {/* In short: the answer and what to do. Its steps jump to the cards below. */}
      <HouseSummary summary={summary} street={street} />
      {/* Then the whole history: what's inside that this page doesn't show, behind one door. Right under the answer, because it's what they came for. */}
      {owned ? (
        <HistoryDoor href={historyUrl} rows={r.rows} buyer={as === "buyer"} />
      ) : (
        <HistoryUnlock street={street} zip={zip} rows={r.rows} reading={false} as={as ?? null} from="house" />
      )}

      {/* A permit underway: updates. */}
      <div id="keep-posted" className="scroll-mt-24">
        <KeepPosted rows={r.rows} street={street} zip={zip} />
      </div>
      {/* Only when the record calls for it: an unfinished permit gets who closes it. */}
      <div id="close-out" className="scroll-mt-24 empty:hidden">
        <CloseOut rows={r.rows} reader={reader} as={as} street={street} zip={zip} />
      </div>
      {/* The card to share, folded away: it repeats the record, so it waits until they want it. The summary's "Share or save it" opens it. */}
      <details
        id="share-card"
        className="group scroll-mt-24 rounded-3xl border border-border bg-card"
        onToggle={(e) => (e.currentTarget as HTMLDetailsElement).open && track("house_card_opened", { from: "house" })}
      >
        <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 [&::-webkit-details-marker]:hidden">
          <span>
            <span className="block text-[15px] font-semibold">Make a card to share</span>
            <span className="block text-[13px] text-muted-foreground">Your record on one image, for a buyer's agent, an insurer or Nextdoor.</span>
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
        </summary>
        <div className="px-4 pb-5">
          <HouseCard report={r} street={street} zip={zip} message={message} stickyShare={false} quiet />
        </div>
      </details>

      {/* The loops, quietly: the next house, and the neighbor. */}
      <p className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 pt-2 text-[14px] text-muted-foreground">
        <button type="button" onClick={onAnother} className="min-h-[44px] underline-offset-4 hover:text-foreground hover:underline">
          Touring another house? Look it up
        </button>
        <button type="button" onClick={shareTool} className="min-h-[44px] underline-offset-4 hover:text-foreground hover:underline">
          {copied ? "Link copied" : "Send a neighbor the lookup"}
        </button>
      </p>

      <AnimatePresence>
        {wrapOpen && (
          <HouseWrapped
            report={r}
            street={street}
            zip={zip}
            onClose={() => setWrapOpen(false)}
            onLooseEnds={() => {
              setWrapOpen(false);
              window.location.assign(historyUrl);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
