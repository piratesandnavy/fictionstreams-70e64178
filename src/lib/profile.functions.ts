import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isOwnedAvatarUrl } from "./avatar-image";

const handleSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^@?[a-z0-9_]{2,32}$/, "2-32 lowercase letters, numbers, or underscores");

const hueSchema = z.string().regex(/^bg-[a-z]+-\d{2,3}$/, "invalid hue");

export const getMyProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("profiles")
      .select("id, handle, hue, bio, avatar_url, created_at")
      .eq("id", userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  });

export const upsertMyProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: { handle?: string; hue?: string; bio?: string; avatarUrl?: string | null }) =>
    z
      .object({
        handle: handleSchema.optional(),
        hue: hueSchema.optional(),
        bio: z.string().max(280).optional(),
        avatarUrl: z.string().url().max(2048).nullable().optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const supabaseUrl = process.env["SUPABASE_URL"];
    if (
      data.avatarUrl &&
      (!supabaseUrl || !isOwnedAvatarUrl(data.avatarUrl, supabaseUrl, userId))
    ) {
      throw new Error("Profile photo must be uploaded from this account.");
    }
    const patch: { handle?: string; hue?: string; bio?: string; avatar_url?: string | null } = {};
    if (data.handle) patch.handle = data.handle.startsWith("@") ? data.handle : `@${data.handle}`;
    if (data.hue) patch.hue = data.hue;
    if (data.bio !== undefined) patch.bio = data.bio;
    if (data.avatarUrl !== undefined) patch.avatar_url = data.avatarUrl;

    if (data.handle) {
      // Pre-check uniqueness for a friendly error message
      const wanted = patch.handle!;
      const { data: existing } = await supabase
        .from("profiles")
        .select("id")
        .eq("handle", wanted)
        .neq("id", userId)
        .maybeSingle();
      if (existing) throw new Error("that handle is taken");
    }

    const { data: updated, error } = await supabase
      .from("profiles")
      .update(patch)
      .eq("id", userId)
      .select("id, handle, hue, bio, avatar_url")
      .single();
    if (error) throw new Error(error.message);
    return updated;
  });
