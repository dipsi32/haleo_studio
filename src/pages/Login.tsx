import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Sparkles, Mail, Lock, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthProviders } from "@/lib/useAuthProviders";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import Logo from "@/components/Logo";
import { useContractorAccount } from "@/hooks/useContractorAccount";
import { track } from "@/lib/analytics";
import { getActiveInvite, inviteCobrand } from "@/lib/invites";
import CobrandLogo from "@/components/CobrandLogo";
import { authMessage } from "@/lib/authMessages";
import { useIntake } from "@/lib/intake";
import CheckEmailCard from "@/components/auth/CheckEmailCard";
import GoogleButton, { GoogleSignIn, OrLine } from "@/components/auth/GoogleButton";
import { isMember, oauthError, oauthReturn, safeNext } from "@/lib/authReturn";
import ForgotPasswordCard from "@/components/auth/ForgotPasswordCard";

const Login = () => {
  const { user: session, loading } = useAuth();
  // A guest session (made to send a brief without signing up) is not an account: they still get the form.
  const user = isMember(session) ? session : null;
  const providers = useAuthProviders();
  const { isContractor, account, loading: contractorLoading } = useContractorAccount();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"), "/account");
  const resolvedNext = useMemo(() => {
    if (!user || !isContractor) return next;
    if (next === "/account" || next === "/login") {
      return account?.onboarded_at ? "/pro/profile" : "/pro/onboarding";
    }
    return next;
  }, [account?.onboarded_at, isContractor, next, user]);

  // Homeowners arriving from a finished brief are new, not returning —
  // open on sign-up and speak to what they just built.
  const intent = params.get("intent");
  const isMatchIntent = intent === "match";
  // Sent here from a contractor's brief link: the homeowner is new too.
  // Also when sign-in was required on the way to sending a brief through a
  // contractor's link (/i/:token/send), so it stays in their experience.
  const isInviteIntent = intent === "invite" || /^\/i\/[^/]+\/send$/.test(next);
  const inviteName = isInviteIntent ? getActiveInvite()?.contractorName ?? null : null;
  // Unlocking a home's story from the lookup.
  const isHouseIntent = /^\/house(\/|\?|$)/.test(next);

  const [mode, setMode] = useState<"signin" | "signup">(isMatchIntent || isInviteIntent || isHouseIntent || params.get("mode") === "signup" ? "signup" : "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // Prefilled with what they told the contractor, so they don't type it twice.
  const { data: intakeData } = useIntake();
  const [name, setName] = useState(intakeData.homeownerName ?? "");
  const [busy, setBusy] = useState(false);
  // Set after sign-up when Supabase wants the email confirmed before signing in.
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [forgot, setForgot] = useState(params.get("forgot") === "1");
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  // Back from Google with an error: say what happened, here, instead of leaving them on a blank page.
  const [googleError] = useState(() => (typeof window === "undefined" ? null : oauthError(window.location.search, window.location.hash)));
  // Back from Google, signed in: a moment while the session lands, not the form again.
  const returning = !googleError && typeof window !== "undefined" && /access_token=|[?&]code=/.test(window.location.hash + window.location.search);
  useEffect(() => {
    if (googleError) track("login_failed", { method: "google" });
  }, [googleError]);

  useEffect(() => {
    if (loading || contractorLoading || !user) return;
    navigate(resolvedNext, { replace: true });
  }, [user, loading, contractorLoading, navigate, resolvedNext]);

  const handleGoogle = async () => {
    setBusy(true);
    track(mode === "signup" ? "signup_started" : "login_completed", { method: "google" });
    // Google comes back to this page (signed in, it moves on to `next`; if not, it says why).
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: oauthReturn(window.location.origin, "/login", resolvedNext) },
    });
    if (error) {
      toast({ title: "Couldn't sign in with Google", description: error.message, variant: "destructive" });
      setBusy(false);
    }
  };

  const handleEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setBusy(true);
    try {
      if (mode === "signup") {
        track("signup_started", { method: "email" });
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin + next,
            data: { full_name: name || undefined },
          },
        });
        if (error) throw error;
        track("signup_completed", { method: "email", needs_confirmation: !data.session });
        if (data.session) {
          toast({ title: "Account created", description: "You're all set. Signing you in." });
        } else {
          // Confirmation required: say so plainly instead of waiting on a sign-in that won't come.
          setSentTo(email);
          setResendIn(60);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        track("login_completed", { method: "email" });
      }
    } catch (err) {
      const msg = authMessage(err);
      if (msg.kind === "unconfirmed") {
        setSentTo(email);
        setResendIn(0);
      } else if (msg.kind === "exists") {
        setMode("signin");
      }
      toast({ title: msg.title, description: msg.body, variant: msg.kind === "rate" ? undefined : "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (!sentTo || resendIn > 0) return;
    setBusy(true);
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: sentTo,
      options: { emailRedirectTo: window.location.origin + next },
    });
    setBusy(false);
    if (error) {
      const msg = authMessage(error);
      toast({ title: msg.title, description: msg.body });
      return;
    }
    setResendIn(60);
    toast({ title: "Sent again", description: `A fresh link is on its way to ${sentTo}.` });
  };

  return (
    <div className="grid min-h-screen place-items-center bg-gradient-warm px-6">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md"
      >
        <div className="mb-8 flex flex-col items-center gap-4 text-center">
          {isInviteIntent ? <CobrandLogo brand={inviteCobrand(getActiveInvite())} /> : <Logo />}
          <h1 className="font-display text-2xl font-semibold">
            {isInviteIntent && mode === "signup"
              ? `Your brief is ready. Create an account to send it${inviteName ? ` to ${inviteName}` : ""}.`
              : isMatchIntent && mode === "signup"
                ? "Your brief is ready. Where should we send your matches?"
                : isHouseIntent
                  ? /[?&]as=buyer\b/.test(next)
                    ? "Read this home's whole story"
                    : "Read your home's whole story"
                : mode === "signup"
                  ? "Create your account"
                  : "Welcome back"}
          </h1>
          <p className="max-w-sm text-sm text-muted-foreground">
            {isInviteIntent
              ? `An account keeps your brief for you and lets ${inviteName ?? "the contractor"} reply to you through Haleo. The brief goes to them and no one else.`
              : isHouseIntent
                ? "Every chapter of its story, the city's own documents, and a certificate to print or frame. Free, and it takes a few seconds."
                : isMatchIntent
                ? "We'll show you the three contractors with permit history closest to your project — same city, same type of work. An account keeps your brief and lets us tell you when they reply."
                : "Your brief, audit, and saved rooms live behind your account — so you can pick up where you left off."}
          </p>
        </div>

        {isMatchIntent && (
          <div className="mb-4 rounded-2xl border border-border bg-card/60 p-4 text-left text-xs leading-relaxed text-muted-foreground">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Free while we're small
            </p>
            <p className="mt-1.5">
              Haleo is early and San Jose only, so we're keeping access free for a limited
              number of homeowners while we learn what actually helps. No card, no trial
              countdown. If that changes, we'll tell you before it does.
            </p>
          </div>
        )}

        {returning && !user ? (
          <p className="flex items-center justify-center gap-2 rounded-3xl border border-border bg-card p-6 text-[15px] text-muted-foreground shadow-soft">
            <Loader2 className="h-4 w-4 animate-spin" /> Signing you in…
          </p>
        ) : forgot ? (
          <ForgotPasswordCard initialEmail={email} next={next} onBack={() => setForgot(false)} />
        ) : sentTo ? (
          <CheckEmailCard
            email={sentTo}
            resendIn={resendIn}
            busy={busy}
            onResend={resend}
            onSignIn={() => {
              setSentTo(null);
              setMode("signin");
            }}
          />
        ) : (
        <div className="rounded-3xl border border-border bg-card p-6 shadow-soft md:p-8">
          {googleError && <p role="alert" className="mb-4 rounded-2xl bg-danger/10 px-4 py-3 text-[14px] leading-snug text-foreground">{googleError}</p>}
          {/* Only when this backend has Google switched on (production); otherwise email alone. */}
          {providers.google && (
            <>
          <GoogleSignIn oneTap onRedirect={handleGoogle} fallback={<GoogleButton onClick={handleGoogle} busy={busy} />} />
          <OrLine />
            </>
          )}

          <form onSubmit={handleEmail} className="space-y-3">
            {mode === "signup" && (
              <div>
                <label className="text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Full name
                </label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="mt-1 h-11 rounded-xl bg-background"
                />
              </div>
            )}
            <div>
              <label className="text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
                Email
              </label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@email.com"
                  className="h-11 rounded-xl bg-background pl-9"
                />
              </div>
            </div>
            <div>
              <label className="text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
                Password
              </label>
              <div className="relative mt-1">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="h-11 rounded-xl bg-background pl-9"
                />
              </div>
              {mode === "signin" && (
                <button
                  type="button"
                  onClick={() => setForgot(true)}
                  className="hit mt-2 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <Button type="submit" disabled={busy} className="h-11 w-full rounded-full">
              {mode === "signup" ? "Create account" : "Sign in"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-muted-foreground">
            {mode === "signup" ? "Already have an account?" : "New to Haleo?"}{" "}
            <button
              type="button"
              onClick={() => setMode((m) => (m === "signup" ? "signin" : "signup"))}
              className="hit font-semibold text-accent underline-offset-4 hover:underline"
            >
              {mode === "signup" ? "Sign in" : "Create one"}
            </button>
          </p>
        </div>
        )}

      </motion.div>
    </div>
  );
};

export default Login;