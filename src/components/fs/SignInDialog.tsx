import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useFsUi } from "./FsUiContext";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Loader2, Mail, Lock, ArrowLeft, MailCheck } from "lucide-react";
import { LegalLinks } from "./LegalPage";

type Mode = "menu" | "email" | "magic" | "forgot" | "confirm";

function currentHref() {
  if (typeof window === "undefined") return "/";
  return window.location.href;
}

export function SignInDialog() {
  const { signInOpen, closeSignIn } = useFsUi();
  const [mode, setMode] = useState<Mode>("menu");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);

  const reset = () => {
    setMode("menu");
    setEmail("");
    setPassword("");
    setIsSignUp(false);
    setLoading(false);
  };

  const onClose = () => {
    reset();
    closeSignIn();
  };

  const googleSignIn = async () => {
    setLoading(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: currentHref(),
      });
      if (result.error) {
        toast.error(result.error instanceof Error ? result.error.message : "couldn't sign in with google");
        setLoading(false);
        return;
      }
      if (result.redirected) return; // redirecting away
      toast.success("welcome.");
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "couldn't sign in with google");
      setLoading(false);
    }
  };

  const emailAuth = async () => {
    if (!email || !password) return;
    if (isSignUp && password.length < 8) {
      toast.error("password needs at least 8 characters");
      return;
    }
    setLoading(true);
    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: currentHref() },
        });
        if (error) throw error;
        if (!data.session) {
          // Email confirmation required — show inbox state instead of closing.
          setLoading(false);
          setMode("confirm");
          return;
        }
        toast.success("welcome to fictionstreams.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("welcome back.");
      }
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "auth failed");
      setLoading(false);
    }
  };

  const resendConfirm = async () => {
    if (!email) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: currentHref() },
      });
      if (error) throw error;
      toast.success("sent again — check your inbox.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "couldn't resend");
    } finally {
      setLoading(false);
    }
  };

  const magicLink = async () => {
    if (!email) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: currentHref() },
      });
      if (error) throw error;
      toast.success("check your inbox for a sign-in link.");
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "couldn't send magic link");
      setLoading(false);
    }
  };

  const forgot = async () => {
    if (!email) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      toast.success("password reset email sent.");
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "couldn't send reset email");
      setLoading(false);
    }
  };

  return (
    <Dialog open={signInOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="bg-background border-foreground/10 sm:max-w-[380px] rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl lowercase font-normal flex items-center gap-2">
            {mode !== "menu" && mode !== "confirm" && (
              <button
                onClick={() => setMode("menu")}
                className="p-1 -ml-1 rounded-md hover:bg-foreground/5"
                aria-label="back"
              >
                <ArrowLeft className="size-4" />
              </button>
            )}
            {mode === "menu" && "who's reading?"}
            {mode === "email" && (isSignUp ? "create an account" : "welcome back")}
            {mode === "magic" && "magic link"}
            {mode === "forgot" && "reset password"}
            {mode === "confirm" && "check your inbox"}
          </DialogTitle>
        </DialogHeader>

        {(mode === "menu" || mode === "email" || mode === "magic") && (
          <div className="space-y-3 rounded-lg border border-border p-3 text-xs leading-relaxed text-muted-foreground">
            <p>By continuing with Google, creating an account or requesting a sign-in link, you agree to the Terms, Content rights, Stars & payments and Community rules, and acknowledge the Privacy Policy. You must be at least 18 and the age of majority where you live.</p>
            <LegalLinks onNavigate={onClose} />
          </div>
        )}

        {mode === "menu" && (
          <div className="space-y-2 mt-1">
            <p className="text-[12px] text-foreground/50 lowercase">
              sign in to stake, propose, and keep your wins.
            </p>
            <button
              onClick={googleSignIn}
              disabled={loading}
              className={cn(
                "w-full flex items-center justify-center gap-2 p-3 rounded-xl ring-1 ring-foreground/10 bg-foreground/[0.02] hover:bg-foreground/[0.05] transition-colors text-sm font-medium",
                loading && "opacity-50",
              )}
            >
              {loading ? <Loader2 className="size-4 animate-spin" /> : <GoogleIcon />}
              continue with google
            </button>
            <button
              onClick={() => setMode("email")}
              className="w-full flex items-center justify-center gap-2 p-3 rounded-xl ring-1 ring-foreground/10 hover:bg-foreground/[0.03] transition-colors text-sm"
            >
              <Mail className="size-4" />
              continue with email
            </button>
            <button
              onClick={() => setMode("magic")}
              className="w-full flex items-center justify-center gap-2 p-3 rounded-xl ring-1 ring-dashed ring-foreground/15 hover:bg-foreground/[0.03] transition-colors text-[12px] text-foreground/70 lowercase"
            >
              send me a magic link instead
            </button>
          </div>
        )}

        {mode === "email" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              emailAuth();
            }}
            className="space-y-3 mt-1"
          >
            <Field icon={<Mail className="size-4" />} placeholder="you@email.com" type="email" autoComplete="email" value={email} onChange={setEmail} autoFocus />
            <Field icon={<Lock className="size-4" />} placeholder="password" type="password" autoComplete={isSignUp ? "new-password" : "current-password"} value={password} onChange={setPassword} />
            {isSignUp && (
              <p className="text-[11px] text-foreground/45 lowercase -mt-1 pl-1">
                at least 8 characters.
              </p>
            )}
            <button
              type="submit"
              disabled={loading || !email || !password}
              className="w-full p-3 rounded-xl bg-foreground text-background hover:bg-foreground/90 disabled:opacity-40 transition-colors text-sm font-medium inline-flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="size-4 animate-spin" />}
              {isSignUp ? "create account" : "sign in"}
            </button>
            <div className="flex items-center justify-between text-[11px] text-foreground/50 lowercase pt-1">
              <button type="button" onClick={() => setIsSignUp((s) => !s)} className="hover:text-foreground">
                {isSignUp ? "have an account? sign in" : "new here? create one"}
              </button>
              {!isSignUp && (
                <button type="button" onClick={() => setMode("forgot")} className="hover:text-foreground">
                  forgot password
                </button>
              )}
            </div>
          </form>
        )}

        {mode === "magic" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              magicLink();
            }}
            className="space-y-3 mt-1"
          >
            <p className="text-[12px] text-foreground/50 lowercase">
              we'll email you a one-tap sign-in link.
            </p>
            <Field icon={<Mail className="size-4" />} placeholder="you@email.com" type="email" autoComplete="email" value={email} onChange={setEmail} autoFocus />
            <button
              type="submit"
              disabled={loading || !email}
              className="w-full p-3 rounded-xl bg-foreground text-background hover:bg-foreground/90 disabled:opacity-40 transition-colors text-sm font-medium inline-flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="size-4 animate-spin" />}
              send link
            </button>
          </form>
        )}

        {mode === "forgot" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              forgot();
            }}
            className="space-y-3 mt-1"
          >
            <p className="text-[12px] text-foreground/50 lowercase">
              we'll email you a link to set a new password.
            </p>
            <Field icon={<Mail className="size-4" />} placeholder="you@email.com" type="email" autoComplete="email" value={email} onChange={setEmail} autoFocus />
            <button
              type="submit"
              disabled={loading || !email}
              className="w-full p-3 rounded-xl bg-foreground text-background hover:bg-foreground/90 disabled:opacity-40 transition-colors text-sm font-medium inline-flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="size-4 animate-spin" />}
              send reset link
            </button>
          </form>
        )}

        {mode === "confirm" && (
          <div className="space-y-3 mt-1 text-center">
            <div className="flex justify-center pt-1">
              <div className="size-12 rounded-full bg-foreground/[0.04] ring-1 ring-foreground/10 flex items-center justify-center">
                <MailCheck className="size-5 text-foreground/70" />
              </div>
            </div>
            <p className="text-[13px] text-foreground/70 lowercase leading-snug">
              we sent a confirmation link to <span className="text-foreground">{email}</span>.
              click it to finish creating your account.
            </p>
            <button
              type="button"
              onClick={resendConfirm}
              disabled={loading}
              className="w-full p-2.5 rounded-xl ring-1 ring-foreground/10 hover:bg-foreground/[0.03] transition-colors text-[12px] lowercase inline-flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="size-3.5 animate-spin" />}
              resend email
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full text-[11px] text-foreground/50 hover:text-foreground lowercase py-1"
            >
              close
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Field({
  icon, placeholder, type, value, onChange, autoComplete, autoFocus,
}: {
  icon: React.ReactNode;
  placeholder: string;
  type: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
  autoFocus?: boolean;
}) {
  return (
    <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl ring-1 ring-foreground/10 focus-within:ring-foreground/40 transition-colors bg-foreground/[0.02]">
      <span className="text-foreground/40">{icon}</span>
      <input
        type={type}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="flex-1 bg-transparent outline-none text-sm placeholder:text-foreground/30"
      />
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
  );
}
