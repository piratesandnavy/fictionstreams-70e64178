import { createFileRoute } from "@tanstack/react-router";
import { artStyleDirective, isProArtStyle, resolveCoverStyle } from "@/lib/art-styles";

type Body = {
  title?: string;
  tagline?: string;
  openingBeat?: string;
  description?: string;
  tags?: string[];
  style?: string;
};

function buildPrompt({ title, tagline, openingBeat, description, tags, style }: Body, isPro = false) {
  const t = (title || "").trim() || "untitled";
  const tl = (tagline || "").trim();
  const beat = (openingBeat || "").trim().slice(0, 240);
  const desc = (description || "").trim().slice(0, 240);
  const genres = (tags || []).filter(Boolean);
  const resolvedStyle = resolveCoverStyle(genres, style, isPro);
  return [
    `A book cover illustration. Strict 3:4 portrait composition (taller than wide), suitable for a digital book cover thumbnail.`,
    `The story title "${t}" MUST be rendered as legible, beautifully designed cover typography baked into the artwork — large, hierarchical, integrated with the composition (top, bottom, or alongside the focal subject). Spell it exactly: "${t}". No other text, no author name, no taglines, no logos, no watermarks anywhere else in the image.`,
    tl ? `Mood reference (do NOT draw this text): ${tl}.` : "",
    genres.length ? `Genre: ${genres.join(", ")}.` : "",
    beat ? `Opening scene cue: ${beat}` : "",
    desc ? `Extra art direction: ${desc}` : "",
    `Style: ${artStyleDirective(resolvedStyle)}.`,
  ]
    .filter(Boolean)
    .join(" ");
}

export const Route = createFileRoute("/api/generate-cover")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // Image generation is paid for by the app, so only signed-in accounts may use it.
        const { requestUserId } = await import("@/lib/art-style-access.server");
        if (!(await requestUserId(request))) return new Response("Sign in to generate a cover.", { status: 401 });

        const key = process.env.LOVABLE_API_KEY;
        if (!key) return new Response("Missing LOVABLE_API_KEY", { status: 500 });

        let body: Body;
        try {
          body = (await request.json()) as Body;
        } catch {
          return new Response("Invalid JSON", { status: 400 });
        }

        let isPro = false;
        if (isProArtStyle(body.style)) {
          const { requestHasPro } = await import("@/lib/art-style-access.server");
          isPro = await requestHasPro(request);
          if (!isPro) return new Response("This art style is available with Pro.", { status: 403 });
        }

        const prompt = buildPrompt(body, isPro);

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
