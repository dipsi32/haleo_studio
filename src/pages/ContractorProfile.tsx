// A contractor's record, read the way a homeowner weighs a contractor:
//   1. The answer: who they are and what the city's records say, in one line.
//   2. Can I trust them?   license (state board), sign-offs, how recent.
//   3. Near me?            each home they worked on, its whole address (public permit record), your street and ZIP first.
//   4. My kind of job?     what they do, by kind.
//   5. Lately?             their latest permits.
//   6. Before you call:    questions already written, from what we found.
// Haleo doesn't vet or rate anyone: every line says where it came from.
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Copy, ExternalLink, Loader2, MapPin } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/analytics";
import { cslbDeepLink, type Contractor, type LicenseStatus, type Permit } from "@/lib/contractors";
import { contractorSummary } from "@/lib/contractorSummary";
import { FRESH_DAYS, contractorRecord } from "@/lib/contractorRecord";
import CityRecord from "@/components/contractors/CityRecord";
import { readLicense } from "@/lib/jobFit";
import { isRealLicense } from "@/lib/shortlist";
import { tidyName } from "@/lib/houseReport";
import { copyText } from "@/lib/copyText";
import { toLicenseStatus } from "@/lib/useContractors";
import { useStateLicense } from "@/lib/useStateLicense";
import LicenseChecks from "@/components/contractor/LicenseChecks";
import { asLicenseStatus, classWords, licenseLine } from "@/lib/stateLicense";
import type { HouseJob } from "@/components/house/ContractorJump";

type FromHouse = { from?: string; zip?: string; street?: string | null; name?: string; job?: HouseJob } | null;
type PublicProfile = { tagline: string | null; bio: string | null; years_in_business: number | null; service_areas: string | null };

const CSLB_NAME_SEARCH = "https://www.cslb.ca.gov/OnlineServices/CheckLicenseII/CheckLicense.aspx";
const monthYear = (d: string | null) => (d ? new Date(d).toLocaleDateString("en-US", { month: "short", year: "numeric" }) : "—");
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const listOf = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

const Badge = ({ children, tone = "record" }: { children: string; tone?: "record" | "theirs" | "read" }) => (
  <span
    className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[12px] font-semibold uppercase tracking-wide ${
      tone === "record" ? "border-sage/30 bg-sage/10 text-sage" : tone === "theirs" ? "border-border bg-secondary text-muted-foreground" : "border-amber-400/40 bg-amber-50 text-amber-700"
    }`}
  >
    {children}
  </span>
);

const seenLately = (seen: string | null) => !!seen && Date.now() - new Date(seen).getTime() <= FRESH_DAYS * 864e5;

const DOT = { finaled: "bg-sage", expired: "bg-destructive", open: "bg-amber-500", unknown: "bg-foreground/25" } as const;
const STATE_WORD = { finaled: "Signed off", expired: "Expired, no sign-off", open: "Open with the city", unknown: "On file" } as const;
/** A sign-off date is permanent; any other status only counts if we saw it in the city's feeds lately. */
const shownState = (r: { state: "finaled" | "expired" | "open"; seen: string | null }) => (r.state === "finaled" || seenLately(r.seen) ? r.state : "unknown");

const LICENSE_READ = {
  active: { word: "Active", tone: "text-sage", line: "In good standing with the state board." },
  expiring: { word: "Active", tone: "text-amber-700", line: "Active, but it expires within 90 days." },
  inactive: { word: "Not active", tone: "text-destructive", line: "The state board doesn't list it as active. Don't hire until that's fixed." },
  discipline: { word: "On record", tone: "text-destructive", line: "The state board lists disciplinary action. Read it before you hire." },
  not_checked: { word: "Not checked", tone: "text-muted-foreground", line: "We don't have their license number yet." },
} as const;

const ContractorProfile = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const ctx = (useLocation().state ?? null) as FromHouse;
  const [contractor, setContractor] = useState<Contractor | null>(null);
  const [permits, setPermits] = useState<Permit[]>([]);
  const [license, setLicense] = useState<LicenseStatus | null>(null);
  const [licenseLoading, setLicenseLoading] = useState(false);
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);
  const [copied, setCopied] = useState<number | null>(null);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    (async () => {
      const { data: c } = await supabase.from("contractors").select("*").eq("id", id).maybeSingle();
      if (!alive) return;
      if (!c) {
        setLoading(false);
        return;
      }
      setContractor(c as Contractor);
      track("contractor_profile_viewed", { contractor_id: id, from_house: !!ctx?.from });
      const [{ data: p }, { data: pp }] = await Promise.all([
        supabase.from("contractor_permits").select("*").eq("contractor_id", id).order("issued_date", { ascending: false }).limit(500),
        supabase.from("contractor_profiles_public" as never).select("tagline, bio, years_in_business, service_areas").eq("contractor_id", id).maybeSingle(),
      ]);
      if (!alive) return;
      setPermits((p ?? []) as Permit[]);
      if (pp) setProfile(pp as unknown as PublicProfile);
      setLoading(false);
      if (new URLSearchParams(window.location.search).get("ref") === "record") track("contractor_record_opened", { contractor_id: id });

      // Statuses go stale (a signed-off permit just leaves the city's feeds): read them fresh
      // when none were seen lately, so "under inspection now" and "expired" are true today.
      const rows = (p ?? []) as Permit[];
      const fresh = rows.some((x) => x.seen_at && Date.now() - new Date(x.seen_at).getTime() <= FRESH_DAYS * 864e5);
      const who = (c.company ?? c.name ?? "").trim();
      if (rows.length && !fresh && who) {
        try {
          await supabase.functions.invoke("fetch-sj-permits", { body: { contractor: who, limit: 200 } });
          const { data: again } = await supabase.from("contractor_permits").select("*").eq("contractor_id", id).order("issued_date", { ascending: false }).limit(500);
          if (alive && again?.length) setPermits(again as Permit[]);
        } catch {
          // Keeps what we had; stale statuses stay unsaid.
        }
      }

      // The license, from the state board, only when we hold a real number.
      if (!isRealLicense(c.license_number)) return;
      setLicenseLoading(true);
      const { data: cached } = await supabase.from("contractor_license_cache").select("*").eq("license_number", c.license_number).maybeSingle();
      if (cached && alive) setLicense({ ...(cached as unknown as LicenseStatus), deep_link: cslbDeepLink(c.license_number) });
      if (!cached) {
        try {
          const { data: v } = await supabase.functions.invoke("verify-cslb-license", { body: { license: c.license_number } });
          if (alive && v?.ok) setLicense(toLicenseStatus({ ...v, license_number: v.license_number ?? c.license_number }));
        } catch {
          // Stays "not checked", and says so.
        }
      }
      if (alive) setLicenseLoading(false);
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const s = useMemo(() => contractorSummary(permits, { zip: ctx?.zip, street: ctx?.street, recent: 40 }), [permits, ctx?.zip, ctx?.street]);
  const name = contractor ? tidyName(contractor.company || contractor.name) : tidyName(ctx?.name ?? "");
  const realLicense = !!contractor && isRealLicense(contractor.license_number);
  // No number of their own: the one license on the state's list that carries their business name, if any.
  // Read for every contractor: their own number first, else the one license carrying their business name.
  const stateLic = useStateLicense(id, !!contractor);
  const named = !realLicense && stateLic ? stateLic : null;
  const lic = readLicense(license ?? (named ? asLicenseStatus(named, cslbDeepLink(named.number)) : null));
  const looking = licenseLoading || (!!contractor && !realLicense && stateLic === undefined);
  const licNumber = realLicense ? contractor!.license_number : named?.number ?? null;
  const yourStreet = s.streets.find((x) => x.yours);
  // The city publishes no finished permits, so no "signed off X of Y" here (docs/contractor-city-record.md).
  const rec = useMemo(() => contractorRecord(permits), [permits]);

  // The answer, in one line, before any detail.
  const answer = (() => {
    if (!s.total) return `We don't hold any San José permits for ${name} yet.`;
    // "Mostly" only when it's true: the kind is a real share of their permits.
    const kinds = s.kinds.filter((k) => k.count >= 2 && k.count / s.total >= 0.3).slice(0, 2).map((k) => k.kind.toLowerCase());
    // The job on their house can predate the feeds we hold: say "other", not a smaller history.
    const older = !!ctx?.job?.year && !!s.since && ctx.job.year < s.since;
    const parts = [`${plural(s.total, older ? "other permit" : "permit")} in San José since ${s.since}`];
    if (kinds.length) parts.push(`mostly ${listOf(kinds)}`);
    let line = parts.join(", ") + ".";
    if (yourStreet) line += ` ${plural(yourStreet.count, "job")} on your street.`;
    else if (ctx?.zip && s.inZip) line += ` ${plural(s.inZip, "job")} in ${ctx.zip}.`;
    return line;
  })();

  // Questions worth asking, written from what the records show.
  const questions = [
    named ? `Is your CSLB license #${named.number}? I found it by your business name.` : !realLicense || lic === "not_checked" ? "What's your CSLB license number? I'd like to check it with the state board." : null,
    lic === "inactive" ? "The state board doesn't show your license as active. Can you explain?" : null,
    rec.expired.length > 0 ? `I saw ${rec.expired.length === 1 ? "one of your permits" : `${rec.expired.length} of your permits`} expired before the city signed off. What happened there?` : null,
    s.kinds[0] ? `How many ${s.kinds[0].kind.toLowerCase()} jobs like mine have you finished in the last two years? Can I see one?` : null,
    "Who pulls the permit and books the final inspection, you or me?",
  ].filter((q): q is string => !!q).slice(0, 3);

  const recent = s.recent.slice(0, showAll ? 40 : 5);
  const [allPlaces, setAllPlaces] = useState(false);
  const checkHref = `/shortlist?${new URLSearchParams({ go: "1", name, zip: ctx?.zip ?? "" }).toString()}`;

  return (
    <main className="min-h-screen bg-background">
      <SiteHeader />
      <div className="container mx-auto max-w-3xl px-4 pb-32 pt-24 sm:px-6 md:pt-28">
        <button
          type="button"
          onClick={() => (ctx?.from ? navigate(ctx.from) : navigate(-1))}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-[14px] text-foreground/70 hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {ctx?.from ? "Back to your house" : "Back"}
        </button>

        {loading && (
          <div className="mt-10 flex items-center gap-3 text-[15px] text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-accent" /> Pulling everything on {name || "them"}…
          </div>
        )}

        {!loading && !contractor && (
          <div className="mt-8 rounded-3xl border border-border bg-card p-6 shadow-soft">
            <h1 className="font-display text-[26px] font-semibold">We couldn't find that record.</h1>
            <Link to="/shortlist" className="mt-4 inline-flex items-center gap-1.5 text-[15px] font-semibold text-accent">
              Check a contractor by name <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        {contractor && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            {/* 1. The answer */}
            <p className="mt-4 text-[12px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Their record</p>
            <h1 className="mt-2 font-display text-[26px] font-semibold leading-[1.15] md:text-[26px]">
              <span className="italic">{name}</span>
            </h1>
            <p className="mt-3 text-[16px] leading-relaxed text-foreground/80">{answer}</p>
            {ctx?.job && (
              <div className="mt-4 flex items-start gap-3 rounded-2xl border border-accent/30 bg-accent/5 p-4">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <p className="text-[14px] leading-relaxed">
                  <span className="font-semibold">On your house:</span> {ctx.job.what}
                  {ctx.job.year ? `, ${ctx.job.year}` : ""}. {ctx.job.state}.
                </p>
              </div>
            )}
            {profile?.tagline && <p className="mt-2 text-[14px] italic text-muted-foreground">"{profile.tagline}" <Badge tone="theirs">Their words</Badge></p>}

            {/* 2. At a glance */}
            <section className="mt-6 grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl border border-border bg-card p-3.5 shadow-soft">
                <p className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">License</p>
                <p className={`mt-1 font-display text-[22px] leading-tight ${LICENSE_READ[lic].tone}`}>
                  {looking ? <Loader2 className="mt-1 h-4 w-4 animate-spin text-accent" /> : LICENSE_READ[lic].word}
                </p>
                <p className="mt-1 text-[12px] text-muted-foreground">State board</p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-3.5 shadow-soft">
                <p className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">Underway</p>
                <p className="mt-1 font-display text-[22px] leading-tight">{rec.current ? rec.underway : "—"}</p>
                <p className="mt-1 text-[12px] text-muted-foreground">{rec.current ? "under city inspection now" : "status not read yet"}</p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-3.5 shadow-soft">
                <p className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">Latest</p>
                <p className="mt-1 font-display text-[22px] leading-tight">{monthYear(s.latest)}</p>
                <p className="mt-1 text-[12px] text-muted-foreground">{plural(s.lastYear, "permit")} this year</p>
              </div>
            </section>

            {/* License, bond and workers' comp, from the state board's list. A number of their own
                that isn't on the lists we hold falls back to the board's live page (verify-cslb-license). */}
            {stateLic || !realLicense ? (
              <div className="mt-3">
                <LicenseChecks license={contractor ? stateLic : null} link={licNumber ? cslbDeepLink(licNumber) : CSLB_NAME_SEARCH} surface="profile" />
              </div>
            ) : (
            <section className="mt-3 rounded-2xl border border-border bg-card p-4 shadow-soft">
              <div className="flex items-start justify-between gap-3">
                <p className="text-[14px] leading-relaxed">
                  {looking ? (
                    "Checking their license with the state board…"
                  ) : named ? (
                    licenseLine(named).value
                  ) : (
                    <>
                      {LICENSE_READ[lic].line}
                      {lic !== "not_checked" && license?.classifications?.length && classWords(license.classifications) ? ` Licensed for ${classWords(license.classifications)}.` : ""}
                      {lic !== "not_checked" && license?.expiration_date ? ` Expires ${monthYear(license.expiration_date)}.` : ""}
                      {lic === "not_checked" && " No license on the state's list matches their business name. Ask them for their number, or look them up by name on the state board's site."}
                    </>
                  )}
                </p>
                <Badge>Public record</Badge>
              </div>
              <a
                href={licNumber ? cslbDeepLink(licNumber) : CSLB_NAME_SEARCH}
                target="_blank"
                rel="noreferrer"
                onClick={() => track("contractor_profile_cslb", { real: realLicense })}
                className="mt-2 inline-flex min-h-[40px] items-center gap-1 text-[14px] font-semibold text-accent"
              >
                {licNumber ? `License #${licNumber} on the state board` : "Look them up on the state board"} <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </section>
            )}

            {/* What the city's feeds say now, the question worth asking, and a way to share it. */}
            <div className="mt-3">
              <CityRecord name={name} permits={permits} contractorId={contractor?.id} surface="profile" />
            </div>

            {/* 3. Near you: each home, its whole address, from the public permit record. */}
            {s.places.length > 0 && (
              <section className="mt-8">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="font-display text-[22px] font-semibold">Where they've worked</h2>
                  <Badge>Public record</Badge>
                </div>
                <p className="mt-1 text-[14px] text-muted-foreground">
                  {ctx?.zip && s.inZip ? `${plural(s.inZip, "job")} in ${ctx.zip}, ` : ""}
                  {plural(s.places.length, "home")} in all. Close enough to drive past.
                </p>
                <ul className="mt-3 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
                  {s.places.slice(0, allPlaces ? 60 : 8).map((pl) => (
                    <li key={`${pl.address}|${pl.zip}`} className={`flex items-start justify-between gap-3 px-4 py-3 ${pl.yours ? "bg-accent/5" : ""}`}>
                      <span className="min-w-0">
                        <span className="flex items-center gap-1.5 text-[14px] font-semibold">
                          {pl.yours && <MapPin className="h-3.5 w-3.5 shrink-0 text-accent" />}
                          <span className="truncate">
                            {pl.address}
                            {pl.zip ? `, ${pl.zip}` : ""}
                          </span>
                        </span>
                        <span className="block text-[14px] text-muted-foreground">
                          {pl.kind}
                          {pl.year ? ` · ${pl.year}` : ""}
                          {pl.jobs > 1 ? ` · ${pl.jobs} permits` : ""}
                          {pl.yours ? " · your street" : ""}
                        </span>
                      </span>
                      {/* A sign-off date is permanent; any other status only counts if we saw it lately. */}
                      {(() => {
                        const state = shownState(pl);
                        return (
                          <span className={`shrink-0 text-[12px] font-semibold ${state === "finaled" ? "text-sage" : state === "expired" ? "text-destructive" : "text-muted-foreground"}`}>
                            {state === "finaled" ? "Signed off" : state === "expired" ? "Expired, no sign-off" : state === "open" ? "Open with the city" : "On file"}
                          </span>
                        );
                      })()}
                    </li>
                  ))}
                </ul>
                {s.places.length > 8 && (
                  <button type="button" onClick={() => setAllPlaces((x) => !x)} className="mt-2 min-h-[40px] text-[14px] font-semibold underline-offset-4 hover:underline">
                    {allPlaces ? "Show fewer" : `Show all ${s.places.length}`}
                  </button>
                )}
              </section>
            )}

            {/* 4. What they do */}
            {s.kinds.length > 0 && (
              <section className="mt-8">
                <h2 className="font-display text-[22px] font-semibold">What they do</h2>
                <div className="mt-3 space-y-2">
                  {s.kinds.slice(0, 5).map((k) => (
                    <div key={k.kind} className="flex items-center gap-3">
                      <span className="w-28 shrink-0 text-[14px]">{k.kind}</span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
                        <span className="block h-full rounded-full bg-accent/70" style={{ width: `${Math.max(6, (k.count / s.kinds[0].count) * 100)}%` }} />
                      </span>
                      <span className="w-8 text-right text-[14px] text-muted-foreground">{k.count}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* 5. Lately */}
            {s.recent.length > 0 && (
              <section className="mt-8">
                <h2 className="font-display text-[22px] font-semibold">Their latest permits</h2>
                <ol className="mt-3 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
                  {recent.map((r, i) => (
                    <li key={i} className="flex items-center gap-3 px-4 py-3">
                      <span className={`h-2 w-2 shrink-0 rounded-full ${DOT[shownState(r)]}`} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-semibold">{r.kind}</p>
                        <p className="truncate text-[12px] text-muted-foreground">
                          {[r.street, STATE_WORD[shownState(r)]].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                      <span className="shrink-0 text-[12px] text-muted-foreground">{monthYear(r.date)}</span>
                    </li>
                  ))}
                </ol>
                {!showAll && s.total > 5 && (
                  <button type="button" onClick={() => setShowAll(true)} className="mt-2 min-h-[40px] text-[14px] font-semibold text-accent">
                    {s.total > 40 ? `Show 40 of their ${s.total} permits` : `Show all ${s.total}`}
                  </button>
                )}
              </section>
            )}

            {/* In their words, when they've told us */}
            {(profile?.bio || profile?.years_in_business || profile?.service_areas) && (
              <section className="mt-8 rounded-2xl border border-border bg-card p-4 shadow-soft">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-[22px] font-semibold">In their words</h2>
                  <Badge tone="theirs">Their words</Badge>
                </div>
                {profile.bio && <p className="mt-2 whitespace-pre-wrap text-[14px] leading-relaxed text-foreground/85">{profile.bio}</p>}
                <p className="mt-2 text-[14px] text-muted-foreground">
                  {[profile.years_in_business != null ? `${profile.years_in_business} years in business` : null, profile.service_areas ? `Serves ${profile.service_areas}` : null]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </section>
            )}

            {/* 6. Before you call */}
            <section className="mt-8">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="font-display text-[22px] font-semibold">
                  Before you <span className="italic">call them</span>
                </h2>
                <Badge tone="read">Our read</Badge>
              </div>
              <p className="mt-1 text-[14px] text-muted-foreground">Questions worth asking, from what their record shows. Tap to copy.</p>
              <div className="mt-3 space-y-2">
                {questions.map((q, i) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => {
                      if (copyText(q)) {
                        setCopied(i);
                        setTimeout(() => setCopied(null), 1600);
                      }
                      track("contractor_profile_question_copied", { index: i });
                    }}
                    className="flex w-full items-start gap-3 rounded-2xl border border-border bg-card p-4 text-left text-[14px] leading-relaxed shadow-soft hover:border-accent/40"
                  >
                    <span className="min-w-0 flex-1">"{q}"</span>
                    {copied === i ? <Check className="mt-1 h-4 w-4 shrink-0 text-sage" /> : <Copy className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />}
                  </button>
                ))}
              </div>
            </section>

            <p className="mt-8 text-[12px] leading-relaxed text-muted-foreground">
              From City of San José permit records and the California State License Board. Haleo doesn't vet, endorse or rate contractors.
            </p>
          </motion.div>
        )}
      </div>

      {contractor && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-4 py-3 backdrop-blur">
          <div className="mx-auto flex max-w-3xl gap-2">
            <Link
              to={checkHref}
              onClick={() => track("contractor_profile_check", { from_house: !!ctx?.from })}
              className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-full bg-foreground px-5 text-[15px] font-semibold text-background"
            >
              Check them for my job <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}
    </main>
  );
};

export default ContractorProfile;
