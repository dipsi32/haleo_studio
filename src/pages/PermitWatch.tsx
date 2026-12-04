// /watch: permit alerts. With no email link, the front door (WatchStart: an
// address in, every permit underway there, one tap to get updates). From an
// email, "Keep me posted" confirms a guest's watch; "Stop these emails" ends it.
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import Logo from "@/components/Logo";
import SiteHeader from "@/components/SiteHeader";
import WatchStart from "@/components/house/WatchStart";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/analytics";

type Result = { ok: boolean; state?: "watching" | "stopped"; reason?: string; what?: string; street?: string; zip?: string; error?: string };

export default function PermitWatch() {
  const [params] = useSearchParams();
  const confirm = params.get("confirm");
  const stop = params.get("stop");
  const action = confirm ? "confirm" : stop ? "stop" : null;
  const token = confirm ?? stop;
  const [r, setR] = useState<Result | null>(null);

  useEffect(() => {
    if (!action || !token) return;
    supabase.functions.invoke("watch-permit", { body: { action, token } }).then(({ data, error }) => {
      const res: Result = error ? { ok: false, error: "unavailable" } : data;
      setR(res);
      track(action === "confirm" ? "permit_watch_confirmed" : "permit_watch_stopped", { ok: !!res?.ok });
    });
  }, [action, token]);

  const what = r?.what ? r.what.toLowerCase() : "permit";
  const [lead, turn, body] = !action
    ? ["Nothing to do", "here.", "This page is for the links in a permit email."]
    : !r
      ? ["One moment", "", ""]
      : !r.ok
        ? ["That link", "didn't work.", r.error === "not_found" ? "It may be from an older email. Look the house up again to start fresh." : "Try it again in a minute."]
        : r.state === "watching"
          ? ["You're set.", `We're watching the ${what}.`, "We check the city's inspection record a few times a day and email only when something moves."]
          : r.reason === "finaled"
            ? ["Finaled.", "Nothing left to watch.", `The city closed out the ${what}, so we stopped writing.`]
            : ["Done.", "No more emails about it.", `We've stopped watching the ${what}. You can start again from the house page any time.`];

  if (!action)
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <SiteHeader floating={false} />
        <main className="mx-auto w-full max-w-xl flex-1 px-5 pb-16 pt-6 md:pt-12">
          <WatchStart />
        </main>
      </div>
    );

  const house = r?.street && r?.zip ? `/house?${new URLSearchParams({ street: r.street, zip: r.zip })}` : "/house";
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto max-w-xl px-5 py-4">
        <Logo />
      </header>
      <main className="mx-auto max-w-xl px-5 pt-10">
        <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Your permit</p>
        <h1 className="mt-2 text-[26px] font-semibold leading-[1.15] tracking-[-0.02em]">
          {!r && action ? <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /> : <>{lead} <span className="text-muted-foreground">{turn}</span></>}
        </h1>
        {body && <p className="mt-3 max-w-[60ch] text-[15px] leading-[1.45]">{body}</p>}
        {r && (
          <Link to={house} className="mt-6 inline-flex min-h-[48px] items-center justify-center rounded-2xl bg-foreground px-5 text-[15px] font-semibold text-background hover:bg-foreground/90">
            See the house's record
          </Link>
        )}
      </main>
    </div>
  );
}
