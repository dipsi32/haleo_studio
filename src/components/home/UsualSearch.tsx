// The homepage picture: how hiring a contractor usually goes, drawn as the
// things people actually juggle (the neighborhood post, the missed calls,
// three quotes that don't match, the visit that keeps moving, the note to
// self). They pile up, then step back, and one calm card takes their place.
// Plays once, when it comes into view. Reduced motion shows the end state.
// Generic on purpose: no real names, numbers or businesses.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { CalendarX, Check, FileSearch, PhoneMissed } from "lucide-react";

const card = "rounded-2xl border border-[#E2E2E2] bg-card shadow-[0_2px_10px_rgba(0,0,0,0.06)]";

/** One scrap of the usual search, with where it sits and how it tilts. */
const SCRAPS: { at: string; tilt: number; el: ReactNode }[] = [
  {
    at: "left-0 top-0",
    tilt: -3,
    el: (
      <div className={`${card} w-[232px] p-3.5`}>
        <p className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
          <span className="h-4 w-4 rounded-full bg-[#DADADA]" /> Neighborhood thread
        </p>
        <p className="mt-1.5 text-[15px] font-semibold leading-snug">Anyone know a good contractor?</p>
        <p className="mt-2 flex items-center gap-2 text-[12px] text-muted-foreground">
          <span className="flex -space-x-1.5">
            {["#CFCFCF", "#BDBDBD", "#DADADA", "#C6C6C6"].map((c) => (
              <span key={c} className="h-4 w-4 rounded-full border-2 border-card" style={{ background: c }} />
            ))}
          </span>
          43 replies · 40 names
        </p>
      </div>
    ),
  },
  {
    at: "right-0 top-[17%]",
    tilt: 2,
    el: <div className="max-w-[200px] rounded-2xl rounded-br-md bg-[#EDEDED] px-3.5 py-2.5 text-[14px] leading-snug">My guy is great! DM me</div>,
  },
  {
    at: "left-[3%] top-[36%]",
    tilt: -2,
    el: (
      <div className={`${card} flex items-center gap-3 px-3.5 py-3`}>
        <span className="grid h-8 w-8 place-items-center rounded-full bg-danger-bg text-danger">
          <PhoneMissed className="h-4 w-4" />
        </span>
        <span>
          <span className="block text-[14px] font-semibold">3 missed calls</span>
          <span className="block text-[12px] text-muted-foreground">Still waiting to hear back</span>
        </span>
      </div>
    ),
  },
  {
    at: "right-[2%] top-[47%]",
    tilt: 0,
    el: (
      <div className="flex">
        {[
          ["$18,400", -7],
          ["$41,000", 0],
          ["$26,750", 7],
        ].map(([amt, r], i) => (
          <div key={amt} className={`${card} ${i ? "-ml-4" : ""} w-[84px] rounded-xl px-2.5 py-2.5`} style={{ rotate: `${r}deg`, translate: i === 1 ? "0 -6px" : undefined }}>
            <span className="block text-[12px] text-muted-foreground">Quote</span>
            <span className="block text-[14px] font-semibold">{amt}</span>
            <span className="mt-1.5 block h-1 w-10 rounded bg-[#EDEDED]" />
            <span className="mt-1 block h-1 w-7 rounded bg-[#EDEDED]" />
          </div>
        ))}
      </div>
    ),
  },
  {
    at: "left-0 top-[66%]",
    tilt: 3,
    el: (
      <div className={`${card} flex items-center gap-3 px-3.5 py-3`}>
        <CalendarX className="h-5 w-5 text-muted-foreground" />
        <span>
          <span className="block text-[14px] font-semibold">Site visit, Tue 8 to 12</span>
          <span className="block text-[12px] text-muted-foreground">Rescheduled. Again.</span>
        </span>
      </div>
    ),
  },
  {
    at: "right-[6%] bottom-0",
    tilt: -4,
    el: <div className="w-[170px] rounded-md bg-[#FFF3D1] px-3.5 py-3 text-[14px] leading-snug text-foreground/85 shadow-[0_2px_8px_rgba(0,0,0,0.08)]">Is their license still active? Check!!</div>,
  },
];

export default function UsualSearch() {
  const still = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.4 });
  // 0: nothing yet, 1: the pile builds, 2: it steps back and the answer arrives.
  const [phase, setPhase] = useState<0 | 1 | 2>(still ? 2 : 0);
  const gap = 0.32;
  useEffect(() => {
    if (still) return setPhase(2);
    if (!seen) return;
    setPhase(1);
    const t = setTimeout(() => setPhase(2), (0.2 + SCRAPS.length * gap + 1.1) * 1000);
    return () => clearTimeout(t);
  }, [seen, still]);

  return (
    <figure ref={ref} className="relative mx-auto h-[440px] w-full max-w-[460px] sm:h-[470px]" aria-label="How hiring usually goes: a neighborhood thread with 40 names, missed calls, three quotes that don't match, a site visit rescheduled again. Haleo does that digging and brings you three who fit.">
      {SCRAPS.map((s, i) => (
        <motion.div
          key={i}
          aria-hidden
          className={`absolute ${s.at}`}
          style={{ rotate: s.tilt }}
          initial={still ? false : { opacity: 0, y: 12, scale: 0.97 }}
          animate={
            phase === 0
              ? { opacity: 0, y: 12, scale: 0.97 }
              : phase === 1
                ? { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }
                : { opacity: 0.22, y: 0, scale: 0.96, filter: "blur(1.5px)" }
          }
          transition={phase === 1 ? { duration: 0.35, ease: "easeOut", delay: 0.2 + i * gap } : { duration: 0.6, ease: "easeOut" }}
        >
          {s.el}
        </motion.div>
      ))}

      {/* The answer: one calm card where the pile was. */}
      <motion.div
        className="absolute inset-0 grid place-items-center"
        initial={still ? false : { opacity: 0, y: 14 }}
        animate={phase === 2 ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
        transition={{ duration: 0.5, ease: "easeOut", delay: still ? 0 : 0.25 }}
      >
        <div className="w-[272px] rounded-3xl border border-border bg-card p-5 shadow-lift">
          <div className="flex -space-x-2">
            {[0, 1, 2].map((n) => (
              <span key={n} className="grid h-10 w-10 place-items-center rounded-full border-2 border-card bg-secondary">
                <Check className="h-4 w-4 text-sage" strokeWidth={2.5} />
              </span>
            ))}
          </div>
          <p className="mt-3 font-display text-[22px] font-semibold leading-tight">The 3 who fit</p>
          <p className="mt-1 text-[14px] leading-snug text-muted-foreground">Each has pulled permits for work like yours, near you.</p>
          <p className="mt-3 flex items-center gap-1.5 border-t border-border pt-3 text-[12px] text-muted-foreground">
            <FileSearch className="h-3.5 w-3.5" /> From San José's permit records
          </p>
        </div>
      </motion.div>
    </figure>
  );
}
