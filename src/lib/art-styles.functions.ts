import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getArtStyleAccessFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { loadVisualAccess } = await import("./visual-access.server");
    const access = await loadVisualAccess(context.userId);
    return { isPro: access.isPro };
  });
