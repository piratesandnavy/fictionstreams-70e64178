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
  pixel: "Style: chunky low-resolution 8-bit/16-bit retro arcade pixel art, very large square pixels with a clearly visible blocky pixel grid (as if 64x96 pixels upscaled), hard stair-stepped edges, no anti-aliasing, no smooth gradients, tiny limited palette of about 12 flat colors. Not painterly, not photographic.",
  claymation: "Style: stop-motion claymation, characters and set sculpted from plasticine with visible fingerprint marks and tool grooves, slightly lumpy handmade forms, miniature studio set, soft practical studio lighting, shallow miniature depth of field. No drawn lines.",
  comic: "Style: vintage western comic-book cover art, heavy black brush-ink contours, flat saturated four-color primaries, visible Ben-Day halftone print dots, slightly off-register printing, dramatic dynamic poses. No brand names or logos.",
  manga: "Style: pure black-and-white japanese manga page art, crisp G-pen inked linework, screentone dot shading, speedlines, zero color, stark white paper.",
  anime: "Style: modern anime key-visual, luminous cel-shading with hard shadow edges, glowing rim light, radiant saturated skies, large expressive eyes, clean digital lineart.",
  noir: "Style: film-noir illustration, extreme chiaroscuro, pitch-black shadows, venetian-blind light slashes, smoky near-monochrome greys with one single amber accent.",
  watercolor: "Style: traditional watercolor painting, wet-on-wet bleeds and blooms, translucent layered washes, pigment granulation, visible cold-press paper texture, soft lost edges, no ink outlines.",
  photoreal: "Style: photorealistic 35mm cinematic film still, real actors and locations, natural lighting, shallow depth of field bokeh, subtle film grain. No illustration, no drawn lines.",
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
      `Style: clean japanese manga linework, cel-shaded anime coloring with bold comic-book energy,`,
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
