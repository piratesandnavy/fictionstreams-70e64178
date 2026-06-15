import { useState } from "react";
import { Loader2, Mail } from "lucide-react";
import { lovable } from "@/integrations/lovable/index";
import { useFsUi } from "../FsUiContext";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export function StepInvite({
  signedIn,
  onAuthStarted,
  onGuest,
}: {
  signedIn: boolean;
  onAuthStarted?: () => void;
  onGuest?: () => void;
}) {
  const { openSignIn } = useFsUi();
  const [loading, setLoading] = useState(false);

  const google = async () => {
    setLoading(true);
    onAuthStarted?.();
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });
      if (result.error) {
        toast.error(
          result.error instanceof Error ? result.error.message : "couldn't sign in with google",
        );
        setLoading(false);
        return;
      }
      if (result.redirected) return;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "couldn't sign in with google");
      setLoading(false);
    }
  };

  const openEmail = () => {
    onAuthStarted?.();
    openSignIn();
  };

  const openMagic = () => {
    onAuthStarted?.();
    openSignIn();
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
          {signedIn ? "Now, create your first fiction." : "who's reading?"}
        </h2>
        {signedIn ? (
          <p className="font-serif italic text-[16px] leading-snug text-ink/65 text-balance max-w-sm mx-auto">
            A blank page is waiting. Give it a title and a first beat — readers take it from there.
          </p>
        ) : (
          <p className="text-[12px] text-ink/50 lowercase">
            sign in to stake, propose, and keep your wins.
          </p>
        )}
      </div>

      {!signedIn && (
        <div className="max-w-sm mx-auto space-y-2">
          <button
            onClick={google}
            disabled={loading}
            className={cn(
              "w-full flex items-center justify-center gap-2 p-3 rounded-xl ring-1 ring-ink/15 bg-ink/[0.02] hover:bg-ink/[0.05] transition-colors text-sm font-medium text-ink",
              loading && "opacity-50",
            )}
          >
            {loading ? <Loader2 className="size-4 animate-spin" /> : <GoogleIcon />}
            continue with google
          </button>
          <button
            onClick={openEmail}
            className="w-full flex items-center justify-center gap-2 p-3 rounded-xl ring-1 ring-ink/15 hover:bg-ink/[0.03] transition-colors text-sm text-ink"
          >
            <Mail className="size-4" />
            continue with email
          </button>
          <button
            onClick={openMagic}
            className="w-full flex items-center justify-center gap-2 p-3 rounded-xl ring-1 ring-dashed ring-ink/20 hover:bg-ink/[0.03] transition-colors text-[12px] text-ink/70 lowercase"
          >
            send me a magic link instead
          </button>

          <div className="pt-3">
            <button
              onClick={onGuest}
              className="w-full text-[12px] text-ink/55 hover:text-ink italic font-serif lowercase py-2 transition-colors"
            >
              or continue as a guest to read stories written by others →
            </button>
          </div>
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
