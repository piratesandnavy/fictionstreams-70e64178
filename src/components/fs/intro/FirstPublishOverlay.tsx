import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Check, Copy, Share2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { grantFirstPublishBonusFn } from "@/lib/wallet.functions";
import { confirmedPublishBonus } from "@/lib/publish-bonus";
import { toast } from "sonner";
import { shareInviteLink, ROLE_LABEL } from "@/lib/invite-link";
import type { CollabRole } from "@/lib/collaborators.functions";

export type PublishedStoryInfo = {
  title: string;
  coverUrl?: string | null;
  openingBeat?: string;
  cadenceLabel?: string;
  handle?: string | null;
};

/**
 * Publish-celebration overlay. Shown after every story publish, with
 * a one-time +stars bonus on the user's very first publish.
 */
export function PublishCelebrationOverlay({
  newStoryId,
  story,
  onDismiss,
  inviteLinks = [],
}: {
  newStoryId: string;
  inviteLinks?: { token: string; role: CollabRole; label: string }[];
  story?: PublishedStoryInfo;
  onDismiss: () => void;
}) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const grant = useServerFn(grantFirstPublishBonusFn);

  const [bonus, setBonus] = useState<{ amount: number; granted: boolean } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    grant()
      .then((res) => {
        if (!alive) return;
        setBonus({ amount: res.amount, granted: res.granted });
        if (res.granted) qc.invalidateQueries({ queryKey: ["wallet"] });
      })
      .catch(() => {
        if (!alive) return;
        setBonus({ amount: 0, granted: false });
      });
    return () => {
      alive = false;
    };
  }, [grant, qc]);

  const storyUrl =
    typeof window !== "undefined" ? `${window.location.origin}/s/${newStoryId}/read` : `/s/${newStoryId}/read`;

  // Navigate without dismissing first: dismissing re-renders the reset /create
  // form before the reader loads. Leaving the route unmounts the overlay.
  const goToStory = () => {
    void navigate({ to: "/s/$storyId/read", params: { storyId: newStoryId } });
  };
  const explore = () => {
    void navigate({ to: "/" });
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(storyUrl);
      setCopied(true);
      toast.success("story link copied — send it to your first writers.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("couldn't copy the link");
    }
  };

  const shareToX = () => {
    const text = encodeURIComponent(
      `I just launched "${story?.title ?? "a new story"}" on fiction streams. write the next drop or vote on where it goes:`,
    );
    window.open(`https://twitter.com/intent/tweet?text=${text}&url=${encodeURIComponent(storyUrl)}`, "_blank", "noopener");
  };

  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const sendInvite = async (token: string) => {
    const r = await shareInviteLink(token, story?.title);
    if (r === "failed") return toast.error("couldn't copy the invite link");
    if (r === "copied") {
      setCopiedToken(token);
      toast.success("invite link copied");
      setTimeout(() => setCopiedToken(null), 2000);
    }
  };

  const bonusAmount = confirmedPublishBonus(bonus);
  const hook = story?.openingBeat?.trim();

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[70] h-dvh animate-in fade-in duration-300 flex flex-col overflow-hidden bg-background text-foreground">
      <button
        onClick={goToStory}
        className="absolute top-[max(env(safe-area-inset-top),12px)] right-3 size-8 rounded-full hover:bg-foreground/5 flex items-center justify-center text-foreground/40 hover:text-foreground/80 transition-colors z-10"
        aria-label="close"
      >
        <X className="size-4" />
      </button>

      <div className="flex-1 min-h-0 flex items-center justify-center px-5 py-6 pb-[max(env(safe-area-inset-bottom),24px)] sm:px-6 sm:py-10 overflow-y-auto">
        <div className="w-full max-w-md text-center space-y-4 sm:space-y-6 animate-in fade-in duration-500">
          {/* animated star cluster */}
          <div className="relative h-12 sm:h-20 flex items-center justify-center gap-2 sm:gap-3">
            <StarGlyph delay={0} size="text-3xl sm:text-4xl" />
            <StarGlyph delay={120} size="text-4xl sm:text-5xl" />
            <StarGlyph delay={240} size="text-3xl sm:text-4xl" />
          </div>

          <div className="space-y-2 sm:space-y-3">
            <h2 className="font-serif text-[32px] sm:text-[36px] leading-[1.05] text-foreground text-balance lowercase">
              your fiction is live.
            </h2>
            <p className="font-serif italic text-[14px] sm:text-[15px] text-foreground/60 text-balance max-w-sm mx-auto">
              readers & writers are arriving for drop 1.
            </p>
          </div>

          {/* story artifact card */}
          {story?.title && (
            <div className="flex items-center gap-3 text-left rounded-xl border border-foreground/10 bg-foreground/[0.03] p-3 sm:gap-4 sm:p-4">
              {story.coverUrl ? (
                <img
                  src={story.coverUrl}
                  alt=""
                  className="w-14 h-[72px] rounded-lg object-cover shrink-0 border border-foreground/10"
                />
              ) : (
                <div className="w-14 h-[72px] rounded-lg shrink-0 border border-foreground/10 bg-foreground/[0.06] flex items-center justify-center font-serif text-xl text-foreground/40">
                  ★
                </div>
              )}
              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-serif text-[17px] leading-tight text-foreground truncate">
                  {story.title}
                </p>
                <p className="text-[9px] tracking-[0.14em] uppercase text-foreground/45">
                  stewarded by {story.handle ?? "@you"}
                  {story.cadenceLabel ? ` · ${story.cadenceLabel}` : ""}
                </p>
                {hook && (
                  <p className="font-serif italic text-[11px] leading-snug text-foreground/55 line-clamp-2">
                    “{hook}”
                  </p>
                )}
              </div>
            </div>
          )}

          {/* steward reward card */}
          {bonusAmount !== null && (
          <div className="rounded-xl border border-foreground/10 bg-foreground/[0.03] p-3 sm:p-4 text-left space-y-1">
            <p className="text-[10px] tracking-[0.14em] uppercase text-foreground/70">
              ★ +{bonusAmount} steward genesis bonus
            </p>
            <p className="text-[11px] leading-snug text-foreground/55 lowercase">
              as steward, you earn royalties on conviction staked across future canon rounds.
            </p>
          </div>
          )}

          {inviteLinks.length > 0 && (
            <div className="rounded-xl border border-foreground/10 bg-foreground/[0.03] p-3 text-left space-y-2">
              <p className="text-[10px] tracking-[0.14em] uppercase text-foreground/70">invite your co-writers</p>
              <ul className="space-y-1.5 max-h-32 overflow-y-auto">
                {inviteLinks.map((l) => (
                  <li key={l.token} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                    <span className="min-w-0 truncate text-[11px] lowercase text-foreground/70">
                      {l.label} · {ROLE_LABEL[l.role]}
                    </span>
                    <button
                      onClick={() => sendInvite(l.token)}
                      className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-foreground text-background text-[10px] lowercase"
                    >
                      {copiedToken === l.token ? <Check className="size-3" /> : <Share2 className="size-3" />}
                      {copiedToken === l.token ? "copied" : "send invite link"}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* actions */}
          <div className="flex flex-col items-center gap-2">
            <button
              onClick={goToStory}
              className="w-full max-w-xs px-6 py-2.5 text-[11px] tracking-[0.22em] uppercase border border-foreground bg-foreground text-background hover:opacity-90 transition-opacity rounded-full"
            >
              open your story →
            </button>

            <div className="flex items-center justify-center gap-2">
              <button
                onClick={copyLink}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[9px] tracking-[0.14em] uppercase border border-foreground/20 hover:border-foreground/50 text-foreground/70 hover:text-foreground transition-colors rounded-full"
              >
                {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
                {copied ? "copied" : "copy story link"}
              </button>
              <button
                onClick={shareToX}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[9px] tracking-[0.14em] uppercase border border-foreground/20 hover:border-foreground/50 text-foreground/70 hover:text-foreground transition-colors rounded-full"
              >
                <Share2 className="size-3" />
                share
              </button>
            </div>

            <button
              onClick={explore}
              className="text-[11px] text-foreground/45 hover:text-foreground/80 italic transition-colors lowercase"
            >
              or explore other stories to stake
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Back-compat export name used elsewhere in the codebase.
export const FirstPublishOverlay = PublishCelebrationOverlay;

function StarGlyph({ delay, size }: { delay: number; size: string }) {
  return (
    <span
      className={cn("text-foreground font-serif inline-block", size)}
      style={{
        animation: "fs-star-in 700ms cubic-bezier(0.22,1,0.36,1) both",
        animationDelay: `${delay}ms`,
      }}
      aria-hidden
    >
      ★
      <style>{`
        @keyframes fs-star-in {
          0%   { opacity: 0; transform: translateY(14px) scale(0.6) rotate(-12deg); }
          60%  { opacity: 1; transform: translateY(-4px) scale(1.05) rotate(2deg); }
          100% { opacity: 1; transform: translateY(0) scale(1) rotate(0); }
        }
      `}</style>
    </span>
  );
}
