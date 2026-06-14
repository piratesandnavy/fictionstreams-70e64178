import { createFileRoute } from "@tanstack/react-router";

type Body = {
  title?: string;
  tagline?: string;
  openingBeat?: string;
  description?: string;
  tags?: string[];
};

const ROMCOM = new Set(["romance", "comedy", "drama"]);
const GENRE = new Set([
  "horror",
  "sci-fi",
  "fantasy",
  "noir",
  "thriller",
  "mystery",
  "adventure",
  "young-adult",
]);

function styleBlock(tags: string[]): string {
  const t = tags.map((x) => x.toLowerCase());
  if (t.some((x) => ROMCOM.has(x))) {
    return [
      `Style: hollywood rom-com / contemporary book-cover illustration,`,
      `warm cinematic lighting, painterly portrait composition, soft pastel palette,`,
      `movie-poster framing with central characters, charming expressive faces,`,
      `clean negative space at the top for a title.`,
    ].join(" ");
  }
  if (t.some((x) => GENRE.has(x))) {
    return [
      `Style: clean japanese manga linework, cel-shaded anime coloring with marvel-comic boldness,`,
      `bold inks, screentone shading, dramatic cinematic lighting, expressive atmospheric mood,`,
      `cover-art framing with negative space at the top for a title.`,
    ].join(" ");
  }
  return [
    `Style: literary illustrated book cover, painterly composition, evocative atmospheric mood,`,
    `tasteful color palette, cover-art framing with negative space at the top for a title.`,
  ].join(" ");
}

function buildPrompt({ title, tagline, openingBeat, description, tags }: Body) {
  const t = (title || "").trim() || "untitled";
  const tl = (tagline || "").trim();
  const beat = (openingBeat || "").trim().slice(0, 240);
  const desc = (description || "").trim().slice(0, 240);
  const genres = (tags || []).filter(Boolean);
  return [
    `A book cover illustration. Strict 3:4 portrait composition (taller than wide), suitable for a digital book cover thumbnail.`,
    `Story title: "${t}".`,
    tl ? `Tagline: ${tl}.` : "",
    genres.length ? `Genre: ${genres.join(", ")}.` : "",
    beat ? `Opening scene cue: ${beat}` : "",
    desc ? `Extra art direction: ${desc}` : "",
    styleBlock(genres),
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
