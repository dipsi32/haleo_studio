// The Permit Pilot: how Haleo shows up across the app (docs/design-values.md, "The Permit Pilot").
// One mark, three sizes, so the user learns it once: when they see the seal, it's Haleo
// telling them something it read in the city's records.
//   <PilotSeal />                 the mark alone: a charcoal disc, an amber compass
//   <PermitPilot />               the mark and the name, as a pill (an eyebrow, a byline)
//   <PilotNote>…</PilotNote>      Haleo's read on something, set apart from the record
import type { ReactNode } from "react";
import { Compass } from "lucide-react";
import { BRAND } from "@/lib/homeCopy";

const SEAL = { sm: "h-6 w-6 [&>svg]:h-3.5 [&>svg]:w-3.5", md: "h-7 w-7 [&>svg]:h-4 [&>svg]:w-4", lg: "h-10 w-10 [&>svg]:h-5 [&>svg]:w-5" } as const;

export function PilotSeal({ size = "md" }: { size?: keyof typeof SEAL }) {
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-full bg-foreground text-accent ring-2 ring-accent/30 ${SEAL[size]}`}>
      <Compass strokeWidth={2.25} />
    </span>
  );
}

/** The name with its mark. `place` adds a quiet second half ("San José"). */
export function PermitPilot({ place, className = "" }: { place?: string; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 rounded-full border border-border bg-card py-1 pl-1 pr-3.5 text-[14px] font-semibold ${className}`}>
      <PilotSeal size="sm" />
      {BRAND.role}
      {place && <span className="font-normal text-muted-foreground">· {place}</span>}
    </span>
  );
}

/** The name in a headline: a marker stroke under it, nothing else. */
export function PilotName({ children = BRAND.role }: { children?: ReactNode }) {
  return <span className="bg-[linear-gradient(transparent_64%,hsl(var(--accent)/0.38)_64%,hsl(var(--accent)/0.38)_92%,transparent_92%)] [box-decoration-break:clone]">{children}</span>;
}

/** Haleo's read on something: the seal, who's speaking, then the words. Always our read, never the record. */
export function PilotNote({ label = `${BRAND.role}'s read`, children }: { label?: string; children: ReactNode }) {
  return (
    <aside className="flex gap-3 rounded-2xl border border-border bg-card p-4">
      <PilotSeal />
      <div className="min-w-0">
        <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
        <div className="mt-1 text-[16px] leading-[1.5]">{children}</div>
      </div>
    </aside>
  );
}
