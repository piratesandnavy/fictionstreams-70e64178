import { createFileRoute } from "@tanstack/react-router";

type Body = {
  title?: string;
  tagline?: string;
  openingBeat?: string;
  description?: string;
};

function buildPrompt({ title, tagline, openingBeat, description }: Body) {
  const t = (title || "").trim() || "untitled";
  const tl = (tagline || "").trim();
  const beat = (openingBeat || "").trim().slice(0, 240);
  const desc = (description || "").trim().slice(0, 240);
  return [
    `A manga and anime style book cover illustration. Strict 3:4 portrait composition (taller than wide), suitable for a digital book cover thumbnail.`,
    `Story title: "${t}".`,
    tl ? `Tagline: ${tl}.` : "",
    beat ? `Opening scene cue: ${beat}` : "",
    desc ? `Extra art direction: ${desc}` : "",
    `Style: clean japanese manga linework, cel-shaded anime coloring, bold inks,`,
    `screentone shading, dramatic cinematic lighting, expressive atmospheric mood,`,
    `cover-art framing with negative space at the top for a title.`,
    `Absolutely no text, no letters, no logos, no watermarks anywhere in the image.`,
  ]
    .filter(Boolean)
    .join(" ");
}

export const Route = createFileRoute("/api/generate-cover")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const key = process.env.LOVABLE_API_KEY;
        if (!key) return new Response("Missing LOVABLE_API_KEY", { status: 500 });

        let body: Body;
        try {
          body = (await request.json()) as Body;
        } catch {
          return new Response("Invalid JSON", { status: 400 });
        }

        const prompt = buildPrompt(body);

        // Gemini "Nano Banana 2" — fast, cheap, native streaming partials.
        // Uses the OpenRouter chat-completions image shape; Gateway normalizes
        // SSE events into image_generation.partial_image / completed.
        const upstream = await fetch("https://ai.gateway.lovable.dev/v1/images/generations", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${key}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "google/gemini-3.1-flash-image-preview",
            messages: [{ role: "user", content: prompt }],
            modalities: ["image", "text"],
            stream: true,
          }),
        });

        if (!upstream.ok || !upstream.body) {
          const text = await upstream.text().catch(() => "");
          return new Response(text || "Upstream error", { status: upstream.status });
        }

        return new Response(upstream.body, {
          headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
          },
        });
      },
    },
  },
});
