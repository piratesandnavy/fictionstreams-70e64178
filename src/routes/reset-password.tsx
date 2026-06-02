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

  useEffect(() => {
    // Supabase auto-detects the recovery session from the URL hash and signs
    // the user in temporarily so they can call updateUser({ password }).
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        toast.error("this reset link is no longer valid. request a new one.");
      }
      setReady(true);
    });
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

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 p-6 rounded-2xl ring-1 ring-foreground/10 bg-background">
        <div>
          <h1 className="font-serif text-2xl lowercase">set a new password</h1>
          <p className="text-[12px] text-foreground/50 lowercase mt-1">
            at least 8 characters. you'll stay signed in on this device.
          </p>
        </div>
        <Field icon={<Lock className="size-4" />} placeholder="new password" value={password} onChange={setPassword} autoFocus disabled={!ready} />
        <Field icon={<Lock className="size-4" />} placeholder="confirm password" value={confirm} onChange={setConfirm} disabled={!ready} />
        <button
          type="submit"
          disabled={loading || !ready || !password || !confirm}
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
