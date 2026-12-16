import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { reportInput, resolveInput } from "./moderation";

export const reportContentFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => reportInput.parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: result, error } = await supabaseAdmin.rpc("file_content_report", {
      _reporter: context.userId, _target_type: data.targetType, _target_id: data.targetId, _reason: data.reason, _note: data.note ?? "",
    });
    if (error) {
      if (error.message.includes("own_content")) throw new Error("You can't report your own work.");
      if (error.message.includes("target_not_found")) throw new Error("That's no longer available.");
      console.error("Report failed", error.code);
      throw new Error("Couldn't send your report. Please try again.");
    }
    const outcome = (result ?? {}) as { duplicate?: boolean; hidden?: boolean };
    return { duplicate: outcome.duplicate === true, hidden: outcome.hidden === true };
  });

export const amIModeratorFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { isModerator } = await import("./reports.server");
    return { moderator: await isModerator(context.supabase, context.userId) };
  });

export const listReportsFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { isModerator, listOpenReports } = await import("./reports.server");
    if (!(await isModerator(context.supabase, context.userId))) throw new Error("Not allowed");
    return listOpenReports();
  });

export const resolveReportFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => resolveInput.parse(input))
  .handler(async ({ data, context }) => {
    const { isModerator } = await import("./reports.server");
    if (!(await isModerator(context.supabase, context.userId))) throw new Error("Not allowed");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // The database function re-checks the role, so this cannot be reached with a forged claim.
    const { error } = await supabaseAdmin.rpc("resolve_content_report", {
      _moderator: context.userId, _target_type: data.targetType, _target_id: data.targetId, _action: data.action,
    });
    if (error) throw new Error("Couldn't update this report. Please try again.");
    return { ok: true };
  });
