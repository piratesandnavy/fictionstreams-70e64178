import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/**
 * Subscribe to branch + stake changes for a single story and invalidate the
 * story + tallies queries on any insert/update/delete. The cron settler
 * mutates branches when it flips canon, so this fires within ~1s of
 * settlement for every open tab on this story.
 */
export function useRealtimeStory(storyId: string | undefined) {
  const qc = useQueryClient();

  useEffect(() => {
    if (!storyId) return;
    const channel = supabase
      .channel(`story:${storyId}:${Math.random().toString(36).slice(2, 8)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "branches", filter: `story_id=eq.${storyId}` },
        () => {
          qc.invalidateQueries({ queryKey: ["story", storyId] });
          qc.invalidateQueries({ queryKey: ["proposalTallies", storyId] });
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "stakes", filter: `story_id=eq.${storyId}` },
        () => {
          qc.invalidateQueries({ queryKey: ["proposalTallies", storyId] });
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "close_votes", filter: `story_id=eq.${storyId}` },
        () => {
          qc.invalidateQueries({ queryKey: ["closeVoteTally", storyId] });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [storyId, qc]);
}
