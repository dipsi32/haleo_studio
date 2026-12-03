// Admin: load the state license board's Bay Area licensee lists and match
// them to the contractors we show (import-cslb-bulk). Takes about ten
// minutes; keep the tab open. Safe to run again: it upserts, then rebuilds
// the matches. Run it after each deploy that changes the matching, and monthly.
import { useState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

type Plan = { counties: Record<string, string>; classes: string[] };
type Result = { licenses: number; contractors: number; matched: number; ambiguous: number; unmatched: number };

export default function LicenseRefresh() {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(0);
  const [total, setTotal] = useState(0);
  const [failed, setFailed] = useState<string[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);

  const call = async <T,>(body: Record<string, unknown>): Promise<T> => {
    const { data, error } = await supabase.functions.invoke("import-cslb-bulk", { body });
    if (error) throw error;
    return data as T;
  };

  const run = async () => {
    setBusy(true);
    setError(null);
    setResult(null);
    setFailed([]);
    setDone(0);
    try {
      const plan = await call<Plan>({ action: "plan" });
      const steps = Object.keys(plan.counties).flatMap((county) => plan.classes.map((classification) => ({ county, classification })));
      setTotal(steps.length);
      const misses: string[] = [];
      // Two at a time: quick, and gentle on the state's site.
      for (let i = 0; i < steps.length; i += 2) {
        await Promise.all(
          steps.slice(i, i + 2).map(async (s) => {
            try {
              await call({ action: "load", ...s });
            } catch {
              misses.push(`${plan.counties[s.county]} ${s.classification}`);
            }
            setDone((d) => d + 1);
          }),
        );
      }
      setFailed(misses);
      setResult(await call<Result>({ action: "match" }));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-10 rounded-2xl border border-border bg-card p-5">
      <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
        <ShieldCheck className="h-5 w-5 text-sage" /> State licenses
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Loads the state license board's licensee lists for eight Bay Area counties, then matches contractors by business name (one license per name, or none). About ten minutes; keep this tab open.
      </p>
      <Button className="mt-4 rounded-full" onClick={run} disabled={busy}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} {busy ? `Loading ${done} of ${total || "…"}` : "Refresh licenses"}
      </Button>
      {result && (
        <p className="mt-3 text-sm">
          Matched {result.matched} of {result.contractors} contractors to one license each, from {result.licenses.toLocaleString()} licenses. {result.ambiguous} share a name with another license and stay unmatched.
        </p>
      )}
      {failed.length > 0 && <p className="mt-2 text-sm text-amber-700">The state's site refused {failed.length}: {failed.slice(0, 6).join(", ")}{failed.length > 6 ? "…" : ""}. Run it again to fill them in.</p>}
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
    </section>
  );
}
