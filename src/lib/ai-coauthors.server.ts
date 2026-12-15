import { z } from "zod";
import { CANON_QUORUM } from "./quorum";
import { DROP_LIMIT } from "./cliffhangers";
import { castLine, normalizeCast } from "./cast";
import {
  buildResidentDropPrompt,
  PERSONA_KEYS,
  PERSONAS,
  proposalDue,
  votesDue,
  type PersonaKey,
} from "./ai-coauthors";

type Admin = (typeof import("@/integrations/supabase/client.server"))["supabaseAdmin"];
const MAX_STORIES = 40;
const MAX_PROPOSALS_PER_RUN = 1;

async function ensurePersonas(admin: Admin): Promise<Record<PersonaKey, string>> {
  const { data: rows } = await admin.from("ai_residents").select("user_id,persona");
  const ids = Object.fromEntries((rows ?? []).map((r) => [r.persona, r.user_id])) as Partial<
    Record<PersonaKey, string>
  >;
  for (const key of PERSONA_KEYS) {
    if (ids[key]) continue;
    const p = PERSONAS[key];
    let userId: string | undefined;
    const created = await admin.auth.admin.createUser({
      email: p.email,
      email_confirm: true,
      password: crypto.randomUUID() + crypto.randomUUID(),
      user_metadata: { ai_resident: true, handle: p.handle },
    });
    userId = created.data.user?.id;
    if (!userId) {
      const { data: list } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
      userId = list?.users.find((u) => u.email === p.email)?.id;
    }
    if (!userId) throw new Error(`Could not create persona ${key}`);
    ids[key] = userId;
  }
  // Keep every resident's public identity aligned with the curated roster, including existing accounts.
  for (const key of PERSONA_KEYS) {
    const p = PERSONAS[key];
    const userId = ids[key];
    if (!userId) throw new Error(`Could not create persona ${key}`);
    const { error: profErr } = await admin
      .from("profiles")
      .upsert({ id: userId, handle: `@${p.handle}`, hue: p.hue, bio: p.bio });
    if (profErr) throw new Error(profErr.message);
    await admin.from("ai_residents").upsert({ user_id: userId, persona: key });
  }
  return ids as Record<PersonaKey, string>;
}

async function generateDrop(
  persona: PersonaKey,
  ctx: {
    title: string;
    tagline: string;
    tags: string[];
    cast: unknown;
    genesisHook: string | null;
    canon: string[];
    rivals: string[];
  },
) {
  const { generateResponse } = await import("@lovable.dev/ai-gateway");
  const prompt = buildResidentDropPrompt(persona, {
    title: ctx.title,
    tagline: ctx.tagline,
    genres: ctx.tags,
    cast: castLine(normalizeCast(ctx.cast)),
    genesisHook: ctx.genesisHook,
    canon: ctx.canon,
    rivals: ctx.rivals,
  });
  const response = await generateResponse({
    model: "openai/gpt-6.1-sol",
    instructions: prompt.instructions,
    input: prompt.input,
    text: {
      format: {
        type: "json_schema",
        name: "next_drop",
        strict: true,
        schema: {
          type: "object",
          additionalProperties: false,
          required: ["drop"],
          properties: { drop: { type: "string" } },
        },
      },
    },
  });
  const output = response.output
    .flatMap((item) =>
      item.type === "message"
        ? item.content.flatMap((part) => (part.type === "output_text" ? [part.text] : []))
        : [],
    )
    .join("");
  const drop = z.object({ drop: z.string().trim().min(10) }).parse(JSON.parse(output)).drop;
  return drop.length > DROP_LIMIT ? drop.slice(0, DROP_LIMIT - 1).trimEnd() + "…" : drop;
}

async function pause(admin: Admin, reason: string) {
  await admin
    .from("ai_coauthor_state")
    .update({ paused_reason: reason, paused_at: new Date().toISOString() })
    .eq("id", "main");
}

export async function runAiCoauthors() {
  const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
  const { data: leased, error: leaseErr } = await admin.rpc("acquire_ai_coauthor_lease", {
    p_seconds: 110,
  });
  if (leaseErr) throw new Error(leaseErr.message);
  if (!leased) return { ok: true, skipped: "locked-or-paused" };
  const report = { votes: 0, proposals: 0, errors: [] as string[] };
  try {
    const aiIds = await ensurePersonas(admin);
    const now = Date.now();
    const { data: stories } = await admin
      .from("stories")
      .select("id,title,tagline,tags,story_cast,cadence_hours,closes_at,status,archived_at")
      .is("archived_at", null)
      .neq("status", "ended")
      .order("updated_at", { ascending: false })
      .limit(MAX_STORIES);

    for (const story of stories ?? []) {
      const [{ data: canon }, { data: opening }] = await Promise.all([
        admin
          .from("branches")
          .select("id,text,ord")
          .eq("story_id", story.id)
          .eq("is_canon", true)
          .order("ord", { ascending: false })
          .limit(3),
        admin
          .from("branches")
          .select("id,text")
          .eq("story_id", story.id)
          .eq("is_canon", true)
          .order("ord", { ascending: true })
          .limit(1)
          .maybeSingle(),
      ]);
      if (!canon?.length) continue;
      const roundKey = canon[0].id;
      const cadence = Number(story.cadence_hours);
      const { data: props } = await admin
        .from("branches")
        .select("id,author_id,text")
        .eq("story_id", story.id)
        .eq("is_proposal", true)
        .eq("is_canon", false);
      const proposals = (props ?? []).map((b) => ({ id: b.id, authorId: b.author_id }));

      // Votes: pure DB writes, no AI call.
      if (story.closes_at && proposals.length) {
        const { data: votes } = await admin
          .from("story_votes")
          .select("user_id,branch_id")
          .eq("story_id", story.id)
          .eq("round_key", roundKey);
        const due = votesDue({
          cadenceHours: cadence,
          closesAt: Date.parse(story.closes_at),
          now,
          quorum: CANON_QUORUM,
          proposals,
          votes: (votes ?? []).map((v) => ({ userId: v.user_id, branchId: v.branch_id })),
          aiUserIds: aiIds,
        });
        for (const v of due) {
          const { data: ok } = await admin.rpc("ai_resident_vote", {
            p_user_id: aiIds[v.persona],
            p_story_id: story.id,
            p_branch_id: v.branchId,
          });
          if (ok) {
            report.votes++;
            await admin.from("ai_coauthor_actions").upsert({
              story_id: story.id,
              round_key: roundKey,
              persona: v.persona,
              kind: "vote",
              branch_id: v.branchId,
            });
          }
        }
      }

      // Proposals: capped per run, proportional to cadence.
      if (report.proposals >= MAX_PROPOSALS_PER_RUN) continue;
      await admin
        .from("ai_coauthor_rounds")
        .upsert(
          { story_id: story.id, round_key: roundKey },
          { onConflict: "story_id,round_key", ignoreDuplicates: true },
        );
      const [{ data: round }, { data: acts }] = await Promise.all([
        admin
          .from("ai_coauthor_rounds")
          .select("first_seen_at")
          .eq("story_id", story.id)
          .eq("round_key", roundKey)
          .single(),
        admin
          .from("ai_coauthor_actions")
          .select("persona")
          .eq("story_id", story.id)
          .eq("round_key", roundKey)
          .eq("kind", "proposal"),
      ]);
      if (!round) continue;
      const aiProposed = [
        ...new Set([
          ...(acts ?? []).map((a) => a.persona as PersonaKey),
          ...PERSONA_KEYS.filter((k) => proposals.some((p) => p.authorId === aiIds[k])),
        ]),
      ];
      const persona = proposalDue({
        cadenceHours: cadence,
        firstSeenAt: Date.parse(round.first_seen_at),
        now,
        proposals,
        aiUserIds: aiIds,
        aiProposed,
      });
      if (!persona) continue;
      // Claim the action first so a retry can never double-post.
      const { error: claimErr } = await admin
        .from("ai_coauthor_actions")
        .insert({ story_id: story.id, round_key: roundKey, persona, kind: "proposal" });
      if (claimErr) continue;
      report.proposals++;
      try {
        const text = await generateDrop(persona, {
          title: story.title,
          tagline: story.tagline,
          tags: story.tags,
          cast: story.story_cast,
          genesisHook: opening && !canon.some((c) => c.id === opening.id) ? opening.text : null,
          canon: [...canon].reverse().map((c) => c.text),
          rivals: (props ?? []).map((b) => b.text),
        });
        const id = `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const { error: insErr } = await admin.from("branches").insert({
          id,
          story_id: story.id,
          parent_branch_id: roundKey,
          text,
          author_id: aiIds[persona],
          weight: "mid",
          is_proposal: true,
          is_canon: false,
          vote_pct: 1,
        });
        if (insErr) throw new Error(insErr.message);
        await admin
          .from("ai_coauthor_actions")
          .update({ branch_id: id })
          .eq("story_id", story.id)
          .eq("round_key", roundKey)
          .eq("persona", persona)
          .eq("kind", "proposal");
      } catch (e) {
        const sdk = await import("@lovable.dev/ai-gateway");
        const name =
          e instanceof sdk.PaymentRequiredError
            ? "PaymentRequiredError"
            : e instanceof sdk.PermissionDeniedError
              ? "PermissionDeniedError"
              : e instanceof sdk.RateLimitError
                ? "RateLimitError"
                : "Error";
        report.errors.push(`${story.id}: ${name}`);
        if (name === "PaymentRequiredError") await pause(admin, "AI credits are exhausted");
        else if (name === "PermissionDeniedError") await pause(admin, "AI access was denied");
        // Release the claim on recoverable failures so the next run can try again.
        else if (name !== "RateLimitError")
          await admin
            .from("ai_coauthor_actions")
            .delete()
            .eq("story_id", story.id)
            .eq("round_key", roundKey)
            .eq("persona", persona)
            .eq("kind", "proposal");
        console.error("AI co-author proposal failed", name);
        break;
      }
    }
  } finally {
    await admin.from("ai_coauthor_state").update({ lease_until: null }).eq("id", "main");
  }
  return { ok: true, ...report };
}
