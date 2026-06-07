import { createServerFn } from "@tanstack/react-start";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

type Input = { b64: string };

export const uploadGeneratedCover = createServerFn({ method: "POST" })
  .inputValidator((data: Input) => {
    if (!data || typeof data.b64 !== "string" || data.b64.length < 100) {
      throw new Error("Invalid image payload");
    }
    if (data.b64.length > 12_000_000) {
      throw new Error("Image too large");
    }
    return data;
  })
  .handler(async ({ data }) => {
    const bytes = Uint8Array.from(atob(data.b64), (c) => c.charCodeAt(0));
    const id = crypto.randomUUID();
    const path = `ai/${id}.png`;

    const { error } = await supabaseAdmin.storage
      .from("story-covers")
      .upload(path, bytes, { contentType: "image/png", upsert: false });

    if (error) throw new Error(`Upload failed: ${error.message}`);

    const { data: pub } = supabaseAdmin.storage.from("story-covers").getPublicUrl(path);
    return { url: pub.publicUrl };
  });
