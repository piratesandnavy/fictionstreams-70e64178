import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { grantFirstPublishBonusFn, FIRST_PUBLISH_REWARD } from "@/lib/wallet.functions";
import { stories as mockStories } from "@/lib/mock-stories";

/**
 * Publish-celebration overlay. Shown after every story publish, with
 * a one-time +stars bonus on the user's very first publish.
 */
export function PublishCelebrationOverlay({
  newStoryId,
  onDismiss,
}: {
  newStoryId: string;
  onDismiss: () => void;
}) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const grant = useServerFn(grantFirstPublishBonusFn);

  const [bonus, setBonus] = useState<{ amount: number; granted: boolean } | null>(null);
  const [phase, setPhase] = useState<"intro" | "claimed">("intro");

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

  const featured = useMemo(() => {
    const now = Date.now();
    const open = mockStories.filter(
      (s) => !s.archived && s.id !== newStoryId && s.closesAt && new Date(s.closesAt).getTime() > now,
    );
    const sorted = open.sort((a, b) => {
      const da = a.closesAt ? new Date(a.closesAt).getTime() - now : Infinity;
      const db = b.closesAt ? new Date(b.closesAt).getTime() - now : Infinity;
      return da - db;
    });
    return sorted[0] ?? mockStories.find((s) => s.id !== newStoryId) ?? null;
  }, [newStoryId]);

  const close = () => onDismiss();
  const claim = () => setPhase("claimed");
  const spend = () => {
    onDismiss();
    if (featured) navigate({ to: "/s/$storyId", params: { storyId: featured.id } });
    else navigate({ to: "/" });
  };
  const readMine = () => {
    onDismiss();
    navigate({ to: "/s/$storyId", params: { storyId: newStoryId } });
  };

  const showBonus = bonus?.granted === true && bonus.amount > 0;

  return (
    <div
      className="fixed inset-0 z-[70] animate-in fade-in duration-300 flex flex-col bg-background text-foreground"
    >
      <button
        onClick={close}
        className="absolute top-4 right-4 size-9 rounded-full hover:bg-foreground/5 flex items-center justify-center text-foreground/40 hover:text-foreground/80 transition-colors z-10"
        aria-label="close"
      >
        <X className="size-4" />
      </button>

      <div className="flex-1 flex items-center justify-center px-6 py-12 overflow-y-auto">
        <div className="w-full max-w-md text-center space-y-10 animate-in fade-in duration-500">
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
              readers are arriving. shape other stories — write thousands with others.
            </p>
          </div>

          <div className="flex flex-col items-center gap-3 pt-2">
            {showBonus && phase === "intro" && (
              <button
                onClick={claim}
                className="px-6 py-2.5 text-[11px] tracking-[0.22em] uppercase border border-foreground hover:bg-foreground hover:text-background transition-colors rounded-full"
              >
                claim your {bonus!.amount} ★
              </button>
            )}

            {(phase === "claimed" || !showBonus) && (
              <>
                {showBonus && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-foreground/[0.05] text-[11px] text-foreground/70 lowercase animate-in fade-in slide-in-from-bottom-1 duration-300">
                    +{bonus!.amount} ★ in your wallet
                  </div>
                )}
                <button
                  onClick={spend}
                  className="px-6 py-2.5 text-[11px] tracking-[0.22em] uppercase border border-foreground bg-foreground text-background hover:opacity-90 transition-opacity rounded-full"
                >
                  spend them on a story
                </button>
              </>
            )}

            <button
              onClick={readMine}
              className="text-[11px] text-foreground/45 hover:text-foreground/80 italic transition-colors lowercase mt-1"
            >
              read my new story instead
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
