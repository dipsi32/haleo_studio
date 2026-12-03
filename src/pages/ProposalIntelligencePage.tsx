/* eslint-disable @typescript-eslint/no-explicit-any -- proposal_analyses rows and edge-function payloads are loosely typed */
// The quote review (/proposal, /proposal/:reportId). A homeowner brings a
// contractor's quote; we answer one thing at a time: first the price, then the
// fine print. Each answer leads with a plain verdict and one next step, and
// everything else waits behind a tap (src/components/quote). Rules for what
// we say live in src/lib/quoteReview.ts.
import { useState, useCallback, useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, FileText, Upload, X } from 'lucide-react';
import { useActivityTracker } from '@/hooks/useActivityTracker';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { track } from '@/lib/analytics';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { Eyebrow, Headline } from '@/components/quote/QuoteBits';
import { FullView, PriceView } from '@/components/quote/QuoteViews';
import type { ContractResult, PricingResult } from '@/components/quote/types';

type Step = 'upload' | 'analyzing' | 'pricing' | 'full-report';

export default function ProposalIntelligencePage() {
  useActivityTracker('proposal_intelligence');
  const navigate = useNavigate();
  const location = useLocation();
  const { reportId } = useParams<{ reportId?: string }>();
  const { user } = useAuth();
  const [step, setStep] = useState<Step>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [fileBase64, setFileBase64] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [pricingResult, setPricingResult] = useState<PricingResult | null>(null);
  const [contractResult, setContractResult] = useState<ContractResult | null>(null);
  const [progressStage, setProgressStage] = useState('reading');
  const [error, setError] = useState<string | null>(null);
  const [savedAnalysisId, setSavedAnalysisId] = useState<string | null>(null);

  // ─── Handoff from Roast ─────────────────────────────────────────
  // If the user came from /roast, we already have the file + pricing analysis.
  // Skip the upload step and drop them at the price answer.
  useEffect(() => {
    const state = (location.state || {}) as {
      fromRoast?: boolean;
      fileBase64?: string;
      fileName?: string;
      fileType?: string;
      pricingResult?: PricingResult;
    };
    if (!state.fromRoast || !state.pricingResult || !state.fileBase64) return;
    setPricingResult(state.pricingResult);
    setFileBase64(state.fileBase64);
    // Reconstruct a File-like object so re-analysis works.
    try {
      const bytes = Uint8Array.from(atob(state.fileBase64), c => c.charCodeAt(0));
      const blob = new Blob([bytes], { type: state.fileType || 'application/octet-stream' });
      const f = new File([blob], state.fileName || 'quote.pdf', { type: state.fileType || 'application/pdf' });
      setFile(f);
    } catch (e) {
      console.warn('Roast handoff: could not reconstruct file', e);
    }
    setStep('pricing');
    // Clear state so a refresh doesn't loop the handoff.
    window.history.replaceState({}, document.title);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Load saved report if navigating with reportId
  useEffect(() => {
    if (!reportId || !user) return;
    const loadSavedReport = async () => {
      const { data, error: fetchError } = await supabase
        .from('proposal_analyses')
        .select('*')
        .eq('id', reportId)
        .eq('user_id', user.id)
        .single();

      if (fetchError || !data) {
        setError('We couldn’t find that review.');
        return;
      }

      const row = data as any;
      setSavedAnalysisId(row.id);

      if (row.pricing_data && Object.keys(row.pricing_data).length > 0) {
        setPricingResult(row.pricing_data as PricingResult);
      }

      if (row.extracted_data && Object.keys(row.extracted_data).length > 0) {
        const contract: ContractResult = {
          success: true,
          extracted: row.extracted_data,
          permit_intelligence: row.permit_data || { permits: [], stats: {}, narrative: '', error: null },
          license_verification: row.license_data || {},
          risk_score: row.risk_breakdown && row.risk_breakdown.overall ? row.risk_breakdown : {
            overall: row.risk_score || 0,
            label: '',
            summary: '',
            categories: [],
          },
          red_flags: row.extracted_data?.red_flags || [],
          insights: row.extracted_data?.insights || [],
          haleo_tips: row.extracted_data?.haleo_tips || row.extracted_data?.quinn_tips || [],
          questions_to_ask: row.extracted_data?.questions_to_ask || [],
          roadmap: Array.isArray(row.roadmap) ? row.roadmap : [],
          next_actions: Array.isArray(row.next_actions) ? row.next_actions : [],
        };
        setContractResult(contract);
      }

      setStep(row.tier === 'paid' ? 'full-report' : 'pricing');
    };
    loadSavedReport();
  }, [reportId, user]);

  // Save analysis to database
  const saveAnalysis = useCallback(async (pricing: PricingResult, contract?: ContractResult) => {
    try {
      const sessionToken = savedAnalysisId || crypto.randomUUID();

      // Upload file to storage if user is logged in
      let filePath: string | null = null;
      if (user && file) {
        const fileExt = file.name.split('.').pop();
        const storagePath = `${user.id}/${sessionToken}.${fileExt}`;
        const { error: uploadError } = await supabase.storage.from('proposals').upload(storagePath, file);
        if (!uploadError) filePath = storagePath;
      }

      const row = {
        id: sessionToken,
        session_token: sessionToken,
        user_id: user?.id || null,
        contractor_name: pricing.extractedProposal.contractorName,
        total_cost: pricing.extractedProposal.totalCost,
        space_type: pricing.extractedProposal.spaceType,
        verdict: pricing.proposalAnalysis.verdict,
        pricing_data: pricing as any,
        extracted_data: contract ? (contract as any) : {},
        file_path: filePath,
        tier: contract ? 'paid' : 'free',
        risk_score: contract?.risk_score?.overall ?? null,
        risk_breakdown: contract?.risk_score ? (contract.risk_score as any) : {},
        roadmap: contract?.roadmap ? (contract.roadmap as any) : [],
        next_actions: contract?.next_actions ? (contract.next_actions as any) : [],
        permit_data: contract?.permit_intelligence ? (contract.permit_intelligence as any) : {},
        license_data: contract?.license_verification ? (contract.license_verification as any) : {},
      };

      const { error: dbError } = await supabase.from('proposal_analyses').upsert(row as any);
      if (!dbError) setSavedAnalysisId(sessionToken);
    } catch (e) {
      console.error('Save error:', e);
    }
  }, [user, file, savedAnalysisId]);

  const handleFile = useCallback((f: File) => {
    if (f.size > 20 * 1024 * 1024) {
      setError('That file is over 20 MB. Try a photo or a smaller PDF.');
      return;
    }
    const validTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(f.type)) {
      setError('Please choose a PDF or a photo of the quote.');
      return;
    }
    setError(null);
    setFile(f);
  }, []);

  const pickFile = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.pdf,image/jpeg,image/png,image/webp';
    input.onchange = (e) => {
      const f = (e.target as HTMLInputElement).files?.[0];
      if (f) handleFile(f);
    };
    input.click();
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, [handleFile]);

  const handleAnalyze = async () => {
    if (!file) return;
    setStep('analyzing');
    setError(null);
    track('proposal_uploaded', { from: 'proposal', file_type: file.type, file_size_kb: Math.round(file.size / 1024) });

    try {
      setProgressStage('reading');
      const buffer = await file.arrayBuffer();
      const base64 = btoa(
        new Uint8Array(buffer).reduce((data, byte) => data + String.fromCharCode(byte), '')
      );
      setFileBase64(base64);

      // Phase 1: Pricing analysis
      setProgressStage('pricing');
      const { data: pricingData, error: pricingError } = await supabase.functions.invoke('analyze-pricing', {
        body: { fileBase64: base64, fileName: file.name, fileType: file.type },
      });

      if (pricingError) throw pricingError;
      if (pricingData?.error) throw new Error(pricingData.error);

      setPricingResult(pricingData);
      setStep('pricing');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      saveAnalysis(pricingData);
    } catch (e: any) {
      console.error('Analysis error:', e);
      track('error_proposal_upload', { from: 'proposal', message: e?.message ?? 'unknown' });
      setError(e?.message || 'Something went wrong. Please try again.');
      setStep('upload');
    }
  };

  const handleUnlockFullReport = async () => {
    if (contractResult) {
      setStep('full-report');
      window.scrollTo({ top: 0 });
      return;
    }

    setStep('analyzing');
    setError(null);
    setProgressStage('contract');

    try {
      const base64 = fileBase64;
      if (!base64 || !file) throw new Error('Please upload the quote again.');

      setTimeout(() => setProgressStage('verifying'), 2000);
      setTimeout(() => setProgressStage('permits'), 5000);
      setTimeout(() => setProgressStage('scoring'), 8000);

      const { data, error: fnError } = await supabase.functions.invoke('analyze-proposal', {
        body: { file_base64: base64, file_name: file.name },
      });

      if (fnError) throw new Error(fnError.message);
      if (!data?.success) throw new Error(data?.error || 'Analysis failed');

      setContractResult(data);
      setStep('full-report');
      window.scrollTo({ top: 0, behavior: 'smooth' });

      if (pricingResult) saveAnalysis(pricingResult, data);
    } catch (e: any) {
      console.error('Contract analysis error:', e);
      setError(e?.message || 'Something went wrong.');
      setStep('pricing');
    }
  };

  const startOver = () => {
    setPricingResult(null);
    setContractResult(null);
    setFile(null);
    setFileBase64(null);
    setSavedAnalysisId(null);
    setError(null);
    setStep('upload');
    if (reportId) navigate('/proposal');
    window.scrollTo({ top: 0 });
  };

  // Seed intake with what the quote told us so the contractor list filters to
  // the right ZIP and project type.
  const findContractors = () => {
    try {
      const ep = pricingResult?.extractedProposal;
      const raw = localStorage.getItem('haleo:intake:v2');
      const prev = raw ? JSON.parse(raw) : {};
      const roomMap: Record<string, string> = {
        kitchen: 'kitchen', bathroom: 'bathroom', bath: 'bathroom',
        living: 'living', bedroom: 'bedroom', office: 'office',
        addition: 'addition', adu: 'addition',
      };
      const room = roomMap[(ep?.spaceType || '').toLowerCase()] || prev.room;
      const next = {
        painPoints: [],
        media: [],
        ...prev,
        ...(room ? { room } : {}),
        address: { ...(prev.address || {}), ...(ep?.zipCode ? { zip: ep.zipCode } : {}) },
      };
      localStorage.setItem('haleo:intake:v2', JSON.stringify(next));
    } catch { /* ignore — contractors page handles empty intake */ }
    navigate('/contractors');
  };

  const footer = { canCompare: !!(user && savedAnalysisId), onFindContractors: findContractors, onNew: startOver };
  const hasSticky = step === 'pricing' || step === 'full-report';

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className={cn('px-4 pt-24 md:pt-28', hasSticky ? 'pb-32' : 'pb-16')}>
        <div className="mx-auto max-w-2xl">
          <AnimatePresence mode="wait">
            {/* ═══ UPLOAD ═══ */}
            {step === 'upload' && (
              <motion.div key="upload" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <Eyebrow>Quote check</Eyebrow>
                <Headline lead="Got a quote?" turn="Let's read it together." />
                <p className="mt-3 text-[16px] leading-relaxed text-muted-foreground">
                  Add a photo or PDF. We'll tell you how the price compares, what's missing, and what to ask before you sign.
                </p>

                <div
                  role="button"
                  tabIndex={0}
                  data-testid="quote-drop"
                  aria-label={file ? `Selected ${file.name}. Choose a different file` : 'Choose your quote'}
                  onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={handleDrop}
                  onClick={pickFile}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickFile(); } }}
                  className={cn(
                    'relative mt-8 cursor-pointer rounded-2xl border-2 border-dashed bg-card p-6 text-center shadow-soft transition-colors md:p-10',
                    isDragOver ? 'border-accent bg-accent/5' : file ? 'border-accent/40' : 'border-border hover:border-accent/40',
                  )}
                >
                  {file ? (
                    <div className="flex items-center gap-3 text-left">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent/10">
                        <FileText className="h-5 w-5 text-accent" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-semibold text-foreground">{file.name}</span>
                        <span className="block text-[14px] text-muted-foreground">{(file.size / 1024).toFixed(0)} KB · tap to change</span>
                      </span>
                      <button
                        type="button"
                        aria-label="Remove file"
                        onClick={(e) => { e.stopPropagation(); setFile(null); }}
                        className="rounded-full p-1.5 hover:bg-muted"
                      >
                        <X className="h-4 w-4 text-muted-foreground" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-3 py-4">
                      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted">
                        <Upload className="h-6 w-6 text-muted-foreground" />
                      </span>
                      <span>
                        <span className="block text-[15px] font-semibold text-foreground">Choose the quote</span>
                        <span className="mt-1 block text-[14px] text-muted-foreground">One PDF or a clear photo, up to 20 MB.</span>
                      </span>
                    </div>
                  )}
                </div>

                {error && <p className="mt-3 text-center text-sm text-destructive">{error}</p>}

                <Button onClick={handleAnalyze} disabled={!file} size="lg" className="mt-4 w-full rounded-full py-6 text-base">
                  Check this quote
                </Button>
                <p className="mt-3 text-center text-[14px] text-muted-foreground">No sign-up. About 30 seconds.</p>
              </motion.div>
            )}

            {/* ═══ ANALYZING ═══ */}
            {step === 'analyzing' && (
              <motion.div key="analyzing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <AnalyzingPhase stage={progressStage} />
              </motion.div>
            )}

            {/* ═══ THE PRICE ═══ */}
            {step === 'pricing' && pricingResult && (
              <PriceView key="pricing" pricing={pricingResult} onCheckFinePrint={handleUnlockFullReport} error={error} {...footer} />
            )}

            {/* ═══ THE FINE PRINT ═══ */}
            {step === 'full-report' && contractResult && (
              <FullView
                key="full-report"
                pricing={pricingResult}
                contract={contractResult}
                saved={!!savedAnalysisId}
                signedIn={!!user}
                {...footer}
              />
            )}
          </AnimatePresence>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

const STAGES = [
  { id: 'reading', label: 'Reading the quote, line by line' },
  { id: 'pricing', label: 'Comparing the price with similar local jobs' },
  { id: 'contract', label: 'Reading the payment and contract terms' },
  { id: 'verifying', label: 'Checking the license with the state board' },
  { id: 'permits', label: 'Looking up their San José permits' },
  { id: 'scoring', label: 'Writing up what to ask' },
];

function AnalyzingPhase({ stage }: { stage: string }) {
  // The price step shows its first two stages; the fine print shows the rest.
  const fine = ['contract', 'verifying', 'permits', 'scoring'].includes(stage);
  const stages = fine ? STAGES.slice(2) : STAGES.slice(0, 2);
  const current = stages.findIndex((s) => s.id === stage);
  return (
    <div>
      <Eyebrow>Quote check</Eyebrow>
      <Headline lead={fine ? 'Reading the' : 'Reading your'} turn={fine ? 'fine print.' : 'quote.'} />
      <ul className="mt-8 space-y-4">
        {stages.map((s, i) => (
          <li key={s.id} className={cn('flex items-center gap-3 text-[15px]', i > current ? 'text-muted-foreground/60' : 'text-foreground')}>
            {i < current ? (
              <Check className="h-4 w-4 text-sage" />
            ) : i === current ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-accent border-t-transparent" />
            ) : (
              <span className="h-4 w-4 rounded-full border border-border" />
            )}
            {s.label}
          </li>
        ))}
      </ul>
      <p className="mt-8 text-[14px] text-muted-foreground">Usually 15 to 30 seconds.</p>
    </div>
  );
}
