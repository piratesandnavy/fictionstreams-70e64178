import { Link } from "@tanstack/react-router";
import { ArrowUpRight, BookOpen, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CanonicalBranch } from "./CanonicalBranch";
import type { Branch } from "@/lib/mock-story";
import type { Highlight } from "@/lib/reader.functions";
import type { ComponentProps } from "react";
import type { ReaderDropVisual } from "./VisualFrame";

export function StoryJacketDrops({ drops, storyId, highlights, onRemoveHighlight, visuals }: {
  drops: Branch[];
  storyId: string;
  highlights: Highlight[];
  onRemoveHighlight: (id: string) => void;
  visuals: ComponentProps<typeof ReaderDropVisual>["visuals"];
}) {
  const first = drops[0];
  const latest = drops[drops.length - 1];
  if (!first || !latest) return null;
  const words = drops.reduce((sum, drop) => sum + drop.text.trim().split(/\s+/).filter(Boolean).length, 0);
  const minutes = Math.max(1, Math.ceil(words / 200));
  const renderDrop = (drop: Branch) => (
    <CanonicalBranch
      branch={{ ...drop, weight: "mid" }}
      storyId={storyId}
      highlights={highlights.filter((highlight) => highlight.branchId === drop.id)}
      onRemoveHighlight={onRemoveHighlight}
      visuals={visuals.filter((visual) => visual.branchId === drop.id)}
    />
  );
  return (
    <div className="mx-auto max-w-[640px] space-y-8">
      <section aria-label="First drop" className="space-y-4">
        <p className="text-[11px] uppercase text-muted-foreground">Drop 1 · The beginning</p>
        {renderDrop(first)}
      </section>
      <div className="py-3 text-center">
        <div className="flex items-center gap-5" aria-hidden="true">
          <div className="h-px flex-1 bg-border" />
          <MoreHorizontal className="size-6 text-muted-foreground" />
          <div className="h-px flex-1 bg-border" />
        </div>
        <p className="mt-3 text-xs text-muted-foreground tabular-nums">
          {drops.length} {drops.length === 1 ? "drop" : "drops"} · ~{minutes} min read
        </p>
        <Button asChild variant="ghost" className="mt-2 text-sm">
          <Link to="/s/$storyId/read" params={{ storyId }}>
            <BookOpen /> Read from beginning <ArrowUpRight />
          </Link>
        </Button>
      </div>
      {latest.id !== first.id && (
        <section aria-label="Latest drop" className="space-y-4">
          <p className="flex items-center gap-2 text-[11px] uppercase text-muted-foreground">
            <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
            Drop {drops.length} · Latest drop
          </p>
          {renderDrop(latest)}
        </section>
      )}
    </div>
  );
}