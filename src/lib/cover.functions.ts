import { createServerFn } from "@tanstack/react-start";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

type Input = { b64: string; contentType?: "image/webp" | "image/png" | "image/jpeg" };

const EXT: Record<string, string> = {
  "image/webp": "webp",
  "image/png": "png",
  "image/jpeg": "jpg",
};

export const uploadGeneratedCover = createServerFn({ method: "POST" })
  .inputValidator((data: Input) => {
    if (!data || typeof data.b64 !== "string" || data.b64.length < 100) {
      throw new Error("Invalid image payload");
    }
    if (data.b64.length > 12_000_000) {
      throw new Error("Image too large");
    }
    const contentType = data.contentType ?? "image/png";
    if (!EXT[contentType]) throw new Error("Unsupported image type");
    return { b64: data.b64, contentType };
  })
  .handler(async ({ data }) => {
    const bytes = Uint8Array.from(atob(data.b64), (c) => c.charCodeAt(0));
    const id = crypto.randomUUID();
    const path = `ai/${id}.${EXT[data.contentType]}`;

    const { error } = await supabaseAdmin.storage
      .from("story-covers")
      .upload(path, bytes, { contentType: data.contentType, upsert: false });

    if (error) throw new Error(`Upload failed: ${error.message}`);

    const { data: pub } = supabaseAdmin.storage.from("story-covers").getPublicUrl(path);
    return { url: pub.publicUrl };
  });
