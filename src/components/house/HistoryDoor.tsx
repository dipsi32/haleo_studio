// The way into a home's history once it's theirs. Not a repeat of the page
// above it: what's inside that they haven't seen yet (the inspectors' notes,
// the documents the city filed, who did the work, the oldest thing on file), then one
// door. The reading lives in src/lib/historyDoor.ts.
import { useEffect, useMemo, useRef } from "react";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { track } from "@/lib/analytics";
import { historyDoor } from "@/lib/historyDoor";
import type { RecordRow } from "@/lib/homeRecord";

type Props = { href: string; rows: RecordRow[]; buyer?: boolean };

export default function HistoryDoor({ href, rows, buyer = false }: Props) {
  const d = useMemo(() => historyDoor(rows), [rows]);
  const home = buyer ? "this home" : "your home";

  const seen = useRef(false);
  useEffect(() => {
    if (seen.current) return;
    seen.current = true;
    track("house_history_door_shown", { permits: d.permits, inside: d.inside.length });
  }, [d]);

  return (
    <motion.a
      href={href}
      onClick={() => track("house_history_opened", { from: "house" })}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
      className="group block overflow-hidden rounded-3xl bg-foreground text-background shadow-lift"
    >
      <div className="p-6 md:p-8">
        <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-accent">{buyer ? "This home's history" : "Your home's history"} · it's yours</p>
        <h2 className="mt-2 font-display text-[26px] font-semibold leading-[1.15] tracking-[-0.02em]">
          {d.permits > 1 ? `We went through all ${d.permits} permits on ${home}.` : `We went through the permit on ${home}.`}{" "}
          <span className="text-background/55">Here's what's inside.</span>
        </h2>

        {d.inside.length > 0 && (
          <ul className="mt-5 space-y-2.5">
            {d.inside.map((x, i) => (
              <motion.li
                key={x.label}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.35, delay: 0.25 + i * 0.12 }}
                className="flex items-baseline gap-3"
              >
                <span className="min-w-[2rem] shrink-0 font-display text-[26px] font-semibold leading-none tabular-nums text-accent">{x.value}</span>
                <span className="text-[16px] leading-snug text-background/85">{x.label}</span>
              </motion.li>
            ))}
          </ul>
        )}

        {d.oldest && <p className="mt-5 border-l-2 border-accent pl-3 text-[15px] italic leading-snug text-background/80">{d.oldest}</p>}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-background/10 bg-background/[0.04] px-6 py-4 md:px-8">
        <span>
          <span className="block text-[17px] font-semibold">Open it</span>
          <span className="block text-[13px] text-background/60">One page, every permit. Saves as a PDF.</span>
        </span>
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent text-foreground transition-transform group-hover:translate-x-1">
          <ArrowRight className="h-5 w-5" />
        </span>
      </div>
    </motion.a>
  );
}
