// One home's permits, newest first: what was done, its state, the inspection
// notes and the city's documents. Drawn the same for a real home
// (/house/history) and the made-up sample (/house/history/sample).
// On screen, only the newest few show, so the page stays calm; the PDF always
// carries every one (rows past the fold are hidden on screen, printed in full).
import { useState } from "react";
import { Check, Download, ExternalLink, FileText } from "lucide-react";
import type { RecordRow } from "@/lib/homeRecord";
import { foldLine } from "@/lib/historyFold";

const DONE = new Set(["finaled"]);
const LOOSE = new Set(["expired", "open"]);

export default function HistoryRows({ rows, onScreen, onDownload }: { rows: RecordRow[]; onScreen?: number; onDownload?: () => void }) {
  const [all, setAll] = useState(false);
  const fold = all || !onScreen ? rows.length : onScreen;
  const line = foldLine(rows, fold);
  return (
    <>
    <ol className="mt-8 space-y-3">
      {rows.map((x, i) => (
        <li key={`${x.permit}-${i}`} className={`${i >= fold ? "hidden print:block" : ""} break-inside-avoid rounded-2xl border border-border bg-card p-4 shadow-soft print:rounded-none print:border-0 print:border-b print:p-0 print:pb-3 print:shadow-none`}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <p className="text-[16px] font-semibold">
              <span className="mr-2 tabular-nums">{x.year ?? "—"}</span>
              {x.what}
            </p>
            <span className={`text-[14px] font-semibold ${DONE.has(x.state) ? "text-sage" : LOOSE.has(x.state) ? "text-[#b4532a]" : "text-muted-foreground"}`}>
              {DONE.has(x.state) && <Check className="mr-1 inline h-3.5 w-3.5" strokeWidth={2.5} />}
              {x.stateLabel}
            </span>
          </div>
          <p className="mt-1 text-[14px] text-muted-foreground">
            {[x.permit && `Permit ${x.permit}`, x.contractor, x.detail.issued && `Issued ${x.detail.issued.slice(0, 10)}`, x.detail.finaled && `Final ${x.detail.finaled.slice(0, 10)}`]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {x.detail.description && <p className="mt-1.5 text-[14px] leading-snug text-foreground/85">{x.detail.description}</p>}
          {x.detail.inspections.length > 0 && (
            <div className="mt-2.5">
              <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Inspections</p>
              <ul className="mt-1 space-y-0.5 text-[14px]">
                {x.detail.inspections.map((n, j) => (
                  <li key={j}>
                    {n.label}: <span className="text-foreground/70">{n.status}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {x.docs.length > 0 && (
            <div className="mt-2.5">
              <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">City documents</p>
              <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[14px]">
                {x.docs.map((d) => (
                  <li key={d.id}>
                    {d.url ? (
                      <a href={d.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline underline-offset-4">
                        {d.kind}
                        {d.date ? ` (${d.date.slice(0, 10)})` : ""} <ExternalLink className="h-3 w-3 print:hidden" />
                      </a>
                    ) : (
                      // The sample's documents: named, not linked (there's no real file behind them).
                      <span className="inline-flex items-center gap-1 text-foreground/80">
                        <FileText className="h-3 w-3" /> {d.kind}
                        {d.date ? ` (${d.date.slice(0, 10)})` : ""}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </li>
      ))}
    </ol>
    {line && (
      <div className="mt-4 rounded-2xl border border-dashed border-border px-4 py-4 print:hidden">
        <p className="text-[15px] font-semibold">{line}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px]">
          {onDownload && (
            <button type="button" onClick={onDownload} className="inline-flex min-h-[44px] items-center gap-1.5 font-semibold underline underline-offset-4">
              <Download className="h-3.5 w-3.5" /> Download everything (PDF)
            </button>
          )}
          <button type="button" onClick={() => setAll(true)} className="min-h-[44px] text-muted-foreground underline underline-offset-4">
            Or show them here
          </button>
        </div>
      </div>
    )}
    </>
  );
}
