// /admin/feedback: every thumb and survey answer from the app (docs/feedback.md).
// On top, each spot: how many answered and the share that were thumbs up, with
// the reasons picked most. Below, the newest answers word for word. Admins only.
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Mail, ThumbsDown, ThumbsUp } from "lucide-react";
import Logo from "@/components/Logo";
import { supabase } from "@/integrations/supabase/client";
import { SPOTS, summarize, type FeedbackRow, type Spot } from "@/lib/feedback";

export default function AdminFeedback() {
  const [rows, setRows] = useState<FeedbackRow[] | null>(null);
  const [spot, setSpot] = useState<string | null>(null);
  const [onlyWords, setOnlyWords] = useState(false);
  useEffect(() => {
    // app_feedback isn't in the generated types yet.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (supabase as any)
      .from("app_feedback")
      .select("id, spot, vote, reasons, comment, email, path, created_at")
      .order("created_at", { ascending: false })
      .limit(1000)
      .then(({ data }: { data: FeedbackRow[] | null }) => setRows(data ?? []));
  }, []);
  const sum = useMemo(() => summarize(rows ?? []), [rows]);
  const list = (rows ?? []).filter((r) => (!spot || r.spot === spot) && (!onlyWords || r.comment || r.email));

  return (
    <div className="min-h-screen bg-cream">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <Logo />
        <Link to="/admin" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5" /> Admin
        </Link>
      </header>
      <main className="mx-auto max-w-5xl px-6 pb-24">
        <h1 className="font-display text-3xl font-semibold">What people tell us</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Thumbs up or down at the end of a task, and what they said in the survey after. The newest 1,000.</p>

        {rows === null ? (
          <div className="mt-8 h-40 animate-pulse rounded-2xl border border-border bg-card/60" />
        ) : rows.length === 0 ? (
          <p className="mt-8 rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">No answers yet. They'll show up here as people tap a thumb.</p>
        ) : (
          <>
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {sum.map((s) => (
                <button
                  key={s.spot}
                  type="button"
                  onClick={() => setSpot(spot === s.spot ? null : s.spot)}
                  aria-pressed={spot === s.spot}
                  className={`rounded-2xl border bg-card p-4 text-left transition-colors ${spot === s.spot ? "border-foreground" : "border-border hover:border-foreground/40"}`}
                >
                  <p className="text-[13px] font-semibold text-muted-foreground">{s.label}</p>
                  <p className="mt-1 font-display text-3xl font-semibold">{s.pct}%</p>
                  <p className="text-[13px] text-muted-foreground">
                    thumbs up · {s.up} of {s.total}
                  </p>
                  {s.top.length > 0 && <p className="mt-2 text-[13px]">{s.top.join(" · ")}</p>}
                </button>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl font-semibold">{spot ? SPOTS[spot as Spot] ?? spot : "Every answer"}</h2>
              <label className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                <input type="checkbox" checked={onlyWords} onChange={(e) => setOnlyWords(e.target.checked)} /> Only ones with words or an email
              </label>
            </div>
            <ul className="mt-3 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
              {list.map((r) => (
                <li key={r.id} className="flex gap-3 p-4">
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${r.vote === "up" ? "bg-amber-100 text-amber-800" : "bg-muted text-foreground/70"}`}>
                    {r.vote === "up" ? <ThumbsUp className="h-4 w-4" /> : <ThumbsDown className="h-4 w-4" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] text-muted-foreground">
                      {SPOTS[r.spot as Spot] ?? r.spot} · {new Date(r.created_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                      {r.path ? ` · ${r.path}` : ""}
                    </p>
                    {r.reasons.length > 0 && <p className="mt-1 text-[14px] font-medium">{r.reasons.join(" · ")}</p>}
                    {r.comment && <p className="mt-1 text-[15px]">“{r.comment}”</p>}
                    {r.email && (
                      <a className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-semibold underline underline-offset-2" href={`mailto:${r.email}`}>
                        <Mail className="h-3.5 w-3.5" /> {r.email}
                      </a>
                    )}
                  </div>
                </li>
              ))}
              {list.length === 0 && <li className="p-4 text-sm text-muted-foreground">Nothing matches.</li>}
            </ul>
          </>
        )}
      </main>
    </div>
  );
}
