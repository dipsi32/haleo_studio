// "Continue with Google": one button, the same on every sign-in screen.
import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/analytics";
import { GOOGLE_CLIENT_ID, buttonWidth, loadGis, makeNonce } from "@/lib/googleIdentity";

export default function GoogleButton({ onClick, busy }: { onClick: () => void; busy?: boolean }) {
  return (
    <Button type="button" onClick={onClick} disabled={busy} variant="outline" className="h-12 w-full gap-3 rounded-full border-border text-base">
      {busy ? (
        <Loader2 className="h-5 w-5 animate-spin" />
      ) : (
        <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden>
          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
        </svg>
      )}
      Continue with Google
    </Button>
  );
}

/** The "or" between Google and email. */
export const OrLine = () => (
  <div className="my-5 flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
    <span className="h-px flex-1 bg-border" />
    or
    <span className="h-px flex-1 bg-border" />
  </div>
);

/**
 * Google sign-in that stays on haleo.studio: Google's own button (and, with
 * `oneTap`, its one-tap prompt) hands back an ID token, and Supabase signs in
 * with it on this page. Google's screen then names haleo.studio, not the
 * Supabase address. Until Google's script is ready, or if it never loads, the
 * `fallback` button shows and runs the redirect flow (`onRedirect`).
 */
export function GoogleSignIn({
  onRedirect,
  onSignedIn,
  onStart,
  oneTap = false,
  fallback,
}: {
  onRedirect: () => void;
  onSignedIn?: () => void;
  onStart?: () => void;
  oneTap?: boolean;
  fallback: React.ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  // The latest callbacks, without re-drawing Google's button when they change.
  const cb = useRef({ onRedirect, onSignedIn, onStart });
  cb.current = { onRedirect, onSignedIn, onStart };

  useEffect(() => {
    let alive = true;
    (async () => {
      const g = await loadGis();
      if (!alive || !g || !box.current) return;
      let nonce = await makeNonce();
      const init = () =>
        g.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          nonce: nonce.hashed,
          auto_select: false,
          cancel_on_tap_outside: true,
          itp_support: true,
          use_fedcm_for_prompt: true,
          callback: async ({ credential }: { credential: string }) => {
            cb.current.onStart?.();
            setSigningIn(true);
            const { error } = await supabase.auth.signInWithIdToken({ provider: "google", token: credential, nonce: nonce.raw });
            if (error) {
              // The token didn't take: the redirect flow still works, so go that way rather than stop them.
              track("login_failed", { method: "google_token", message: error.message });
              setSigningIn(false);
              cb.current.onRedirect();
              return;
            }
            track("login_completed", { method: "google_token" });
            cb.current.onSignedIn?.();
            // A new nonce for any next attempt on this page.
            nonce = await makeNonce();
            init();
          },
        });
      init();
      g.accounts.id.renderButton(box.current, {
        type: "standard",
        theme: "outline",
        size: "large",
        shape: "pill",
        text: "continue_with",
        logo_alignment: "center",
        width: buttonWidth(box.current.parentElement?.clientWidth ?? 320),
      });
      setReady(true);
      if (oneTap) g.accounts.id.prompt();
    })();
    return () => {
      alive = false;
      window.google?.accounts?.id?.cancel?.();
    };
  }, [oneTap]);

  return (
    <div className="w-full">
      {signingIn ? (
        <p className="flex h-12 items-center justify-center gap-2 text-[15px] text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Signing you in…
        </p>
      ) : (
        !ready && fallback
      )}
      {/* Google draws its button here; hidden until it has. */}
      <div ref={box} className={ready && !signingIn ? "flex min-h-[44px] justify-center" : "hidden"} />
    </div>
  );
}
