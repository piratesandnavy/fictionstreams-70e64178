import { createFileRoute } from "@tanstack/react-router";

type Body = {
  title?: string;
  tagline?: string;
  openingBeat?: string;
  description?: string;
  tags?: string[];
  style?: string;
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

const STYLE_DIRECTIVES: Record<string, string> = {
  manga: "Style: black-and-white japanese manga, clean inked linework, screentone shading, dynamic panel framing.",
  marvel: "Style: classic marvel comic-book cover, bold ink outlines, saturated four-color palette, dramatic heroic poses, halftone shading.",
  anime: "Style: modern anime / light-novel illustration, cel-shaded coloring, expressive features, atmospheric backlighting.",
  noir: "Style: noir illustration, high-contrast chiaroscuro, deep shadows, limited desaturated palette with a single warm accent, hand-painted feel.",
  watercolor: "Style: loose watercolor illustration, soft washes, visible paper texture, gentle muted palette.",
  photoreal: "Style: photorealistic cinematic still, shallow depth of field, naturalistic lighting, editorial composition.",
  pixel: "Style: hi-fi 32-bit pixel art, clean dithering, limited cohesive palette, crisp silhouettes.",
  storybook: "Style: warm children's storybook illustration, soft painterly textures, friendly characters, gentle palette.",
};

function styleBlock(tags: string[], explicit?: string): string {
  if (explicit && STYLE_DIRECTIVES[explicit]) return STYLE_DIRECTIVES[explicit];
  const t = tags.map((x) => x.toLowerCase());
  if (t.some((x) => ROMCOM.has(x))) {
    return [
      `Style: hollywood rom-com / contemporary book-cover illustration,`,
      `warm cinematic lighting, painterly portrait composition, soft pastel palette,`,
      `movie-poster framing with central characters, charming expressive faces.`,
    ].join(" ");
  }
  if (t.some((x) => GENRE.has(x))) {
    return [
      `Style: clean japanese manga linework, cel-shaded anime coloring with marvel-comic boldness,`,
      `bold inks, screentone shading, dramatic cinematic lighting, expressive atmospheric mood.`,
    ].join(" ");
  }
  return [
    `Style: literary illustrated book cover, painterly composition, evocative atmospheric mood,`,
    `tasteful color palette.`,
  ].join(" ");
}

function buildPrompt({ title, tagline, openingBeat, description, tags, style }: Body) {
  const t = (title || "").trim() || "untitled";
  const tl = (tagline || "").trim();
  const beat = (openingBeat || "").trim().slice(0, 240);
  const desc = (description || "").trim().slice(0, 240);
  const genres = (tags || []).filter(Boolean);
  return [
    `A book cover illustration. Strict 3:4 portrait composition (taller than wide), suitable for a digital book cover thumbnail.`,
    `The story title "${t}" MUST be rendered as legible, beautifully designed cover typography baked into the artwork — large, hierarchical, integrated with the composition (top, bottom, or alongside the focal subject). Spell it exactly: "${t}". No other text, no author name, no taglines, no logos, no watermarks anywhere else in the image.`,
    tl ? `Mood reference (do NOT draw this text): ${tl}.` : "",
    genres.length ? `Genre: ${genres.join(", ")}.` : "",
    beat ? `Opening scene cue: ${beat}` : "",
    desc ? `Extra art direction: ${desc}` : "",
    styleBlock(genres, style),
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
