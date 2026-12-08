// Google sign-in that stays on haleo.studio. Google's own button (and One Tap)
// run on our page and hand back a signed ID token, which Supabase accepts
// directly (signInWithIdToken). So Google's screen names haleo.studio, never
// the Supabase project address the redirect flow shows. Needs the web client
// ID at build time (VITE_GOOGLE_CLIENT_ID, from deploy/<env>.env); without it,
// or if Google's script doesn't load, the redirect flow is the fallback.

/** The OAuth web client ID. Public by design: it's in every Google sign-in link. */
export const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() || "";

type Gis = {
  accounts: {
    id: {
      initialize: (o: Record<string, unknown>) => void;
      renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
      prompt: () => void;
      cancel: () => void;
    };
  };
};
declare global {
  interface Window {
    google?: Gis;
  }
}

let loading: Promise<Gis | null> | null = null;

/** Google's Identity Services script, once per page. Null if it can't load (blocked, offline) within 6s. */
export const loadGis = (): Promise<Gis | null> =>
  (loading ??= new Promise<Gis | null>((resolve) => {
    if (typeof window === "undefined" || !GOOGLE_CLIENT_ID) return resolve(null);
    if (window.google?.accounts?.id) return resolve(window.google);
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    const timer = window.setTimeout(() => resolve(null), 6000);
    s.onload = () => {
      window.clearTimeout(timer);
      resolve(window.google?.accounts?.id ? window.google : null);
    };
    s.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    document.head.appendChild(s);
  }).then((g) => {
    if (!g) loading = null; // try again next time
    return g;
  }));

/** A fresh nonce: the raw value goes to Supabase, its SHA-256 (hex) to Google, so a token can't be replayed. */
export const makeNonce = async (): Promise<{ raw: string; hashed: string }> => {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const raw = btoa(String.fromCharCode(...bytes)).replace(/[^a-zA-Z0-9]/g, "");
  return { raw, hashed: await sha256Hex(raw) };
};

export const sha256Hex = async (s: string): Promise<string> => {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
};

/** Google's button is drawn at a fixed width, 200 to 400px: fit it to its container. */
export const buttonWidth = (container: number): number => Math.max(200, Math.min(400, Math.floor(container)));
