import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { isProArtStyle, type ArtStyleId } from "./art-styles";
import { loadVisualAccess } from "./visual-access.server";

export async function assertArtStyleAccess(userId: string, style?: ArtStyleId) {
  if (!style || !isProArtStyle(style)) return;
  const access = await loadVisualAccess(userId);
  if (!access.isPro) throw new Error("This art style is available with Pro.");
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
