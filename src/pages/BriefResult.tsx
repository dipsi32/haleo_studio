import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { saveDraft } from "@/lib/userProjects";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Edit3,
  Send,
  ShieldCheck,
  ChevronRight,
  Video,
  Map,
  Ruler,
  Camera,
  Sparkles,
  Play,
  StickyNote,
  Lock,
  Check,
  HelpCircle,
  Pencil,
  AlertCircle,
  ChevronDown,
  X,
  MessageSquarePlus,
  Eye,
  Hammer,
  Quote,
  Home as HomeIcon,
  LogOut,
  UserRound,
} from "lucide-react";
import Logo from "@/components/Logo";
import NotificationBell from "@/components/NotificationBell";
import { useAuth } from "@/context/AuthContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import EditBriefDrawer from "@/components/EditBriefDrawer";
import AddressIntelligenceCard from "@/components/brief/AddressIntelligenceCard";
import DetailSheet from "@/components/house/DetailSheet";
import { useIntake, type MediaAsset } from "@/lib/intake";
import DetailedSpaceAnalysis from "@/components/intake/DetailedSpaceAnalysis";
import { useSpaceAnalysis } from "@/lib/spaceAnalysis";
import { getActiveInvite, inviteCobrand, inviteSendPath, isDemoActive } from "@/lib/invites";
import ProjectSummaryCard from "@/components/ProjectSummaryCard";
import { buildBriefSnapshot } from "@/lib/contractors";
import CobrandLogo from "@/components/CobrandLogo";
import { loadShortlist } from "@/lib/shortlist";
import { projectLabel } from "@/lib/projectName";
import { projectSummary } from "@/lib/projectSummary";
import { track } from "@/lib/analytics";
import {
  buildHomeownerLayer,
  buildContractorLayer,
  buildPermitFlag,
  buildAnalysisSections,
  buildReadiness,
  groupContractorLinesByTrade,
  type ContractorLine,
  type BriefReadiness,
  type TradeGroup,
} from "@/lib/brief";
import { briefDetails, briefHeadline, briefIntro, heroFacts, mediaLine, permitLine, recordStreet, workLine } from "@/lib/briefResult";

// ───── Media tile ─────
const MediaTile = ({ m, onOpen }: { m: MediaAsset; onOpen: (m: MediaAsset) => void }) => {
  const Badge = ({ icon: Icon, label }: { icon: typeof Camera; label: string }) => (
    <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-background/90 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-foreground/80 backdrop-blur">
      <Icon className="h-3 w-3" />
      {label}
    </span>
  );

  if (m.kind === "photo" || m.kind === "inspiration") {
    return (
      <button
        onClick={() => onOpen(m)}
        className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-border bg-secondary shadow-soft transition-smooth hover:-translate-y-0.5 hover:shadow-lift"
      >
        {m.url ? (
          <img src={m.url} alt={m.name} className="h-full w-full object-cover transition-smooth group-hover:scale-[1.03]" />
        ) : (
          <div className="grid h-full w-full place-items-center bg-card text-foreground/30">
            <Camera className="h-8 w-8" />
          </div>
        )}
        <Badge icon={m.kind === "photo" ? Camera : Sparkles} label={m.kind === "photo" ? "Photo" : "Inspo"} />
      </button>
    );
  }
  if (m.kind === "video") {
    return (
      <button
        onClick={() => onOpen(m)}
        className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-border bg-foreground/90 shadow-soft transition-smooth hover:-translate-y-0.5 hover:shadow-lift"
      >
        {m.url ? (
          <video src={m.url} className="h-full w-full object-cover opacity-90" muted playsInline />
        ) : (
          <div className="h-full w-full bg-foreground/80" />
        )}
        <div className="absolute inset-0 grid place-items-center bg-foreground/20">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-background/90 text-foreground shadow-lift transition-smooth group-hover:scale-110">
            <Play className="h-5 w-5 translate-x-0.5 fill-current" />
          </span>
        </div>
        <Badge icon={Video} label="Walkthrough" />
      </button>
    );
  }
  // floorplan
  const isImage = m.mime?.startsWith("image/");
  return (
    <button
      onClick={() => onOpen(m)}
      className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-border bg-secondary shadow-soft transition-smooth hover:-translate-y-0.5 hover:shadow-lift"
    >
      {isImage && m.url ? (
        <img src={m.url} alt={m.name} className="h-full w-full object-cover" />
      ) : (
        <div className="grid h-full w-full place-items-center bg-card text-foreground/40">
          <Map className="h-10 w-10" />
        </div>
      )}
      <Badge icon={Map} label="Floor plan" />
    </button>
  );
};

const MediaLightbox = ({ asset, onClose }: { asset: MediaAsset | null; onClose: () => void }) => (
  <AnimatePresence>
    {asset && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-50 grid place-items-center bg-foreground/80 p-6 backdrop-blur"
      >
        <motion.div
          initial={{ scale: 0.96, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.96, opacity: 0 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="max-h-[88vh] w-full max-w-4xl overflow-hidden rounded-3xl bg-card shadow-lift"
        >
          {asset.kind === "video" ? (
            <video src={asset.url} controls autoPlay className="max-h-[88vh] w-full bg-black" />
          ) : asset.mime?.startsWith("image/") || asset.kind === "photo" || asset.kind === "inspiration" ? (
            <img src={asset.url} alt={asset.name} className="max-h-[88vh] w-full object-contain" />
          ) : (
            <iframe src={asset.url} title={asset.name} className="h-[80vh] w-full" />
          )}
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);

// ───── Basis chip on contractor lines ─────
const BasisChip = ({ basis }: { basis: ContractorLine["basis"] }) => {
  const cfg =
    basis === "grounded"
      ? { label: "From you", icon: Check, cls: "bg-sage-soft text-sage" }
      : basis === "inferred"
        ? { label: "Inferred", icon: AlertCircle, cls: "bg-accent-soft text-accent" }
        : { label: "Open question", icon: HelpCircle, cls: "bg-secondary text-foreground/70" };
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${cfg.cls}`}>
      <Icon className="h-3 w-3" /> {cfg.label}
    </span>
  );
};

// ───── Annotation affordance ─────
// Sits on every section. Lets the homeowner add a margin note the contractor sees.
const AnnotationBlock = ({
  sectionId,
  value,
  onSave,
  locked,
}: {
  sectionId: string;
  value?: string;
  onSave: (id: string, text: string) => void;
  locked: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value ?? "");

  useEffect(() => {
    setDraft(value ?? "");
  }, [value]);

  if (value && !open) {
    return (
      <div className="mt-4 flex items-start gap-3 rounded-2xl border border-accent/20 bg-accent-soft/40 p-3">
        <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-accent">Your note</p>
          <p className="mt-0.5 text-sm leading-relaxed text-foreground/85">{value}</p>
        </div>
        {!locked && (
          <button
            onClick={() => setOpen(true)}
            className="text-xs text-accent underline-offset-4 hover:underline"
          >
            Edit
          </button>
        )}
      </div>
    );
  }

  if (open) {
    return (
      <div className="mt-4 rounded-2xl border border-accent/30 bg-accent-soft/30 p-3">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-accent">Add a note for your contractor</p>
          <button onClick={() => { setOpen(false); setDraft(value ?? ""); }} aria-label="Close">
            <X className="h-3.5 w-3.5 text-foreground/50 hover:text-foreground" />
          </button>
        </div>
        <Textarea
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={2}
          placeholder="e.g. The lighting matters most to me here…"
          className="mt-2 rounded-lg bg-background text-sm"
        />
        <div className="mt-2 flex justify-end gap-2">
          <Button size="sm" variant="ghost" onClick={() => { setOpen(false); setDraft(value ?? ""); }}>
            Cancel
          </Button>
          <Button
            size="sm"
            onClick={() => {
              onSave(sectionId, draft.trim());
              setOpen(false);
            }}
          >
            Save note
          </Button>
        </div>
      </div>
    );
  }

  if (locked) return null;

  return (
    <button
      onClick={() => setOpen(true)}
      className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-medium text-foreground/55 transition-smooth hover:text-accent"
    >
      <MessageSquarePlus className="h-3.5 w-3.5" />
      Add a note for your contractor
    </button>
  );
};


// ───── Where each fact comes from ─────
type Source = "words" | "record" | "read";
const SOURCE: Record<Source, { label: string; cls: string }> = {
  words: { label: "Your words", cls: "border-border bg-secondary text-foreground/70" },
  record: { label: "Public record", cls: "border-sage/30 bg-sage/10 text-sage" },
  read: { label: "Our read", cls: "border-amber-400/40 bg-amber-50 text-amber-700" },
};
const SourceBadge = ({ source, className = "" }: { source: Source; className?: string }) => (
  <span className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-2 py-0.5 align-middle text-[10px] font-medium ${SOURCE[source].cls} ${className}`}>
    {SOURCE[source].label}
  </span>
);

// ───── One row of "the detail": one tap opens its sheet ─────
const DetailRow = ({
  icon: Icon,
  title,
  sub,
  source,
  onOpen,
}: {
  icon: typeof Camera;
  title: string;
  sub: string;
  source: Source;
  onOpen: () => void;
}) => (
  <li>
    <button
      type="button"
      onClick={onOpen}
      className="group flex min-h-[68px] w-full items-center gap-3 px-4 py-3.5 text-left transition-smooth hover:bg-secondary/40 md:px-5"
    >
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-[15px] font-medium leading-tight text-foreground">{title}</span>
          <SourceBadge source={source} />
        </span>
        {sub && <span className="mt-0.5 block truncate text-[13px] text-muted-foreground">{sub}</span>}
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-foreground/40 transition-smooth group-hover:translate-x-0.5 group-hover:text-accent" />
    </button>
  </li>
);

type SheetKind = "preview" | "record" | "photos" | "work" | "words";

// ───── Page ─────
// The answer first ("Your kitchen remodel, ready to send."), a glance at what
// the contractor gets, the one next step pinned to the bottom. Everything else
// is one tap away in a sheet, so nothing is lost and nothing shouts.
const BriefResult = () => {
  const { user: brUser, signOut } = useAuth();
  const { data, update, addMedia, removeMedia, togglePill } = useIntake();
  const navigate = useNavigate();
  const [open, setOpen] = useState<MediaAsset | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [approved, setApproved] = useState(false);
  const [lineEdits, setLineEdits] = useState<Record<number, string>>({});
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [addressPromptOpen, setAddressPromptOpen] = useState(false);
  const [sheet, setSheet] = useState<SheetKind | null>(null);
  const projectIdRef = useRef<string | null>(
    typeof window !== "undefined" ? sessionStorage.getItem("haleo:active_project_id") : null,
  );

  // Auto-save edits made on the result page (annotations, line edits to scope, etc.)
  // so nothing is lost if the homeowner closes the tab or signs out.
  useEffect(() => {
    if (!brUser || !data.room || isDemoActive()) return;
    const t = setTimeout(() => {
      saveDraft(data, projectIdRef.current ?? undefined)
        .then((row) => {
          projectIdRef.current = row.id;
          sessionStorage.setItem("haleo:active_project_id", row.id);
        })
        .catch(() => {/* RLS / offline — ignore */});
    }, 800);
    return () => clearTimeout(t);
  }, [data, brUser]);

  const handleSignOut = async () => {
    await signOut();
    navigate("/", { replace: true });
  };

  const homeowner = useMemo(() => buildHomeownerLayer(data), [data]);
  const contractorLines = useMemo(() => buildContractorLayer(data), [data]);
  const tradeGroups = useMemo(() => groupContractorLinesByTrade(contractorLines), [contractorLines]);
  const permit = useMemo(() => buildPermitFlag(data), [data]);
  const heuristicSections = useMemo(() => buildAnalysisSections(data), [data]);

  // If the user already approved Haleo's read on the intake screen and the media
  // hasn't changed since, reuse that snapshot — don't re-run analysis or wait again.
  const currentMediaKey = useMemo(
    () =>
      data.media
        .filter((m) => m.kind === "photo" || m.kind === "floorplan" || m.kind === "video")
        .map((m) => m.id)
        .sort()
        .join(","),
    [data.media],
  );
  const approvedKey = (data.approvedAnalysis?.mediaIds ?? []).slice().sort().join(",");
  const useApproved = Boolean(data.approvedAnalysis && approvedKey === currentMediaKey);

  // Feed the hook an empty media set when we already have an approved snapshot,
  // so it short-circuits to "idle" and never re-uploads or re-invokes the model.
  const hookIntake = useApproved ? { ...data, media: [] } : data;
  const { status: liveStatus, analysis: liveAnalysis, error: analysisError } = useSpaceAnalysis(hookIntake);

  const analysisStatus = useApproved ? ("ready" as const) : liveStatus;
  const analysis = useApproved
    ? { summary: data.approvedAnalysis!.summary, sections: data.approvedAnalysis!.sections, findings: data.approvedAnalysis!.findings }
    : liveAnalysis;

  // Prefer AI-grounded sections when ready; fall back to heuristic in the meantime.
  const sections = analysis?.sections?.length ? analysis.sections : heuristicSections;
  const readiness = useMemo(() => buildReadiness(data), [data]);

  useEffect(() => {
    setApproved(false);
    setLineEdits({});
  }, [contractorLines]);

  const spaceMedia = data.media.filter((m) => m.kind !== "inspiration");
  const inspirationMedia = data.media.filter((m) => m.kind === "inspiration");
  const annotations = data.annotations ?? {};
  const saveAnnotation = (id: string, text: string) => {
    const next = { ...annotations };
    if (text) next[id] = text;
    else delete next[id];
    update({ annotations: next });
  };

  // Address is required to pull permit + neighborhood intel for contractors.
  // If the homeowner skipped or never entered it, prompt before sending.
  const hasAddress = Boolean(data.address?.city && !data.address?.skipped);
  // Where "see my matches" goes. Logged-out homeowners get a warm sign-up
  // step instead of a cold login wall — their brief is already saved locally.
  // Arrived through a contractor's link? The homeowner already chose them, so
  // the primary path sends the brief to that contractor and nobody else. The
  // open "compare contractors" path stays one click away.
  const invite = useMemo(() => getActiveInvite(), []);
  // The same summary the contractor will get, so the homeowner sees what they're sending.
  const summarySnapshot = useMemo(() => ({ ...buildBriefSnapshot(data), projectType: projectLabel(data) }), [data]);
  const summary = useMemo(() => projectSummary(summarySnapshot), [summarySnapshot]);
  const cobrand = useMemo(() => inviteCobrand(invite), [invite]);
  // The matches are public records: no sign-in in front of them. Asking
  // contractors uses a guest session on the match page itself.
  const compareDestination = "/contractors";
  // Came here from a shortlist of their own names? Send them back to it:
  // the brief now goes into every bid request they send from there.
  const shortlist = useMemo(() => loadShortlist(), []);
  const matchDestination = invite
    ? // The send page starts a guest session itself (InviteSendRoute): no sign-in wall.
      inviteSendPath(invite.token)
    : shortlist
      ? "/shortlist?send=1"
      : compareDestination;
  const handleApproveAndSend = () => {
    if (!hasAddress) {
      setAddressPromptOpen(true);
      return;
    }
    setApproved(true);
    navigate(matchDestination);
  };

  const contractorName = invite ? invite.personName || invite.contractorName : undefined;
  const headline = briefHeadline(readiness.level, summary.title);
  const facts = heroFacts(summary.facts);
  const thumbs = data.media.filter((m) => (m.kind === "photo" || m.kind === "inspiration") && m.url).slice(0, 4);
  const street = recordStreet(data);
  const details = useMemo(() => briefDetails(data), [data]);
  const work = workLine(tradeGroups);
  const isAddition = data.room === "addition";
  const vision = isAddition ? data.visionNote?.trim() || homeowner : homeowner;
  const wordsNoteId = isAddition ? "addition-note" : "vision";

  const openSheet = (kind: SheetKind) => {
    track("brief_detail_opened", { section: kind, readiness: readiness.level, invite: Boolean(invite) });
    setSheet(kind);
  };
  // A photo opened from inside a sheet: close the sheet first, so the
  // lightbox isn't fighting it for the screen.
  const openMedia = (m: MediaAsset) => {
    setSheet(null);
    setTimeout(() => setOpen(m), 200);
  };

  return (
    <div className="min-h-screen bg-gradient-warm">
      <header className="border-b border-border/60 bg-background/70 backdrop-blur">
        <div className="container flex h-16 items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(cobrand ? cobrand.href : brUser ? "/account" : "/")}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground/80 transition-smooth hover:border-accent/40 hover:text-foreground"
              aria-label="Back to my projects"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {cobrand ? "Back" : brUser ? "My projects" : "Home"}
            </button>
            {cobrand ? <CobrandLogo brand={cobrand} className="max-w-[55vw] sm:max-w-none" /> : <span className="hidden sm:inline-flex"><Logo /></span>}
          </div>
          <div className="flex items-center gap-2">
            {brUser && (
              <span className="hidden items-center gap-1.5 rounded-full bg-sage-soft px-3 py-1 text-[11px] font-medium text-sage sm:inline-flex" title="Saved automatically">
                <Check className="h-3 w-3" /> Saved
              </span>
            )}
            {brUser && (
              <NotificationBell table="homeowner_notifications" filter={{ column: "user_id", value: brUser.id }} />
            )}
            <button
              onClick={() => setEditOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground/80 transition-smooth hover:border-accent hover:text-foreground"
            >
              <Edit3 className="h-3.5 w-3.5" /> Edit brief
            </button>
            {brUser && (
              <DropdownMenu>
                <DropdownMenuTrigger className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium transition-smooth hover:bg-secondary">
                  <UserRound className="h-3.5 w-3.5" />
                  <span className="hidden max-w-[120px] truncate sm:inline">
                    {brUser.user_metadata?.full_name?.split(" ")[0] ?? "Account"}
                  </span>
                  <ChevronDown className="h-3 w-3 opacity-60" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="truncate text-xs font-normal text-muted-foreground">
                    {brUser.email}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate("/account")}>
                    <UserRound className="h-4 w-4" /> My projects
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleSignOut} className="text-destructive focus:text-destructive">
                    <LogOut className="h-4 w-4" /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </header>

      <main className="container max-w-2xl pb-44 pt-6 md:pb-40 md:pt-12">
        {/* ────────── The answer ────────── */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
            {contractorName ? `Your brief for ${contractorName}` : hasAddress ? `Your brief · ${data.address!.city}` : "Your brief"}
          </p>
          <h1 className="mt-3 font-display text-[1.75rem] font-light leading-[1.1] sm:text-[2rem] tracking-tight text-balance md:text-[2.6rem]">
            {headline.lead} <span className="italic">{headline.turn}</span>
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
            {briefIntro(contractorName)}
          </p>
        </motion.div>

        {/* ────────── What they'll see, at a glance ────────── */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="mt-6 overflow-hidden rounded-3xl border border-border bg-card shadow-soft"
          aria-label={`What ${contractorName ?? "your contractor"} gets`}
        >
          <div className="px-5 pb-4 pt-5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              What {contractorName ?? "they"} get{contractorName ? "s" : ""}
            </p>
            <h2 className="mt-1 font-display text-[22px] font-light leading-tight">
              {summary.title}
              {summary.where && !hasAddress && <span className="text-muted-foreground"> · {summary.where}</span>}
            </h2>
            {summary.goal && (
              <p className="mt-2 text-[15px] leading-snug text-foreground/85">
                {summary.goalIsTheirs ? `“${summary.goal}”` : summary.goal}
                {summary.goalIsTheirs && <SourceBadge source="words" className="ml-2" />}
              </p>
            )}
          </div>

          <dl className="grid grid-cols-2 gap-px border-t border-border bg-border">
            {facts.map((f, i) => (
              <div key={f.label} className={`bg-card px-5 py-3 ${facts.length % 2 === 1 && i === facts.length - 1 ? "col-span-2" : ""}`}>
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{f.label}</dt>
                <dd className={`mt-0.5 text-sm leading-snug ${f.open ? "italic text-muted-foreground" : "font-medium text-foreground"}`}>{f.value}</dd>
              </div>
            ))}
          </dl>

          {thumbs.length > 0 && (
            <div className="flex items-center gap-2 border-t border-border px-5 py-3">
              {thumbs.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setOpen(m)}
                  className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-border bg-secondary"
                  aria-label={`Open ${m.name}`}
                >
                  <img src={m.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
              {data.media.length > thumbs.length && (
                <span className="text-xs text-muted-foreground">+{data.media.length - thumbs.length}</span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => openSheet("preview")}
            className="group flex w-full items-center justify-between gap-3 border-t border-border px-5 py-3.5 text-left text-sm font-medium text-foreground transition-smooth hover:bg-secondary/40"
          >
            See the whole page {contractorName ?? "they"} open{contractorName ? "s" : ""}
            <ChevronRight className="h-4 w-4 shrink-0 text-accent transition-smooth group-hover:translate-x-0.5" />
          </button>
        </motion.section>

        {/* One optional add, only when something meaningful is missing */}
        <ReadinessNudge readiness={readiness} onAdd={() => setEditOpen(true)} />

        {/* ────────── The detail, one tap each ────────── */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="mt-8"
          aria-label="The detail"
        >
          <p className="px-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            The detail, if you want it
          </p>
          <ul className="mt-3 divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
            {street && (
              <DetailRow
                icon={HomeIcon}
                title="Your home's record"
                sub={`Permits and hazard maps for ${street}`}
                source="record"
                onOpen={() => openSheet("record")}
              />
            )}
            {data.media.length > 0 && (
              <DetailRow
                icon={Camera}
                title={isAddition ? "Your plans, and our read" : "Your photos, and our read"}
                sub={analysisStatus === "ready" && analysis?.summary ? analysis.summary : mediaLine(data.media)}
                source="read"
                onOpen={() => openSheet("photos")}
              />
            )}
            <DetailRow
              icon={Hammer}
              title="The work, by trade"
              sub={[work, permitLine(permit)].filter(Boolean).join(" · ")}
              source="read"
              onOpen={() => openSheet("work")}
            />
            <DetailRow
              icon={Quote}
              title="In your words"
              sub={data.painPoints.length ? data.painPoints.slice(0, 3).join(", ") : "What you told us, budget and timing"}
              source="words"
              onOpen={() => openSheet("words")}
            />
          </ul>

          <p className="mt-5 text-center text-[13px] text-muted-foreground">
            Something not right?{" "}
            <button type="button" onClick={() => setEditOpen(true)} className="font-medium text-foreground underline underline-offset-4 hover:text-accent">
              Edit brief
            </button>
          </p>

          {!brUser && !invite?.demo && (
            <p className="mt-4 text-center text-xs leading-relaxed text-muted-foreground">
              {invite
                ? `Your brief is saved on this device. Sending needs an account so we can keep it and let ${invite.contractorName} reply to you. It takes about 20 seconds.`
                : "Your brief is saved on this device. Matching needs an account so we can keep it and tell you when contractors reply — takes about 20 seconds."}
            </p>
          )}
        </motion.section>
      </main>

      {/* ────────── The one next step, always in reach ────────── */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="container max-w-2xl py-3">
          <Button
            size="lg"
            className="w-full rounded-full"
            onClick={handleApproveAndSend}
          >
            {approved ? <ShieldCheck className="h-4 w-4" /> : <Send className="h-4 w-4" />}
            {invite
              ? `Send to ${invite.contractorName}`
              : shortlist
                ? (shortlist.selected?.length ?? 0) > 1
                  ? `Send to ${shortlist.selected.length} contractors`
                  : (shortlist.selected?.length ?? 0) === 1
                    ? "Send to your contractor"
                    : "Send to contractors"
                : brUser
                ? "Approve and send to contractors"
                : "See my top 3 matches"}
          </Button>
          {invite && (
            <p className="mt-2 text-center text-xs text-muted-foreground">
              It goes to {invite.contractorName} and no one else.
            </p>
          )}
        </div>
      </div>

      {/* ────────── The sheets ────────── */}
      <DetailSheet
        open={sheet === "preview"}
        onOpenChange={(o) => !o && setSheet(null)}
        title={<>What {contractorName ?? "they"} <span className="italic">get{contractorName ? "s" : ""}</span></>}
        sub="The same page they open, word for word."
      >
        <ProjectSummaryCard snapshot={summarySnapshot} audience="homeowner" contractorName={contractorName} compact className="shadow-none" />
      </DetailSheet>

      <DetailSheet
        open={sheet === "record"}
        onOpenChange={(o) => !o && setSheet(null)}
        title={<>Your home's <span className="italic">record</span></>}
        sub={street ? `What the public record says about ${street}: the city's permits and the fire, flood and earthquake maps.` : undefined}
      >
        <AddressIntelligenceCard
          address={data.address}
          bare
          loadingFallback={
            <div className="space-y-2 py-2" aria-label="Looking up the public record">
              <div className="h-3 w-3/4 animate-pulse rounded-full bg-secondary" />
              <div className="h-3 w-1/2 animate-pulse rounded-full bg-secondary" />
              <p className="pt-2 text-xs text-muted-foreground">Checking the city's permits and the hazard maps…</p>
            </div>
          }
          emptyFallback={
            <p className="text-sm leading-relaxed text-muted-foreground">
              The public record didn't answer for this address just now. That's not a clean result, just no result. Try again in a minute.
            </p>
          }
        />
      </DetailSheet>

      <DetailSheet
        open={sheet === "photos"}
        onOpenChange={(o) => !o && setSheet(null)}
        title={<>{isAddition ? "Your plans," : "Your photos,"} <span className="italic">and our read</span></>}
        sub={mediaLine(data.media)}
      >
        <div className="space-y-5">
          {spaceMedia.length > 0 && (
            <div>
              {(analysisStatus === "uploading" || analysisStatus === "analyzing" || analysisStatus === "idle") && (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">Reading your photos and plans…</p>
                  <div className="h-3 w-3/4 animate-pulse rounded-full bg-secondary" />
                  <div className="h-3 w-1/2 animate-pulse rounded-full bg-secondary" />
                </div>
              )}
              {analysisStatus === "ready" && analysis?.summary && (
                <div className="rounded-2xl border-l-2 border-accent bg-accent-soft/30 px-4 py-3">
                  <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-accent">
                    <Eye className="h-3 w-3" /> What we see in your {isAddition ? "plans" : "photos"}
                    <SourceBadge source="read" />
                  </p>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-foreground/90">{analysis.summary}</p>
                </div>
              )}
              {analysisStatus === "ready" && sections.length > 0 && (
                <div className="mt-4">
                  <DetailedSpaceAnalysis sections={sections} />
                </div>
              )}
              {analysisStatus === "error" && (
                <p className="text-xs text-muted-foreground">
                  {analysisError ?? "Haleo couldn't read your photos this time."}
                </p>
              )}
            </div>
          )}

          {spaceMedia.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{isAddition ? "Plans and photos" : "The space today"}</p>
              <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {spaceMedia.map((m) => (
                  <MediaTile key={m.id} m={m} onOpen={openMedia} />
                ))}
              </div>
              {(data.measurements || data.dimensions) && (
                <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1.5 text-xs text-foreground/75">
                  <Ruler className="h-3.5 w-3.5 text-accent" />
                  {data.dimensions
                    ? `${data.dimensions.length ?? "?"} × ${data.dimensions.width ?? "?"} ${data.dimensions.unit}${data.dimensions.height ? ` · ${data.dimensions.height} ${data.dimensions.unit} ceiling` : ""}`
                    : data.measurements}
                </div>
              )}
            </div>
          )}

          {inspirationMedia.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">The look you're after</p>
              <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
                {inspirationMedia.map((m) => (
                  <MediaTile key={m.id} m={m} onOpen={openMedia} />
                ))}
              </div>
            </div>
          )}

          {spaceMedia.length > 0 && (
            <AnnotationBlock
              sectionId="haleo-read"
              value={annotations["haleo-read"]}
              onSave={saveAnnotation}
              locked={approved}
            />
          )}
        </div>
      </DetailSheet>

      <DetailSheet
        open={sheet === "work"}
        onOpenChange={(o) => !o && setSheet(null)}
        title={<>The work, <span className="italic">by trade</span></>}
        sub="Our read of what the job involves, from what you told us. Your contractor confirms it on site."
      >
        <div className="flex items-start gap-3 rounded-2xl border border-border bg-secondary/30 p-4">
          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${permit.likely ? "bg-accent-soft text-accent" : "bg-sage-soft text-sage"}`}>
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground">
              {permitLine(permit)} <SourceBadge source="read" className="ml-1" />
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{permit.reason}</p>
          </div>
        </div>
        <AnnotationBlock sectionId="permit" value={annotations.permit} onSave={saveAnnotation} locked={approved} />

        <div className="mb-3 mt-6 flex flex-wrap items-center gap-3 text-[11px] text-foreground/60">
          <span className="inline-flex items-center gap-1"><Check className="h-3 w-3 text-sage" /> From you</span>
          <span className="inline-flex items-center gap-1"><AlertCircle className="h-3 w-3 text-accent" /> Inferred, verify on site</span>
          <span className="inline-flex items-center gap-1"><HelpCircle className="h-3 w-3 text-foreground/50" /> Open question</span>
        </div>
        <div className="space-y-3">
          {tradeGroups.map((group) => (
            <TradeGroupCard
              key={group.trade}
              group={group}
              contractorLines={contractorLines}
              approved={approved}
              editingIdx={editingIdx}
              setEditingIdx={setEditingIdx}
              lineEdits={lineEdits}
              setLineEdits={setLineEdits}
            />
          ))}
        </div>
        <AnnotationBlock sectionId="scope" value={annotations.scope} onSave={saveAnnotation} locked={approved} />
      </DetailSheet>

      <DetailSheet
        open={sheet === "words"}
        onOpenChange={(o) => !o && setSheet(null)}
        title={<>In your <span className="italic">words</span></>}
        sub="What you told us, as you told it."
      >
        <div className="rounded-2xl border-l-2 border-accent bg-accent-soft/30 px-4 py-3">
          <p className="font-display text-base leading-relaxed text-foreground/90">"{vision}"</p>
        </div>
        {data.notes && (
          <div className="mt-3 flex items-start gap-3 rounded-xl bg-secondary/50 p-3">
            <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <p className="text-sm leading-relaxed text-foreground/80">{data.notes}</p>
          </div>
        )}
        {data.painPoints.length > 0 && (
          <div className="mt-5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">What's bugging you</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {data.painPoints.map((p) => (
                <span key={p} className="rounded-full bg-secondary px-2.5 py-1 text-[13px]">{p}</span>
              ))}
            </div>
          </div>
        )}
        <dl className="mt-5 grid grid-cols-2 gap-x-5 gap-y-3">
          {details.map((d) => (
            <div key={d.label} className="min-w-0">
              <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{d.label}</dt>
              <dd className={`mt-0.5 text-sm leading-snug ${d.open ? "italic text-muted-foreground" : "text-foreground"}`}>{d.value}</dd>
            </div>
          ))}
        </dl>
        <AnnotationBlock sectionId={wordsNoteId} value={annotations[wordsNoteId]} onSave={saveAnnotation} locked={approved} />
      </DetailSheet>

      <MediaLightbox asset={open} onClose={() => setOpen(null)} />
      <EditBriefDrawer
        open={editOpen}
        data={data}
        onClose={() => setEditOpen(false)}
        onPatch={update}
        onAddMedia={addMedia}
        onRemoveMedia={removeMedia}
        onTogglePill={togglePill}
      />
      <AddressPromptDialog
        open={addressPromptOpen}
        initial={data.address}
        onClose={() => setAddressPromptOpen(false)}
        onSave={(addr) => {
          update({ address: { ...addr, skipped: false } });
          setAddressPromptOpen(false);
          setApproved(true);
          navigate(matchDestination);
        }}
        onSkip={() => {
          setAddressPromptOpen(false);
        }}
      />
    </div>
  );
};

// ───── Address prompt — gates "send to contractors" so we can pull real city data ─────
// Triggered when the homeowner skipped or never entered their address. Frames the
// ask around what they get back (real permit pulls, neighborhood comps), and still
// lets them send without sharing if they really want to.
const AddressPromptDialog = ({
  open,
  initial,
  onClose,
  onSave,
  onSkip,
}: {
  open: boolean;
  initial?: { street?: string; city?: string; state?: string; zip?: string };
  onClose: () => void;
  onSave: (a: { street: string; city: string; state: string; zip: string }) => void;
  onSkip: () => void;
}) => {
  const [street, setStreet] = useState(initial?.street ?? "");
  const [city, setCity] = useState(initial?.city ?? "");
  const [state, setState] = useState(initial?.state ?? "");
  const [zip, setZip] = useState(initial?.zip ?? "");

  // Reset whenever the dialog opens, so it reflects the latest stored value.
  useEffect(() => {
    if (open) {
      setStreet(initial?.street ?? "");
      setCity(initial?.city ?? "");
      setState(initial?.state ?? "");
      setZip(initial?.zip ?? "");
    }
  }, [open, initial?.street, initial?.city, initial?.state, initial?.zip]);

  const canSave = street.trim() && city.trim() && state.trim() && zip.trim();

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md rounded-3xl">
        <DialogHeader>
          <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-sage-soft text-sage">
            <Lock className="h-5 w-5" />
          </div>
          <DialogTitle className="font-display text-xl font-medium leading-tight">
            One last thing — your address
          </DialogTitle>
          <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">Your address is never shared with contractors.</span>{" "}
            We only use it to pull verified permit history and real project costs
            from your neighborhood — so we can match you with contractors who have
            actually worked nearby.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2 space-y-3">
          <div>
            <Label htmlFor="prompt-street" className="text-xs text-muted-foreground">Street</Label>
            <Input
              id="prompt-street"
              value={street}
              onChange={(e) => setStreet(e.target.value.slice(0, 120))}
              placeholder="123 Main St"
              autoFocus
              className="mt-1"
            />
          </div>
          <div className="grid grid-cols-[1fr_80px_120px] gap-2">
            <div>
              <Label htmlFor="prompt-city" className="text-xs text-muted-foreground">City</Label>
              <Input
                id="prompt-city"
                value={city}
                onChange={(e) => setCity(e.target.value.slice(0, 60))}
                placeholder="San Jose"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="prompt-state" className="text-xs text-muted-foreground">State</Label>
              <Input
                id="prompt-state"
                value={state}
                onChange={(e) => setState(e.target.value.slice(0, 4).toUpperCase())}
                placeholder="CA"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="prompt-zip" className="text-xs text-muted-foreground">ZIP</Label>
              <Input
                id="prompt-zip"
                value={zip}
                onChange={(e) => setZip(e.target.value.replace(/[^\d-]/g, "").slice(0, 10))}
                placeholder="95110"
                inputMode="numeric"
                className="mt-1"
              />
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2">
          <Button
            className="w-full rounded-full"
            disabled={!canSave}
            onClick={() => onSave({ street: street.trim(), city: city.trim(), state: state.trim(), zip: zip.trim() })}
          >
            <Send className="h-4 w-4" />
            Show me contractors who have worked in my area
          </Button>
          <button
            type="button"
            onClick={onSkip}
            className="text-xs text-muted-foreground underline-offset-4 transition-smooth hover:text-foreground hover:underline"
          >
            I&apos;m not looking for contractors right now
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

// ───── Trade group — collapsible scope-of-work block, like a real GC bid sheet ─────
const TradeGroupCard = ({
  group,
  contractorLines,
  approved,
  editingIdx,
  setEditingIdx,
  lineEdits,
  setLineEdits,
}: {
  group: TradeGroup;
  contractorLines: ContractorLine[];
  approved: boolean;
  editingIdx: number | null;
  setEditingIdx: (n: number | null) => void;
  lineEdits: Record<number, string>;
  setLineEdits: React.Dispatch<React.SetStateAction<Record<number, string>>>;
}) => {
  // Default open for trades that carry real scope; collapsed for "context".
  const [open, setOpen] = useState(group.trade !== "context");
  const count = group.lines.length;
  const grounded = group.lines.filter((l) => l.basis === "grounded").length;
  const inferred = group.lines.filter((l) => l.basis === "inferred").length;
  const questions = group.lines.filter((l) => l.basis === "question").length;

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-smooth hover:bg-secondary/40"
        aria-expanded={open}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent-soft text-[11px] font-semibold tabular-nums text-accent">
            {count}
          </span>
          <div className="min-w-0">
            <p className="font-display text-sm font-semibold leading-tight text-foreground">
              {group.meta.label}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">{group.meta.blurb}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden items-center gap-1.5 text-[10px] uppercase tracking-wider text-foreground/55 sm:inline-flex">
            {grounded > 0 && <span className="inline-flex items-center gap-0.5"><Check className="h-3 w-3 text-sage" />{grounded}</span>}
            {inferred > 0 && <span className="inline-flex items-center gap-0.5"><AlertCircle className="h-3 w-3 text-accent" />{inferred}</span>}
            {questions > 0 && <span className="inline-flex items-center gap-0.5"><HelpCircle className="h-3 w-3 text-foreground/50" />{questions}</span>}
          </span>
          <ChevronDown className={`h-4 w-4 text-foreground/50 transition-transform ${open ? "rotate-180" : ""}`} />
        </div>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ul
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-border"
          >
            {group.lines.map((line) => {
              const i = contractorLines.indexOf(line);
              const text = lineEdits[i] ?? line.text;
              return (
                <li key={i} className="group border-b border-border/60 px-4 py-3 last:border-b-0">
                  <div className="flex items-start justify-between gap-2">
                    <BasisChip basis={line.basis} />
                    {!approved && (
                      <button
                        onClick={() => setEditingIdx(editingIdx === i ? null : i)}
                        className="opacity-60 transition-smooth hover:text-accent md:opacity-0 md:group-hover:opacity-100"
                        aria-label="Edit line"
                      >
                        <Pencil className="h-3.5 w-3.5 text-foreground/50" />
                      </button>
                    )}
                  </div>
                  {editingIdx === i ? (
                    <Textarea
                      autoFocus
                      value={text}
                      onChange={(e) => setLineEdits((s) => ({ ...s, [i]: e.target.value }))}
                      onBlur={() => setEditingIdx(null)}
                      rows={2}
                      className="mt-2 rounded-lg bg-background font-mono text-[13px]"
                    />
                  ) : (
                    <p className="mt-1.5 text-sm leading-relaxed text-foreground/90">{text}</p>
                  )}
                  {line.source && (
                    <p className="mt-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                      Source: {line.source}
                    </p>
                  )}
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
};

// ───── Slim, elegant readiness nudge ─────
// Shows only when the brief is incomplete. One line, one suggestion, one CTA.
// When the brief is biddable, we render nothing — get out of the way.
const ReadinessNudge = ({
  readiness,
  onAdd,
}: {
  readiness: BriefReadiness;
  onAdd: () => void;
}) => {
  if (readiness.level === "biddable" || readiness.missing.length === 0) return null;

  const topMissing = [...readiness.missing].sort((a, b) => b.weight - a.weight)[0];
  if (!topMissing) return null;

  const isDraft = readiness.level === "draft";

  return (
    <motion.button
      type="button"
      onClick={onAdd}
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
      className="group mt-6 flex w-full items-center gap-3 rounded-full border border-border/70 bg-card/70 px-4 py-2.5 text-left text-sm shadow-soft transition-smooth hover:border-accent/50 hover:bg-card"
      aria-label={`Add ${topMissing.label.toLowerCase()} to your brief`}
    >
      <span
        className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${isDraft ? "bg-accent" : "bg-accent/60"}`}
        aria-hidden
      />
      <span className="min-w-0 flex-1 truncate text-foreground/85">
        <span className="text-muted-foreground">One quick add — </span>
        <span className="font-medium text-foreground">{topMissing.label.toLowerCase()}</span>
        <span className="hidden text-muted-foreground sm:inline"> · {topMissing.nudge}</span>
      </span>
      <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-accent transition-smooth group-hover:gap-1.5">
        Add <ArrowRight className="h-3.5 w-3.5" />
      </span>
    </motion.button>
  );
};

export default BriefResult;
