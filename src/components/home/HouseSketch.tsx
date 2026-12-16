// The hero's picture: a made-up house, sketched like a friend would on the back of an
// envelope, with what the city's records say about it pinned to the drawing. It's the
// headline made visible: the contractor knows the job, and now you know the house.
// Words: HOUSE_SKETCH in src/lib/homeCopy.ts. Every note is something /house shows today.
import { HOUSE_SKETCH } from "@/lib/homeCopy";

const ink = "hsl(var(--foreground))";
const paper = "hsl(var(--card))";
const wash = "hsl(var(--muted))";
const amber = "hsl(var(--accent))";

/** A numbered pin on the drawing; the note with the same number sits under it. */
function Pin({ x, y, n }: { x: number; y: number; n: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={11} fill={amber} />
      <text x={x} y={y + 4} textAnchor="middle" fontSize="12" fontWeight="600" fill={ink} fontFamily="Figtree, sans-serif">
        {n}
      </text>
    </g>
  );
}

export default function HouseSketch() {
  return (
    <figure className="rounded-3xl border border-border bg-card p-5 shadow-lift sm:p-6" aria-label={`${HOUSE_SKETCH.label}: ${HOUSE_SKETCH.title}`}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{HOUSE_SKETCH.title}</span>
        <span className="shrink-0 text-[12px] text-muted-foreground">
          <span className="sm:hidden">Example</span>
          <span className="hidden sm:inline">{HOUSE_SKETCH.label}</span>
        </span>
      </div>
      <svg viewBox="0 34 420 162" className="mt-4 w-full" role="img" aria-hidden>
        <g fill="none" stroke={ink} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
          {/* ground, drawn a little past the house like a pencil line */}
          <path d="M8 186 C 120 184, 300 188, 412 185" />
          {/* a tree, because every street here has one */}
          <path d="M44 186 L44 150" />
          <path d="M44 152 C 18 150, 16 112, 38 106 C 36 86, 64 82, 70 100 C 90 102, 88 140, 62 148 C 56 152, 50 152, 44 152 Z" fill={wash} />
          {/* the original 1958 house: a low ranch roof */}
          <path d="M96 106 L196 70 L296 106" fill={wash} />
          <path d="M108 104 L108 186 L284 186 L284 104" fill={paper} />
          {/* the 1987 addition, stepped down to the right */}
          <path d="M284 122 L346 108 L392 122" fill={wash} />
          <path d="M290 121 L290 186 L384 186 L384 121" fill={paper} />
          {/* door, windows */}
          <path d="M178 186 L178 140 L204 140 L204 186" />
          <circle cx="198" cy="164" r="1.6" fill={ink} />
          <rect x="124" y="128" width="38" height="28" rx="2" fill={paper} />
          <path d="M143 128 L143 156" />
          <rect x="222" y="128" width="46" height="28" rx="2" fill={paper} />
          <path d="M245 128 L245 156" />
          <rect x="310" y="138" width="56" height="26" rx="2" fill={paper} />
          {/* the kitchen, dashed: the job you're about to start */}
          <rect x="218" y="122" width="56" height="58" rx="3" stroke={amber} strokeDasharray="5 4" strokeWidth={2} />
          {/* chimney */}
          <path d="M240 84 L240 66 L254 66 L254 89" fill={paper} />
        </g>
        <Pin x={196} y={52} n={1} />
        <Pin x={338} y={92} n={2} />
        <Pin x={136} y={114} n={3} />
        <Pin x={274} y={122} n={4} />
      </svg>
      <ol className="mt-4 divide-y divide-border border-t border-border">
        {HOUSE_SKETCH.notes.map((note, i) => (
          <li key={note.text} className="flex items-start gap-3 py-2.5 last:pb-0">
            <span className="mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent text-[11px] font-semibold text-foreground">{i + 1}</span>
            <span className="text-[14px] leading-snug">
              {note.text} <span className="text-muted-foreground">{note.so}</span>
            </span>
          </li>
        ))}
      </ol>
    </figure>
  );
}
