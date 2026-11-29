import { createFileRoute } from "@tanstack/react-router";
import { canonNotification } from "@/lib/canon-notification";

type Tally = { branchId: string; total: number; stakers: Set<string> };

async function settleStory(storyId: string, authorId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  // Aggregate pending stakes
  const { data: stakes, error: stakesErr } = await supabaseAdmin
    .from("stakes")
    .select("id,user_id,branch_id,amount")
    .eq("story_id", storyId)
    .eq("status", "pending");
  if (stakesErr) throw new Error(stakesErr.message);

  const tallies = new Map<string, Tally>();
  for (const s of stakes ?? []) {
    const t = tallies.get(s.branch_id) ?? {
      branchId: s.branch_id,
      total: 0,
      stakers: new Set<string>(),
    };
    t.total += Number(s.amount);
    t.stakers.add(s.user_id);
    tallies.set(s.branch_id, t);
  }

  let winnerBranchId: string | undefined;
  if (tallies.size > 0) {
    winnerBranchId = Array.from(tallies.values()).sort((a, b) => b.total - a.total)[0]?.branchId;
  } else {
    const { data: anyProp } = await supabaseAdmin
      .from("branches")
      .select("id")
      .eq("story_id", storyId)
      .eq("is_proposal", true)
      .order("created_at", { ascending: true })
      .limit(1);
    winnerBranchId = anyProp?.[0]?.id;
  }
  if (!winnerBranchId) {
    // Nothing to settle; just bump closes_at to avoid re-picking.
    await supabaseAdmin
      .from("stories")
      .update({ closes_at: null })
      .eq("id", storyId);
    return { storyId, settled: false };
  }

  // Determine canon ord
  const { data: existingCanon } = await supabaseAdmin
    .from("branches")
    .select("ord")
    .eq("story_id", storyId)
    .eq("is_canon", true)
    .order("ord", { ascending: false })
    .limit(1);
  const nextOrd = (existingCanon?.[0]?.ord ?? 0) + 1;

  // Flip winner to canon
  const { data: winnerBranch, error: winnerError } = await supabaseAdmin
    .from("branches")
    .update({ is_canon: true, is_proposal: false, ord: nextOrd })
    .eq("id", winnerBranchId)
    .eq("story_id", storyId)
    .select("id,text,author_id")
    .maybeSingle();
  if (winnerError) throw new Error(winnerError.message);
  if (!winnerBranch) throw new Error("winning branch not found");

  // Settle pending stakes
  const now = new Date().toISOString();
  for (const s of stakes ?? []) {
    if (s.branch_id === winnerBranchId) {
      await supabaseAdmin
        .from("stakes")
        .update({ status: "won", payout: Number(s.amount) * 2, settled_at: now })
        .eq("id", s.id);
    } else {
      await supabaseAdmin
        .from("stakes")
        .update({ status: "lost", settled_at: now })
        .eq("id", s.id);
    }
  }

  // Next round: clock only runs if proposals remain; otherwise it waits for one.
  const { data: remaining } = await supabaseAdmin
    .from("branches")
    .select("id")
    .eq("story_id", storyId)
    .eq("is_proposal", true)
    .limit(1);
  const { data: cadenceRow } = await supabaseAdmin
    .from("stories")
    .select("cadence_hours")
    .eq("id", storyId)
    .maybeSingle();
  const cadenceHours = Number(cadenceRow?.cadence_hours ?? 24) || 24;
  const nextClose =
    remaining && remaining.length > 0
      ? new Date(Date.now() + cadenceHours * 3600_000).toISOString()
      : null;
  await supabaseAdmin.from("stories").update({ closes_at: nextClose }).eq("id", storyId);

  // Notifications
  type NotifRow = {
    user_id: string;
    kind: "stake_won" | "stake_lost" | "round_settled" | "branch_canon";
    title: string;
    body?: string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    payload: any;
  };
  const notifs: NotifRow[] = [];

  const beatPreview = winnerBranch?.text?.slice(0, 120) ?? "";
  for (const [branchId, t] of tallies) {
    const won = branchId === winnerBranchId;
    for (const userId of t.stakers) {
      notifs.push({
        user_id: userId,
        kind: won ? "stake_won" : "stake_lost",
        title: won ? "your pick became canon" : "round settled",
        body: beatPreview,
        payload: { storyId, branchId: winnerBranchId },
      });
    }
  }
  // Author notification
  notifs.push({
    user_id: authorId,
    kind: "round_settled",
    title: "round settled",
    body: beatPreview,
    payload: { storyId, branchId: winnerBranchId, stakerCount: stakes?.length ?? 0 },
  });

  if (notifs.length > 0) {
    await supabaseAdmin.from("notifications").insert(notifs);
  }

  // A winning writer need not have staked or own the story. Use the shared
  // emitter so their canon notification also follows native push preferences.
  const { emitNotification } = await import("@/lib/notifications.server");
  await emitNotification(canonNotification(storyId, winnerBranch));

  return { storyId, settled: true, winnerBranchId, stakers: stakes?.length ?? 0 };
}

export const Route = createFileRoute("/api/public/cron/settle-rounds")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // Lightweight protection: require apikey header to match the publishable key.
        const apikey = request.headers.get("apikey");
        const expected = process.env['SUPABASE_PUBLISHABLE_KEY'];
        if (!apikey || !expected || apikey !== expected) {
          return new Response("unauthorized", { status: 401 });
        }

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
            results.push(await settleStory(story.id, story.author_id));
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
