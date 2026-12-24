// /account: every home they've paid to look up, kept for good. One tap opens its
// full history again (lib/myHomes.ts).
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Home } from "lucide-react";
import { track } from "@/lib/analytics";
import { homeHistoryUrl, myHomes, type MyHome } from "@/lib/myHomes";

const when = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export default function YourHomes() {
  const [homes, setHomes] = useState<MyHome[] | null>(null);
  useEffect(() => {
    let alive = true;
    myHomes().then((h) => alive && setHomes(h));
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
      <p className="mt-1 text-sm text-muted-foreground">Every home you've looked up is kept here. Open its full history anytime.</p>
      <div className="mt-4 grid gap-3">
        {homes.map((h) => (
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
                  San José {h.zip} · yours since {when(h.unlockedAt)}
                </span>
              </span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </Link>
        ))}
      </div>
    </section>
  );
}
