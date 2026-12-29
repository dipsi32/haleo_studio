// "Stop these emails", from the weekly home-changes email (docs/home-history-updates.md).
// The token in the link is the key; no sign-in needed.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/analytics";

export function HomeUpdatesStop({ token }: { token: string }) {
  const [state, setState] = useState<{
    done: boolean;
    street: string | null;
  } | null>(null);
  useEffect(() => {
    let alive = true;
    supabase
      .rpc("stop_home_updates", { p_token: token })
      .then(({ data, error }) => {
        if (!alive) return;
        setState({ done: !error, street: (data as string | null) ?? null });
        if (!error) track("history_updates_stopped", {});
      });
    return () => {
      alive = false;
    };
  }, [token]);
  return (
    <main className="mx-auto max-w-xl px-5 py-16">
      <p className="eyebrow">Your home's history</p>
      {!state ? (
        <p className="mt-3 text-[17px]">One moment…</p>
      ) : state.done && state.street ? (
        <>
          <h1 className="mt-2 text-[clamp(1.75rem,5vw,2.5rem)]">
            Done. No more emails about {state.street}.
          </h1>
          <p className="mt-3 text-[17px] leading-relaxed text-foreground/75">
            The history is still yours, read fresh from the city whenever you
            open it. You can turn the emails back on from that page.
          </p>
        </>
      ) : (
        <>
          <h1 className="mt-2 text-[clamp(1.75rem,5vw,2.5rem)]">
            That link didn't work.
          </h1>
          <p className="mt-3 text-[17px] leading-relaxed text-foreground/75">
            Open the home's history while signed in and untick "Email me when
            the city's file on this home changes".
          </p>
        </>
      )}
      <Link
        to="/account"
        className="mt-6 inline-block text-[15px] font-semibold underline underline-offset-4"
      >
        Your homes
      </Link>
    </main>
  );
}
