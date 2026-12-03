import { useEffect, useMemo, useRef, useState } from "react";
import { NAV } from "@/lib/nav";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Building2, Loader2, FileText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import SiteHeader from "@/components/SiteHeader";
import AduDisclaimer from "@/components/adu/AduDisclaimer";
import DataConfidenceBadge from "@/components/adu/DataConfidenceBadge";
import AduContractorMatch from "@/components/adu/AduContractorMatch";
import AduPlanAnnotation, { type AnnotationOutput } from "@/components/adu/AduPlanAnnotation";
import AduBrief, { type AduBriefData } from "@/components/adu/AduBrief";
import AduDataGapForm, { type DataGapValues } from "@/components/adu/AduDataGapForm";
import { track } from "@/lib/analytics";
import type { Confidence } from "@/lib/aduRules";

type Step = "address" | "feasibility" | "annotation" | "brief" | "contractors";

interface ParcelData {
  apn: string | null;
  lot_size_sqft: number | null;
  zoning: string | null;
  primary_dwelling_sqft: number | null;
  existing_footprints_sqft: number | null;
  open_permits: Array<{ permit_number: string | null; type: string | null; status: string | null }>;
  violations: Array<{ type?: string | null; date?: string | null }>;
  fire_hazard_zone: boolean | null;
  zip: string | null;
  address: string | null;
}

interface FeasibilityResponse {
  result: {
    feasible: boolean;
    confidence: Confidence;
    data_gaps: string[];
    adu_types_allowed: Array<{ type: string; max_size_sqft: number | null; note: string }>;
    max_size_sqft: number | null;
    setbacks: { rear: number; sides: number; front: string };
    height_limit_ft: number;
    height_note: string;
    lot_coverage_status: "within_limit" | "approaching_limit" | "unknown";
    fire_hazard_zone: boolean | null;
    open_permits: ParcelData["open_permits"];
    violations: ParcelData["violations"];
    school_impact_fee_applies: boolean;
    cost_range: { min: number; max: number; source: "cost_guide" } | null;
    flags: string[];
  };
  explanation: string | null;
}

const SAN_JOSE_HINT = "Currently San Jose only.";

export default function ADU() {
  const [step, setStep] = useState<Step>("address");
  const [street, setStreet] = useState("");
  const [zip, setZip] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parcel, setParcel] = useState<ParcelData | null>(null);
  const [feasibility, setFeasibility] = useState<FeasibilityResponse | null>(null);
  const [annotation, setAnnotation] = useState<AnnotationOutput | null>(null);
  const [brief, setBrief] = useState<AduBriefData | null>(null);
  const [briefLoading, setBriefLoading] = useState(false);
  const [briefError, setBriefError] = useState<string | null>(null);
  const projectIdRef = useRef<string | null>(typeof window !== "undefined" ? sessionStorage.getItem("haleo:active_project_id") : null);

  useEffect(() => {
    track("adu_started");
  }, []);

  useEffect(() => {
    if (!parcel && !feasibility && !annotation && !brief) return;
    const t = setTimeout(() => {
      void (async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const payload = {
          user_id: user.id,
          title: parcel?.address ? `ADU · ${parcel.address}` : "ADU feasibility",
          room: "addition",
          intake: {
            room: "addition",
            additionKind: annotation?.intended_scope.adu_type === "jadu" ? "jadu" : "adu",
            additionSize: annotation?.intended_scope.size_sqft ?? null,
            visionNote: annotation?.intended_scope.location_description ?? null,
            address: {
              street: street.trim() || undefined,
              city: "San Jose",
              state: "CA",
              zip: (parcel?.zip ?? zip.trim()) || undefined,
            },
          },
          brief: JSON.parse(
            JSON.stringify({
              kind: "adu",
              parcel,
              feasibility,
              annotation,
              contractor_brief: brief,
            }),
          ) as Json,
          status: brief ? "brief_ready" : "draft",
        };

        const query = projectIdRef.current
          ? supabase.from("user_projects").update(payload).eq("id", projectIdRef.current).select("id").single()
          : supabase.from("user_projects").insert(payload).select("id").single();

        const { data, error } = await query;
        if (!error && data?.id) {
          projectIdRef.current = data.id;
          sessionStorage.setItem("haleo:active_project_id", data.id);
        }
      })().catch((err) => console.warn("ADU autosave skipped", err));
    }, 800);

    return () => clearTimeout(t);
  }, [annotation, brief, feasibility, parcel, street, zip]);

  async function handleAddressSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!street.trim()) {
      setError("Please enter a street address.");
      return;
    }
    setLoading(true);
    track("adu_address_submitted", { has_zip: !!zip });

    try {
      const address = { street: street.trim(), city: "San Jose", state: "CA", zip: zip.trim() || undefined };

      const [parcelRes, riskRes] = await Promise.all([
        supabase.functions.invoke("lookup-parcel-history", { body: { address } }),
        supabase.functions.invoke("lookup-address-risk", { body: { address } }),
      ]);

      const history = ((parcelRes.data as { history?: Record<string, unknown> } | null)?.history ?? {}) as Record<string, unknown>;
      const signals = ((riskRes.data as { signals?: Record<string, unknown> } | null)?.signals ?? {}) as Record<string, unknown>;

      const apn = (history.apn as string | null) ?? null;
      const geocoded = signals.lat != null && signals.lng != null;

      if (!apn && !geocoded) {
        track("adu_parcel_failed", { reason: "no_apn_no_geocode" });
        setError(
          "We couldn't find parcel data for this address. This may be outside our current coverage area (San Jose only today).",
        );
        setLoading(false);
        return;
      }

      const fhszClass = (signals.fire_hazard_class as string | null) ?? null;
      const fhszZone = (signals.fire_hazard_zone as string | null) ?? null;
      const fhsz: boolean | null =
        fhszClass || fhszZone ? /high|very high|moderate/i.test(`${fhszClass} ${fhszZone}`) : null;

      const permitsArr = Array.isArray(history.permits) ? (history.permits as Array<Record<string, unknown>>) : [];
      const openPermits = permitsArr
        .filter((p) => p.is_open === true || p.is_expired_without_final === true)
        .slice(0, 10)
        .map((p) => ({
          permit_number: (p.permit_number as string | null) ?? null,
          type: (p.type as string | null) ?? null,
          status: (p.status as string | null) ?? null,
        }));

      const violationsArr = Array.isArray(history.violations) ? (history.violations as Array<Record<string, unknown>>) : [];
      const violations = violationsArr.map((v) => ({
        type: Array.isArray(v.violation_types) ? (v.violation_types as string[]).join(", ") : null,
        date: (v.most_recent_open_date as string | null) ?? null,
      }));

      const parcelData: ParcelData = {
        apn,
        lot_size_sqft: null,
        zoning: null,
        primary_dwelling_sqft: null,
        existing_footprints_sqft: null,
        open_permits: openPermits,
        violations,
        fire_hazard_zone: fhsz,
        zip: zip.trim() || (history.zip as string | null) || null,
        address: `${street.trim()}, San Jose, CA${zip ? ` ${zip}` : ""}`,
      };

      // Layer 1: best-effort enrichment from public GIS sources.
      try {
        const { data: enrichData } = await supabase.functions.invoke("enrich-sj-parcel", {
          body: {
            address: { street: street.trim(), city: "San Jose", state: "CA", zip: zip.trim() || undefined },
            lat: signals.lat ?? undefined,
            lng: signals.lng ?? undefined,
          },
        });
        if (enrichData && typeof enrichData === "object") {
          const e = enrichData as Record<string, unknown>;
          if (!parcelData.apn && typeof e.apn === "string") parcelData.apn = e.apn;
          if (typeof e.lot_size_sqft === "number") parcelData.lot_size_sqft = e.lot_size_sqft;
          if (typeof e.zoning === "string") parcelData.zoning = e.zoning;
          if (typeof e.primary_dwelling_sqft === "number") parcelData.primary_dwelling_sqft = e.primary_dwelling_sqft;
          if (typeof e.existing_footprints_sqft === "number") parcelData.existing_footprints_sqft = e.existing_footprints_sqft;
          if (parcelData.fire_hazard_zone == null && typeof e.fire_hazard_zone === "boolean") {
            parcelData.fire_hazard_zone = e.fire_hazard_zone;
          }
          track("adu_data_enriched", { sources: e.sources ?? null });
        }
      } catch (enrichErr) {
        console.warn("parcel enrichment failed", enrichErr);
      }

      setParcel(parcelData);
      track("adu_parcel_resolved", { apn: parcelData.apn });

      await runFeasibility(parcelData);
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function runFeasibility(p: ParcelData) {
    const { data: feas, error: feasErr } = await supabase.functions.invoke("check-adu-feasibility", {
      body: {
        apn: p.apn,
        lot_size_sqft: p.lot_size_sqft,
        zoning: p.zoning,
        primary_dwelling_sqft: p.primary_dwelling_sqft,
        existing_footprints_sqft: p.existing_footprints_sqft,
        open_permits: p.open_permits,
        violations: p.violations,
        fire_hazard_zone: p.fire_hazard_zone,
        zip: p.zip,
      },
    });
    if (feasErr) throw feasErr;
    setFeasibility(feas as FeasibilityResponse);
    track("adu_feasibility_completed", {
      confidence: (feas as FeasibilityResponse)?.result?.confidence ?? "unknown",
    });
    setStep("feasibility");
  }

  async function handleRecheckWithUserData(values: DataGapValues) {
    if (!parcel) return;
    setLoading(true);
    try {
      const merged: ParcelData = {
        ...parcel,
        lot_size_sqft: values.lot_size_sqft ?? parcel.lot_size_sqft,
        primary_dwelling_sqft: values.primary_dwelling_sqft ?? parcel.primary_dwelling_sqft,
        zoning: values.zoning ?? parcel.zoning,
        fire_hazard_zone: values.fire_hazard_zone ?? parcel.fire_hazard_zone,
      };
      setParcel(merged);
      track("adu_gaps_filled_manually", {
        provided: Object.entries(values).filter(([, v]) => v != null).map(([k]) => k),
      });
      await runFeasibility(merged);
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : "Recheck failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleAnnotationComplete(out: AnnotationOutput) {
    setAnnotation(out);
    setBriefLoading(true);
    setBriefError(null);
    setStep("brief");
    try {
      const { data, error: err } = await supabase.functions.invoke("generate-adu-brief", {
        body: {
          feasibility: feasibility?.result ?? {},
          base_plan_url: out.base_plan_url,
          annotation_image_url: out.annotation_image_url,
          intended_scope: out.intended_scope,
          property: {
            address: parcel?.address ?? null,
            apn: parcel?.apn ?? null,
            zip: parcel?.zip ?? null,
          },
        },
      });
      if (err) throw err;
      const b = (data as { brief?: AduBriefData })?.brief;
      if (!b) throw new Error("Brief generation returned no content.");
      setBrief(b);
      track("adu_brief_generated", { adu_type: out.intended_scope.adu_type, size_sqft: out.intended_scope.size_sqft });
    } catch (e) {
      console.error(e);
      setBriefError(e instanceof Error ? e.message : "Brief generation failed.");
    } finally {
      setBriefLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="container max-w-xl px-4 pb-24 pt-28">
        <header className="mb-6">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Building2 className="h-3.5 w-3.5" /> {NAV.adu.label}
          </p>
          <h1 className="mt-2 font-display text-3xl leading-tight tracking-tight">
            Can you build an ADU on your lot?
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            We check San Jose zoning, AB 2221 rules, your permit history, and fire-hazard zones —
            then help you turn your idea into a contractor-ready brief.
          </p>
          <StepIndicator step={step} />
        </header>

        <AnimatePresence mode="wait">
          {step === "address" && (
            <motion.section
              key="address"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.25 }}
              className="space-y-5"
            >
              <form onSubmit={handleAddressSubmit} className="space-y-4 rounded-2xl border border-border bg-card p-5">
                <div className="space-y-2">
                  <label htmlFor="adu-street" className="text-sm font-semibold">Property address</label>
                  <Input
                    id="adu-street"
                    placeholder="1234 Main St"
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    autoComplete="street-address"
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="adu-zip" className="text-sm font-semibold">
                    ZIP code <span className="text-muted-foreground">(optional)</span>
                  </label>
                  <Input
                    id="adu-zip"
                    placeholder="95110"
                    value={zip}
                    onChange={(e) => setZip(e.target.value.replace(/\D/g, "").slice(0, 5))}
                    inputMode="numeric"
                  />
                </div>
                {error ? (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-[14px] text-rose-900">
                    {error}{" "}
                    <Link to="/waitlist" className="underline" onClick={() => track("adu_waitlist_joined", { reason: "no_coverage" })}>
                      Join the waitlist
                    </Link>{" "}
                    and we'll notify you as coverage expands.
                  </div>
                ) : null}
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-foreground text-sm font-semibold text-background transition-smooth disabled:opacity-60"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                  {loading ? "Checking parcel records…" : "Check feasibility"}
                </button>
                <p className="text-[12px] text-muted-foreground">{SAN_JOSE_HINT}</p>
              </form>
              {loading ? <Skeleton className="h-32 w-full rounded-2xl" /> : null}
            </motion.section>
          )}

          {step === "feasibility" && feasibility && parcel ? (
            <FeasibilityView
              key="feas"
              feasibility={feasibility}
              parcel={parcel}
              onBack={() => setStep("address")}
              onNext={() => setStep("annotation")}
              onRecheck={handleRecheckWithUserData}
              recheckLoading={loading}
            />
          ) : null}

          {step === "annotation" && feasibility ? (
            <motion.section
              key="annotation"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.25 }}
              className="space-y-5"
            >
              <div>
                <h2 className="font-display text-xl tracking-tight">Now show us where you want it</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Upload your existing plan, then mark or describe where the ADU goes.
                </p>
              </div>
              <AduPlanAnnotation
                maxAllowedSqft={feasibility.result.max_size_sqft}
                setbacks={feasibility.result.setbacks}
                onComplete={handleAnnotationComplete}
              />
              <NavRow onBack={() => setStep("feasibility")} />
            </motion.section>
          ) : null}

          {step === "brief" ? (
            <motion.section
              key="brief"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.25 }}
              className="space-y-5"
            >
              <div>
                <h2 className="font-display text-xl tracking-tight">Your contractor-ready ADU brief</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Editable — review every section before sending.
                </p>
              </div>
              {briefLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-32 w-full rounded-2xl" />
                  <Skeleton className="h-32 w-full rounded-2xl" />
                  <Skeleton className="h-24 w-full rounded-2xl" />
                </div>
              ) : briefError ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
                  {briefError}
                </div>
              ) : brief ? (
                <AduBrief
                  brief={brief}
                  annotation={annotation}
                  propertyAddress={parcel?.address ?? null}
                  onChange={setBrief}
                  onContinue={() => setStep("contractors")}
                />
              ) : null}
              <NavRow onBack={() => setStep("annotation")} />
            </motion.section>
          ) : null}

          {step === "contractors" && parcel ? (
            <motion.section
              key="contractors"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.25 }}
              className="space-y-4"
            >
              <h2 className="font-display text-xl tracking-tight">ADU contractors in your zip</h2>
              <p className="text-sm text-muted-foreground">
                These contractors have pulled ADU permits near you — verified from city records, not reviews.
              </p>
              {(annotation?.base_plan_url || annotation?.annotation_image_url || brief) ? (
                <div className="rounded-2xl border border-border bg-card p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Contractor-ready snapshot</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {annotation?.base_plan_url ? (
                      <figure className="overflow-hidden rounded-xl border border-border bg-background">
                        <img src={annotation.base_plan_url} alt="Existing plan thumbnail" className="aspect-[4/3] w-full object-cover" loading="lazy" />
                        <figcaption className="border-t border-border px-3 py-2 text-[12px] text-muted-foreground">Existing plan</figcaption>
                      </figure>
                    ) : null}
                    {annotation?.annotation_image_url ? (
                      <figure className="overflow-hidden rounded-xl border border-border bg-background">
                        <img src={annotation.annotation_image_url} alt="Annotated ADU thumbnail" className="aspect-[4/3] w-full object-cover" loading="lazy" />
                        <figcaption className="border-t border-border px-3 py-2 text-[12px] text-muted-foreground">Annotated ADU area</figcaption>
                      </figure>
                    ) : null}
                  </div>
                  {brief?.sections?.length ? (
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {brief.sections.slice(0, 4).map((section, index) => (
                        <div key={`${section.heading}-${index}`} className="rounded-xl border border-border bg-background p-3">
                          <p className="text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">Section {index + 1}</p>
                          <p className="mt-1 text-sm font-semibold text-foreground">{section.heading}</p>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}
              <AduContractorMatch zip={parcel.zip} />
              <NavRow onBack={() => setStep("brief")} />
            </motion.section>
          ) : null}
        </AnimatePresence>
      </main>
    </div>
  );
}

function StepIndicator({ step }: { step: Step }) {
  const order: Step[] = ["address", "feasibility", "annotation", "brief", "contractors"];
  const idx = order.indexOf(step);
  return (
    <div className="mt-4 flex items-center gap-1.5">
      {order.map((_, i) => (
        <div
          key={i}
          className={`h-1 flex-1 rounded-full transition-smooth ${
            i <= idx ? "bg-amber-500" : "bg-secondary"
          }`}
        />
      ))}
    </div>
  );
}

function FeasibilityView({
  feasibility,
  parcel,
  onBack,
  onNext,
  onRecheck,
  recheckLoading,
}: {
  feasibility: FeasibilityResponse;
  parcel: ParcelData;
  onBack: () => void;
  onNext: () => void;
  onRecheck: (values: DataGapValues) => void | Promise<void>;
  recheckLoading: boolean;
}) {
  const { result, explanation } = feasibility;
  const fmtMoney = useMemo(
    () => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }),
    [],
  );

  return (
    <motion.section
      key="feas"
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -24 }}
      transition={{ duration: 0.25 }}
      className="space-y-5"
    >
      <AduDisclaimer />

      <div className="rounded-2xl border border-border bg-card p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Verdict</p>
        <p className="mt-1 font-display text-2xl tracking-tight">
          {result.confidence === "low"
            ? "An ADU is likely allowed — but we need more data to confirm."
            : result.feasible
              ? "An ADU looks feasible here."
              : "We can't confirm feasibility for this lot yet."}
        </p>
        {explanation ? (
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-foreground/90">{explanation}</p>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">
            Plain-English summary unavailable. Raw rules below still apply.
          </p>
        )}
      </div>

      <DataConfidenceBadge confidence={result.confidence} gaps={result.data_gaps} />

      {result.data_gaps.length > 0 ? (
        <AduDataGapForm
          gaps={result.data_gaps}
          initial={{
            lot_size_sqft: parcel.lot_size_sqft,
            primary_dwelling_sqft: parcel.primary_dwelling_sqft,
            zoning: parcel.zoning,
            fire_hazard_zone: parcel.fire_hazard_zone,
          }}
          submitting={recheckLoading}
          onSubmit={onRecheck}
        />
      ) : null}


      <div className="rounded-2xl border border-border bg-card p-5">
        <h3 className="text-sm font-semibold">ADU types allowed</h3>
        <ul className="mt-3 space-y-3 text-sm">
          {result.adu_types_allowed.map((a) => (
            <li key={a.type} className="border-l-2 border-amber-400 pl-3">
              <p className="font-semibold capitalize">
                {a.type.replace("_", " ")}{" "}
                {a.max_size_sqft ? <span className="text-muted-foreground">— up to {a.max_size_sqft} sqft</span> : null}
              </p>
              <p className="text-[14px] text-muted-foreground">{a.note}</p>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Tile label="Setbacks">
          <p>Rear: {result.setbacks.rear}ft</p>
          <p>Sides: {result.setbacks.sides}ft</p>
          <p>{result.setbacks.front}</p>
        </Tile>
        <Tile label={`Height limit — ${result.height_limit_ft}ft`}>
          <p className="text-[12px] text-muted-foreground">{result.height_note}</p>
        </Tile>
      </div>

      {result.cost_range ? (
        <Tile label="Estimated cost range">
          <p className="font-display text-xl">
            {fmtMoney.format(result.cost_range.min)} – {fmtMoney.format(result.cost_range.max)}
          </p>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Estimated from recent San Jose permit data — actual costs vary by design, contractor, and site conditions.
          </p>
        </Tile>
      ) : (
        <Tile label="Estimated cost range">
          <p className="text-sm text-muted-foreground">Cost data unavailable for this address.</p>
        </Tile>
      )}

      {result.flags.length > 0 ? (
        <div className="rounded-2xl border border-amber-300/60 bg-amber-50 p-4">
          <p className="text-sm font-semibold text-amber-950">Things to know</p>
          <ul className="mt-2 space-y-2 text-[14px] text-amber-950">
            {result.flags.map((f, i) => (
              <li key={i} className="list-disc pl-1 marker:text-amber-600">{f}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <NavRow
        onBack={onBack}
        onNext={onNext}
        nextLabel="Now show us where you want it"
        nextIcon={<FileText className="h-4 w-4" />}
      />
    </motion.section>
  );
}

function Tile({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
      <div className="mt-1.5 text-sm">{children}</div>
    </div>
  );
}

function NavRow({
  onBack,
  onNext,
  nextLabel = "Continue",
  nextIcon,
}: {
  onBack: () => void;
  onNext?: () => void;
  nextLabel?: string;
  nextIcon?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 pt-2">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold transition-smooth hover:bg-secondary"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>
      {onNext ? (
        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-smooth"
        >
          {nextIcon ?? <ArrowRight className="h-4 w-4" />} {nextLabel}
        </button>
      ) : null}
    </div>
  );
}
