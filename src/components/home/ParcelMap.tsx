// The homepage backdrop: the quiet linework of a city parcel map, the record
// Haleo actually reads, with one lot lit: yours. Drawn, not a photo, so it's
// crisp at any size and weighs nothing. Deterministic, so it never shifts.

const W = 1440;
const H = 620;
const ROWS = [
  { y: 28, h: 104 },
  { y: 176, h: 112 },
  { y: 332, h: 108 },
  { y: 484, h: 116 },
];

// A small, fixed pseudo-random sequence: same map on every load.
const seq = (seed: number) => () => {
  seed = (seed * 9301 + 49297) % 233280;
  return seed / 233280;
};

type Lot = { x: number; y: number; w: number; h: number };

function lots(): Lot[] {
  const rnd = seq(7);
  const out: Lot[] = [];
  for (const row of ROWS) {
    let x = -20 + rnd() * 30;
    while (x < W + 40) {
      const w = 62 + Math.round(rnd() * 34);
      const split = rnd() > 0.28; // most blocks back onto a lot behind them
      if (split) {
        const mid = Math.round(row.h * (0.46 + rnd() * 0.08));
        out.push({ x, y: row.y, w, h: mid });
        out.push({ x, y: row.y + mid, w, h: row.h - mid });
      } else out.push({ x, y: row.y, w, h: row.h });
      x += w;
      if (rnd() > 0.9) x += 44; // a cross street now and then
    }
  }
  return out;
}

const LOTS = lots();
// The lit lot: to the right of the question card on a computer. On a phone
// the map is cropped to its middle, so only the calm linework shows.
const MINE = LOTS.reduce((best, l) => {
  const d = Math.hypot(l.x + l.w / 2 - 1150, l.y + l.h / 2 - 232);
  const bd = Math.hypot(best.x + best.w / 2 - 1150, best.y + best.h / 2 - 232);
  return d < bd ? l : best;
}, LOTS[0]);

export default function ParcelMap({ className = "" }: { className?: string }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <g fill="none" stroke="#d6dad2" strokeWidth={1}>
        {LOTS.map((l, i) => (
          <rect key={i} x={l.x} y={l.y} width={l.w} height={l.h} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
      {/* Street centre lines, dashed like the city's maps. */}
      <g stroke="#e1e4dd" strokeWidth={1} strokeDasharray="10 8">
        {ROWS.slice(0, -1).map((r, i) => {
          const y = r.y + r.h + (ROWS[i + 1].y - r.y - r.h) / 2;
          return <line key={i} x1={0} x2={W} y1={y} y2={y} vectorEffect="non-scaling-stroke" />;
        })}
      </g>
      <rect x={MINE.x} y={MINE.y} width={MINE.w} height={MINE.h} fill="hsl(38 92% 50% / 0.16)" stroke="hsl(38 92% 50%)" strokeWidth={1.6} />
      <circle cx={MINE.x + MINE.w / 2} cy={MINE.y + MINE.h / 2} r={5} fill="hsl(38 92% 50%)" />
      <g className="motion-reduce:hidden">
        <circle cx={MINE.x + MINE.w / 2} cy={MINE.y + MINE.h / 2} r={12} fill="none" stroke="hsl(38 92% 50% / 0.45)" strokeWidth={1.2}>
          <animate attributeName="r" values="7;16;7" dur="3.2s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;0;1" dur="3.2s" repeatCount="indefinite" />
        </circle>
      </g>
    </svg>
  );
}
