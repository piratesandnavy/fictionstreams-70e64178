import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Lock } from "lucide-react";

export const Route = createFileRoute("/reset-password")({
  component: ResetPasswordPage,
  head: () => ({
    meta: [
      { title: "Reset password · fictionstreams" },
      { name: "description", content: "Choose a new password for your fictionstreams account." },
      { property: "og:title", content: "Reset password · fictionstreams" },
      { property: "og:description", content: "Choose a new password for your fictionstreams account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let resolved = false;

    // Supabase parses the recovery hash asynchronously. Subscribe to auth
    // state and resolve on PASSWORD_RECOVERY or any existing session.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (cancelled) return;
      if (event === "PASSWORD_RECOVERY" || session) {
        resolved = true;
        setReady(true);
      }
    });

    // Also check the current session in case the listener missed the initial event.
    supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      if (data.session) {
        resolved = true;
        setReady(true);
      }
    });

    // Only declare the link invalid if nothing resolved within a short window.
    const timer = window.setTimeout(() => {
      if (cancelled || resolved) return;
      setInvalid(true);
      setReady(true);
      toast.error("this reset link is no longer valid. request a new one.");
    }, 1500);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      toast.error("password needs at least 8 characters");
      return;
    }
    if (password !== confirm) {
      toast.error("passwords don't match");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("password updated. you're signed in.");
    navigate({ to: "/" });
  };

  const disabled = !ready || invalid;

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 p-6 rounded-2xl ring-1 ring-foreground/10 bg-background">
        <div>
          <h1 className="font-serif text-2xl lowercase">set a new password</h1>
          <p className="text-[12px] text-foreground/50 lowercase mt-1">
            at least 8 characters. you'll stay signed in on this device.
          </p>
        </div>
        <Field icon={<Lock className="size-4" />} placeholder="new password" value={password} onChange={setPassword} autoFocus disabled={disabled} />
        <Field icon={<Lock className="size-4" />} placeholder="confirm password" value={confirm} onChange={setConfirm} disabled={disabled} />
        <button
          type="submit"
          disabled={loading || disabled || !password || !confirm}
          className="w-full p-3 rounded-xl bg-foreground text-background hover:bg-foreground/90 disabled:opacity-40 transition-colors text-sm font-medium inline-flex items-center justify-center gap-2"
        >
          {loading && <Loader2 className="size-4 animate-spin" />}
          update password
        </button>
      </form>
    </div>
  );
}

function Field({
  icon, placeholder, value, onChange, autoFocus, disabled,
}: {
  icon: React.ReactNode;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  autoFocus?: boolean;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl ring-1 ring-foreground/10 focus-within:ring-foreground/40 transition-colors bg-foreground/[0.02]">
      <span className="text-foreground/40">{icon}</span>
      <input
        type="password"
        autoFocus={autoFocus}
        disabled={disabled}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="flex-1 bg-transparent outline-none text-sm placeholder:text-foreground/30 disabled:opacity-50"
      />
    </div>
  );
}
