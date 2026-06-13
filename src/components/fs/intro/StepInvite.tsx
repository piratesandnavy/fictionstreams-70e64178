import { useState } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useFsUi } from "../FsUiContext";
import { toast } from "sonner";

export function StepInvite({
  signedIn,
  onAuthStarted,
}: {
  signedIn: boolean;
  onAuthStarted?: () => void;
}) {
  const { openSignIn } = useFsUi();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState<"google" | "magic" | null>(null);
  const [sent, setSent] = useState(false);

  const google = async () => {
    setBusy("google");
    onAuthStarted?.();
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });
      if (result.error) {
        toast.error(
          result.error instanceof Error ? result.error.message : "couldn't sign in with google",
        );
        setBusy(null);
        return;
      }
      if (result.redirected) return;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "couldn't sign in with google");
      setBusy(null);
    }
  };

  const magic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setBusy("magic");
    onAuthStarted?.();
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: `${window.location.origin}/` },
      });
      if (error) throw error;
      setSent(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "couldn't send link");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-9 animate-in fade-in duration-500 text-center">
      <div className="flex items-center justify-center">
        <svg
          viewBox="0 0 160 120"
          className="w-32 h-24 text-ink"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M20 30 L 80 24 L 80 100 L 20 106 Z" />
          <path d="M140 30 L 80 24 L 80 100 L 140 106 Z" />
          <path d="M80 24 L 80 100" strokeWidth="0.8" />
          <path d="M30 48 L 70 44 M 30 58 L 70 54 M 30 68 L 60 64" strokeWidth="0.6" />
          <path d="M90 44 L 130 48 M 90 54 L 130 58" strokeWidth="0.6" />
        </svg>
      </div>

      <div className="space-y-4">
        <h2 className="font-serif text-[40px] leading-[1.05] text-ink text-balance">
          Now, create your first fiction.
        </h2>
        {signedIn ? (
          <p className="font-serif italic text-[16px] leading-snug text-ink/65 text-balance max-w-sm mx-auto">
            A blank page is waiting. Give it a title and a first beat — readers take it from there.
          </p>
        ) : (
          <p className="font-serif italic text-[15px] leading-snug text-ink/60 text-balance max-w-sm mx-auto">
            Sign in to begin — it takes a minute.
          </p>
        )}
      </div>

      {!signedIn && !sent && (
        <div className="max-w-sm mx-auto space-y-5 text-left">
          <button
            type="button"
            onClick={google}
            disabled={!!busy}
            className="w-full flex items-center justify-center gap-2.5 py-3 border-b border-ink/20 hover:border-ink/60 transition-colors text-[12px] tracking-[0.18em] uppercase text-ink/80 hover:text-ink disabled:opacity-50"
          >
            {busy === "google" ? <Loader2 className="size-3.5 animate-spin" /> : <GoogleIcon />}
            continue with google
          </button>

          <div className="flex items-center gap-3 text-[10px] tracking-[0.28em] uppercase text-ink/35">
            <span className="flex-1 h-px bg-ink/15" />
            or
            <span className="flex-1 h-px bg-ink/15" />
          </div>

          <form onSubmit={magic} className="space-y-2">
            <div className="flex items-end gap-3 border-b border-ink/20 focus-within:border-ink/60 transition-colors py-2">
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="you@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="flex-1 bg-transparent outline-none text-[14px] text-ink placeholder:text-ink/30"
              />
              <button
                type="submit"
                disabled={!email || !!busy}
                className="text-[11px] tracking-[0.18em] uppercase text-ink/70 hover:text-ink italic font-serif disabled:opacity-40 inline-flex items-center gap-1.5"
              >
                {busy === "magic" && <Loader2 className="size-3 animate-spin" />}
                send link
              </button>
            </div>
            <p className="text-[10px] text-ink/35 italic font-serif">
              we'll email a one-tap sign-in link.
            </p>
          </form>

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={openSignIn}
              className="text-[10px] tracking-[0.24em] uppercase text-ink/40 hover:text-ink/80 transition-colors"
            >
              more options
            </button>
          </div>
        </div>
      )}

      {!signedIn && sent && (
        <div className="max-w-sm mx-auto pt-2">
          <p className="font-serif italic text-[15px] text-ink/70 text-balance">
            Check your inbox — open the link and we'll bring you to your first story.
          </p>
        </div>
      )}
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}
