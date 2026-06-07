import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

type Tally = { branchId: string; total: number; stakers: Set<string> };

async function settleStory(storyId: string, authorId: string) {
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
    winnerBranchId = Array.from(tallies.values()).sort((a, b) => b.total - a.total)[0].branchId;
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
      .update({ closes_at: new Date(Date.now() + 3600_000).toISOString() })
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
  const { data: winnerBranch } = await supabaseAdmin
    .from("branches")
    .update({ is_canon: true, is_proposal: false, ord: nextOrd })
    .eq("id", winnerBranchId)
    .eq("story_id", storyId)
    .select("id,text")
    .maybeSingle();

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

  // Push closes_at forward (default 24h)
  const nextClose = new Date(Date.now() + 24 * 3600_000).toISOString();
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

  return { storyId, settled: true, winnerBranchId, stakers: stakes?.length ?? 0 };
}

export const Route = createFileRoute("/api/public/cron/settle-rounds")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // Server-only shared secret. Never use a VITE_-prefixed key here —
        // those are bundled into the browser and trivially extractable.
        const provided = request.headers.get("x-cron-secret");
        const expected = process.env.CRON_SECRET;
        if (!expected || !provided || provided !== expected) {
          return new Response("unauthorized", { status: 401 });
        }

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
            // Skip stories with nothing to settle; nudge closes_at forward.
            await supabaseAdmin
              .from("stories")
              .update({ closes_at: new Date(Date.now() + 3600_000).toISOString() })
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
