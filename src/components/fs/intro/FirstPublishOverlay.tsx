import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Check, Copy, Share2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { grantFirstPublishBonusFn, FIRST_PUBLISH_REWARD } from "@/lib/wallet.functions";
import { toast } from "sonner";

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
}: {
  newStoryId: string;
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
        setBonus({ amount: res.granted ? res.amount : FIRST_PUBLISH_REWARD, granted: res.granted });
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
    typeof window !== "undefined" ? `${window.location.origin}/s/${newStoryId}` : `/s/${newStoryId}`;

  const close = () => onDismiss();
  const goToStory = () => {
    onDismiss();
    navigate({ to: "/s/$storyId", params: { storyId: newStoryId } });
  };
  const explore = () => {
    onDismiss();
    navigate({ to: "/" });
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
      `I just launched "${story?.title ?? "a new story"}" on fiction streams. write the next beat or vote on where it goes:`,
    );
    window.open(`https://twitter.com/intent/tweet?text=${text}&url=${encodeURIComponent(storyUrl)}`, "_blank", "noopener");
  };

  const showBonus = bonus?.granted === true && bonus.amount > 0;
  const hook = story?.openingBeat?.trim();

  return (
    <div className="fixed inset-0 z-[70] animate-in fade-in duration-300 flex flex-col bg-background text-foreground">
      <button
        onClick={close}
        className="absolute top-4 right-4 size-9 rounded-full hover:bg-foreground/5 flex items-center justify-center text-foreground/40 hover:text-foreground/80 transition-colors z-10"
        aria-label="close"
      >
        <X className="size-4" />
      </button>

      <div className="flex-1 flex items-center justify-center px-6 py-12 overflow-y-auto">
        <div className="w-full max-w-md text-center space-y-8 animate-in fade-in duration-500">
          {/* animated star cluster */}
          <div className="relative h-24 flex items-end justify-center gap-3">
            <StarGlyph delay={0} size="text-4xl" />
            <StarGlyph delay={120} size="text-5xl" />
            <StarGlyph delay={240} size="text-4xl" />
          </div>

          <div className="space-y-3">
            <h2 className="font-serif text-[36px] leading-[1.05] text-foreground text-balance lowercase">
              your fiction is live.
            </h2>
            <p className="font-serif italic text-[15px] text-foreground/60 text-balance max-w-sm mx-auto">
              readers & writers are arriving to epoch 1.
            </p>
          </div>

          {/* story artifact card */}
          {story?.title && (
            <div className="flex items-stretch gap-4 text-left rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-4">
              {story.coverUrl ? (
                <img
                  src={story.coverUrl}
                  alt=""
                  className="w-16 h-20 rounded-lg object-cover shrink-0 border border-foreground/10"
                />
              ) : (
                <div className="w-16 h-20 rounded-lg shrink-0 border border-foreground/10 bg-foreground/[0.06] flex items-center justify-center font-serif text-xl text-foreground/40">
                  ★
                </div>
              )}
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="font-serif text-[17px] leading-tight lowercase text-foreground truncate">
                  {story.title}
                </p>
                <p className="text-[10px] tracking-[0.18em] uppercase text-foreground/45">
                  stewarded by {story.handle ?? "@you"}
                  {story.cadenceLabel ? ` · ${story.cadenceLabel}` : ""}
                </p>
                {hook && (
                  <p className="font-serif italic text-[12px] leading-snug text-foreground/55 line-clamp-2">
                    “{hook}”
                  </p>
                )}
              </div>
            </div>
          )}

          {/* steward reward card */}
          <div className="rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-4 text-left space-y-1.5">
            <p className="text-[11px] tracking-[0.18em] uppercase text-foreground/70">
              ★ {showBonus ? `+${bonus!.amount}` : `+${FIRST_PUBLISH_REWARD}`} steward genesis bonus
            </p>
            <p className="text-[12px] leading-snug text-foreground/55 lowercase">
              as steward, you earn royalties on conviction staked across future canon rounds.
            </p>
          </div>

          {/* actions */}
          <div className="flex flex-col items-center gap-3 pt-1">
            <button
              onClick={goToStory}
              className="w-full max-w-xs px-6 py-3 text-[11px] tracking-[0.22em] uppercase border border-foreground bg-foreground text-background hover:opacity-90 transition-opacity rounded-full"
            >
              open your story →
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={copyLink}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-[10px] tracking-[0.18em] uppercase border border-foreground/20 hover:border-foreground/50 text-foreground/70 hover:text-foreground transition-colors rounded-full"
              >
                {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
                {copied ? "copied" : "copy story link"}
              </button>
              <button
                onClick={shareToX}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-[10px] tracking-[0.18em] uppercase border border-foreground/20 hover:border-foreground/50 text-foreground/70 hover:text-foreground transition-colors rounded-full"
              >
                <Share2 className="size-3" />
                share
              </button>
            </div>

            <button
              onClick={explore}
              className="text-[11px] text-foreground/45 hover:text-foreground/80 italic transition-colors lowercase mt-1"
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
