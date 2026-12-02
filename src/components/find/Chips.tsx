// One row of answers, one tap each: the shape every question in /find takes.
import { Check } from "lucide-react";

export type ChipOption = { value: string; label: string; sub?: string };

type Props = {
  options: ChipOption[];
  /** The picked value(s). */
  value: string | string[] | null | undefined;
  onPick: (value: string) => void;
  label: string;
  /** Larger chips, for the sentence's own tokens. */
  big?: boolean;
};

export default function Chips({ options, value, onPick, label, big }: Props) {
  const on = (v: string) => (Array.isArray(value) ? value.includes(v) : value === v);
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={on(o.value)}
          onClick={() => onPick(o.value)}
          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 text-left leading-tight transition-colors duration-100 ${big ? "text-[15.5px]" : "text-[14.5px]"} ${
            on(o.value) ? "border-foreground bg-foreground text-background" : "border-border bg-background hover:border-foreground/40"
          }`}
        >
          {on(o.value) && Array.isArray(value) && <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />}
          <span>
            {o.label}
            {o.sub && <span className={`ml-1.5 text-[12.5px] ${on(o.value) ? "text-background/70" : "text-muted-foreground"}`}>{o.sub}</span>}
          </span>
        </button>
      ))}
    </div>
  );
}
