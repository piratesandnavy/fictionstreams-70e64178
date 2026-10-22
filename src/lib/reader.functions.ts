import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type Highlight = {
  id: string;
  storyId: string;
  branchId: string;
  selectedText: string;
  startOffset: number;
  endOffset: number;
  note: string | null;
  createdAt: string;
};

export type ReaderState = {
  bookmark: { branchId: string; updatedAt: string } | null;
  highlights: Highlight[];
};

const StoryIdSchema = z.string().min(1).max(120);
const BranchIdSchema = z.string().min(1).max(120);

export const getReaderStateFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ storyId: StoryIdSchema }).parse(input))
  .handler(async ({ data, context }): Promise<ReaderState> => {
    const { supabase, userId } = context;
    const [bookmarkRes, hlRes] = await Promise.all([
      supabase
        .from("reader_bookmarks")
        .select("branch_id, updated_at")
        .eq("user_id", userId)
        .eq("story_id", data.storyId)
        .maybeSingle(),
      supabase
        .from("reader_highlights")
        .select("id, story_id, branch_id, selected_text, start_offset, end_offset, note, created_at")
        .eq("user_id", userId)
        .eq("story_id", data.storyId)
        .order("created_at", { ascending: true }),
    ]);

    if (bookmarkRes.error) throw new Error(bookmarkRes.error.message);
    if (hlRes.error) throw new Error(hlRes.error.message);

    return {
      bookmark: bookmarkRes.data
        ? { branchId: bookmarkRes.data.branch_id, updatedAt: bookmarkRes.data.updated_at }
        : null,
      highlights: (hlRes.data ?? []).map((h) => ({
        id: h.id,
        storyId: h.story_id,
        branchId: h.branch_id,
        selectedText: h.selected_text,
        startOffset: h.start_offset,
        endOffset: h.end_offset,
        note: h.note,
        createdAt: h.created_at,
      })),
    };
  });

export const setBookmarkFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({ storyId: StoryIdSchema, branchId: BranchIdSchema }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase
      .from("reader_bookmarks")
      .upsert(
        {
          user_id: userId,
          story_id: data.storyId,
          branch_id: data.branchId,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,story_id" },
      );
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

export const clearBookmarkFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ storyId: StoryIdSchema }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase
      .from("reader_bookmarks")
      .delete()
      .eq("user_id", userId)
      .eq("story_id", data.storyId);
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

export const addHighlightFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z
      .object({
        storyId: StoryIdSchema,
        branchId: BranchIdSchema,
        selectedText: z.string().min(1).max(2000),
        startOffset: z.number().int().min(0).max(100000),
        endOffset: z.number().int().min(0).max(100000),
        note: z.string().max(2000).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }): Promise<Highlight> => {
    const { supabase, userId } = context;
    const { data: row, error } = await supabase
      .from("reader_highlights")
      .insert({
        user_id: userId,
        story_id: data.storyId,
        branch_id: data.branchId,
        selected_text: data.selectedText,
        start_offset: data.startOffset,
        end_offset: data.endOffset,
        note: data.note ?? null,
      })
      .select("id, story_id, branch_id, selected_text, start_offset, end_offset, note, created_at")
      .single();
    if (error) throw new Error(error.message);
    return {
      id: row.id,
      storyId: row.story_id,
      branchId: row.branch_id,
      selectedText: row.selected_text,
      startOffset: row.start_offset,
      endOffset: row.end_offset,
      note: row.note,
      createdAt: row.created_at,
    };
  });

export const removeHighlightFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase
      .from("reader_highlights")
      .delete()
      .eq("user_id", userId)
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

export const updateHighlightNoteFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({ id: z.string().uuid(), note: z.string().max(2000).nullable() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase
      .from("reader_highlights")
      .update({ note: data.note })
      .eq("user_id", userId)
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

export type ContinueReadingItem = {
  storyId: string;
  lastAt: string;
  branchId: string | null;
};

export const listContinueReadingFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ContinueReadingItem[]> => {
    const { supabase, userId } = context;
    const [bm, br, st] = await Promise.all([
      supabase
        .from("reader_bookmarks")
        .select("story_id, branch_id, updated_at")
        .eq("user_id", userId),
      supabase
        .from("branches")
        .select("story_id, created_at")
        .eq("author_id", userId)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("stakes")
        .select("story_id, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);
    if (bm.error) throw new Error(bm.error.message);
    if (br.error) throw new Error(br.error.message);
    if (st.error) throw new Error(st.error.message);

    const map = new Map<string, ContinueReadingItem>();
    const bump = (storyId: string, at: string, branchId: string | null) => {
      const cur = map.get(storyId);
      if (!cur) {
        map.set(storyId, { storyId, lastAt: at, branchId });
      } else {
        if (at > cur.lastAt) cur.lastAt = at;
        if (branchId && !cur.branchId) cur.branchId = branchId;
      }
    };
    for (const r of bm.data ?? []) bump(r.story_id, r.updated_at, r.branch_id);
    for (const r of br.data ?? []) bump(r.story_id, r.created_at, null);
    for (const r of st.data ?? []) bump(r.story_id, r.created_at, null);

    return [...map.values()]
      .sort((a, b) => (a.lastAt < b.lastAt ? 1 : -1))
      .slice(0, 12);
  });
