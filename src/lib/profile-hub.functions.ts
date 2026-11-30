import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getProfileHubFn = createServerFn({ method: "GET" })
  .inputValidator((input: { handle: string }) => z.object({ handle: z.string().min(2).max(40) }).parse(input))
  .handler(async ({ data }) => {
    const { publicProfileHub } = await import("./profile-hub.server");
    return publicProfileHub(`@${data.handle.replace(/^@/, "").toLowerCase()}`);
  });

export const getMyProfileHubFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { privateProfileHub } = await import("./profile-hub.server");
    return privateProfileHub(context.supabase, context.userId);
  });

export const getProfileVisualMediaFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { visualIds: string[] }) => z.object({ visualIds: z.array(z.string().uuid()).max(200) }).parse(input))
  .handler(async ({ data, context }) => {
    const { profileVisualMedia } = await import("./profile-hub.server");
    return profileVisualMedia(context.userId, data.visualIds);
  });