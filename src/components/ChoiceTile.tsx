// One tile for every "pick one" grid: the homepage's "What's the plan?", the
// project picker on /?for=project, and anything like them. Same spacing
// everywhere (docs/design-values.md, "Spacing"):
//   - 16px inside the tile (20px from sm up),
//   - icon in a 40px rounded square (48px on the lead tile),
//   - 12px from the icon to the title, then 4px from the title to the hint,
//   - content sits at the top, so the gaps never stretch with the hint's length.
import type { ReactNode } from "react";
import { ArrowRight, type LucideIcon } from "lucide-react";

type Props = {
  Icon: LucideIcon;
  title: ReactNode;
  hint?: ReactNode;
  onClick: () => void;
  /** "stack": icon above the words (grids). "row": icon beside them (one wide tile). */
  layout?: "stack" | "row";
  /** The lead choice: larger amber icon and an arrow. One per screen. */
  lead?: boolean;
  /** Selected: charcoal tile, white words. */
  on?: boolean;
  className?: string;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
};

export default function ChoiceTile({ Icon, title, hint, onClick, layout = "stack", lead = false, on, className = "", onMouseEnter, onMouseLeave }: Props) {
  const row = layout === "row";
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      aria-pressed={on}
      className={`group flex h-full w-full gap-3 rounded-2xl border p-4 text-left transition-smooth active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 sm:p-5 ${
        row ? "items-center" : "flex-col items-start justify-start"
      } ${on ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:border-foreground/40"} ${lead ? "shadow-lift" : ""} ${className}`}
    >
      <span
        aria-hidden
        className={`grid shrink-0 place-items-center rounded-xl ${lead ? "h-12 w-12 bg-accent text-foreground" : "h-10 w-10"} ${
          lead ? "" : on ? "bg-background/10 text-accent" : "bg-secondary text-accent-soft-foreground"
        }`}
      >
        <Icon className={lead ? "h-6 w-6" : "h-5 w-5"} strokeWidth={1.8} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-semibold leading-tight">{title}</span>
        {hint && <span className={`mt-1 block text-[14px] leading-snug ${on ? "text-background/70" : "text-muted-foreground"}`}>{hint}</span>}
      </span>
      {lead && row && <ArrowRight aria-hidden className="h-5 w-5 shrink-0 transition-smooth group-hover:translate-x-1" />}
    </button>
  );
}
