import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { isProArtStyle, type ArtStyleId } from "./art-styles";
import { loadVisualAccess } from "./visual-access.server";

export async function assertArtStyleAccess(userId: string, style?: ArtStyleId) {
  if (!style || !isProArtStyle(style)) return;
  const access = await loadVisualAccess(userId);
  if (!access.isPro) throw new Error("This art style is available with Pro.");
}

/** Resolves the signed-in account from a raw request's bearer token, or null. */
export async function requestUserId(request: Request): Promise<string | null> {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return null;
  const token = authorization.slice("Bearer ".length).trim();
  if (!token) return null;
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  return error || !data.user ? null : data.user.id;
}

export async function requestHasPro(request: Request): Promise<boolean> {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return false;
  const token = authorization.slice("Bearer ".length).trim();
  if (!token) return false;
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data.user) return false;
  const access = await loadVisualAccess(data.user.id);
  return access.isPro;
}
