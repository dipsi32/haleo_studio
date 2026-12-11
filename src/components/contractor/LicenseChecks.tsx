// License, bond, workers' comp: three rows from the state board's own list
// (stateChecks.ts), each with a message ready to send when one is worth asking.
// Flat hairline list, meaning colours only on the dot (docs/design-values.md).
import { useEffect, useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { checksSummary, stateChecks, type CheckMark } from "@/lib/stateChecks";
import type { StateLicense } from "@/lib/stateLicense";
import { copyText } from "@/lib/copyText";
import { track } from "@/lib/analytics";

const DOT: Record<CheckMark, string> = {
  good: "bg-sage",
  plain: "bg-muted-foreground/50",
  note: "bg-accent",
  unknown: "border border-muted-foreground/50 bg-transparent",
  checking: "animate-pulse bg-muted-foreground/30",
};

export default function LicenseChecks({ license, link, surface }: { license: StateLicense | null | undefined; link: string; surface: string }) {
  const rows = stateChecks(license);
  const [copied, setCopied] = useState<string | null>(null);
  const ready = license !== undefined;
  useEffect(() => {
    if (ready) track("license_check_seen", { surface, asks: rows.filter((r) => r.ask).length });
    // Once per load, when the answer is in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, surface]);

  return (
    <section aria-labelledby="state-checks" className="rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="state-checks" className="text-[16px] font-semibold">
          License, bond, workers' comp
        </h2>
        <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[12px] font-semibold">Public record</span>
      </div>
      <p className="mt-0.5 text-[14px] text-muted-foreground">{checksSummary(rows)}</p>
      <ul className="mt-3 divide-y divide-border border-t border-border">
        {rows.map((r) => (
          <li key={r.id} className="py-3">
            <div className="flex gap-3">
              <span className={`mt-[7px] h-2 w-2 shrink-0 rounded-full ${DOT[r.mark]}`} aria-hidden />
              <div className="min-w-0">
                <p className="text-[14px] font-semibold">{r.label}</p>
                <p className="mt-0.5 text-[14px] leading-snug text-muted-foreground">{r.value}</p>
                {r.ask && (
                  <div className="mt-2 rounded-xl bg-muted px-3 py-2.5">
                    <p className="text-[14px] leading-snug">{r.ask}</p>
                    <button
                      type="button"
                      onClick={() => {
                        if (copyText(r.ask!)) {
                          setCopied(r.id);
                          track("license_ask_copied", { surface, check: r.id });
                          setTimeout(() => setCopied((c) => (c === r.id ? null : c)), 1800);
                        }
                      }}
                      className="mt-1.5 inline-flex min-h-[36px] items-center gap-1.5 text-[13px] font-semibold"
                    >
                      {copied === r.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied === r.id ? "Copied" : "Copy message"}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
      <a href={link} target="_blank" rel="noreferrer" className="mt-1 inline-flex min-h-[40px] items-center gap-1 text-[14px] font-semibold underline decoration-border underline-offset-4">
        {license?.number ? `License #${license.number} on the state board` : "Look them up on the state board"} <ExternalLink className="h-3.5 w-3.5" />
      </a>
      <p className="text-[12px] leading-snug text-muted-foreground">From the state board's county lists. They don't show complaints; the board's page does.</p>
    </section>
  );
}
