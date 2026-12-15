import { createFileRoute } from "@tanstack/react-router";


export const Route = createFileRoute("/api/public/cron/settle-rounds")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // Settlement moves stars, so only the scheduler's private secret may trigger it.
        const { authenticateCronRequest } = await import("@/integrations/supabase/cron-auth");
        const denied = await authenticateCronRequest(request);
        if (denied) return denied;

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        const nowIso = new Date().toISOString();
        const { data: due, error } = await supabaseAdmin
          .from("stories")
          .select("id,author_id,closes_at")
          .lt("closes_at", nowIso)
          .limit(50);
        if (error) {
          return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }

        const results: unknown[] = [];
        for (const story of due ?? []) {
          // Only settle if at least one pending proposal exists
          const { data: prop } = await supabaseAdmin
            .from("branches")
            .select("id")
            .eq("story_id", story.id)
            .eq("is_proposal", true)
            .limit(1);
          if (!prop || prop.length === 0) {
            // Idle: pause the clock. It restarts when the next proposal lands.
            await supabaseAdmin
              .from("stories")
              .update({ closes_at: null })
              .eq("id", story.id);
            continue;
          }
          try {
            const { settleVoteRound } = await import("@/lib/round-settlement.server");
            results.push(await settleVoteRound(story.id));
          } catch (e) {
            results.push({ storyId: story.id, error: (e as Error).message });
          }
        }

        return new Response(
          JSON.stringify({ ok: true, processed: results.length, results }),
          { headers: { "Content-Type": "application/json" } },
        );
      },
    },
  },
});
