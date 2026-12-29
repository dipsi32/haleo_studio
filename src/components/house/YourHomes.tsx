// /account: every home they've paid to look up, kept for good. One tap opens its
// full history again (lib/myHomes.ts).
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Home } from "lucide-react";
import { track } from "@/lib/analytics";
import { deskLine, shortDay } from "@/lib/homeDesk";
import { homeHistoryUrl, myDesks, myHomes, type HomeDeskRow, type MyHome } from "@/lib/myHomes";

const when = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export default function YourHomes() {
  const [homes, setHomes] = useState<MyHome[] | null>(null);
  const [desks, setDesks] = useState<Map<string, HomeDeskRow>>(new Map());
  useEffect(() => {
    let alive = true;
    myHomes().then((h) => alive && setHomes(h));
    myDesks().then((d) => alive && setDesks(d));
    return () => {
      alive = false;
    };
  }, []);
  if (!homes?.length) return null;
  return (
    <section id="homes" aria-labelledby="homes-h" className="mt-8 md:mt-12">
      <h2 id="homes-h" className="font-display text-xl font-semibold">
        Your homes
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">Every home you've looked up is kept here, with your job list and everything you've sent. Open it to pick up where you left off.</p>
      <div className="mt-4 grid gap-3">
        {homes.map((h) => {
          const d = desks.get(h.addressKey);
          const line = d ? deskLine(d.desk, d.notify) : null;
          return (
          <Link
            key={h.addressKey}
            to={homeHistoryUrl(h)}
            onClick={() => track("account_home_opened", {})}
            className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-soft transition-smooth hover:border-foreground/40"
          >
            <span className="flex min-w-0 items-center gap-3">
              <Home className="h-4 w-4 shrink-0 text-accent" />
              <span className="min-w-0">
                <span className="block truncate font-display text-base font-semibold">{h.street}</span>
                <span className="block text-xs text-muted-foreground">
                  San José {h.zip} · {d?.seenAt ? `last opened ${shortDay(d.seenAt)}` : `yours since ${when(h.unlockedAt)}`}
                </span>
                {line && <span className="mt-1.5 block text-[13px] leading-snug text-foreground/80">{line.charAt(0).toUpperCase() + line.slice(1)}</span>}
              </span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </Link>
          );
        })}
      </div>
    </section>
  );
}
