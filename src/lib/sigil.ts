// Deterministic generative crest geometry from a string seed.
// Pure, no DOM, SSR-safe.

export function strHash(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type SigilSpec = {
  rings: { r: number; dash: string | null; w: number }[];
  spokes: { angle: number; len: number; w: number }[];
  glyphSides: number;
  glyphR: number;
  glyphRotate: number;
  accentRingIndex: number;
};

export function makeSigil(seed: string): SigilSpec {
  const rnd = mulberry32(strHash(seed));
  const ringCount = 5 + Math.floor(rnd() * 7); // 5..11
  const rings = Array.from({ length: ringCount }, (_, i) => {
    const r = 22 + i * (62 / Math.max(1, ringCount - 1));
    const w = rnd() < 0.22 ? 1.2 : 0.5;
    const dash = rnd() < 0.4 ? `${1 + Math.floor(rnd() * 4)} ${2 + Math.floor(rnd() * 6)}` : null;
    return { r, dash, w };
  });
  const spokeCount = 3 + Math.floor(rnd() * 5); // 3..7
  const spokes = Array.from({ length: spokeCount }, (_, i) => ({
    angle: (i / spokeCount) * Math.PI * 2 + rnd() * 0.25,
    len: 38 + rnd() * 48,
    w: rnd() < 0.3 ? 1 : 0.5,
  }));
  const glyphSides = 3 + Math.floor(rnd() * 5); // 3..7
  const glyphR = 7 + rnd() * 9;
  const glyphRotate = rnd() * Math.PI * 2;
  const accentRingIndex = Math.floor(rnd() * ringCount);
  return { rings, spokes, glyphSides, glyphR, glyphRotate, accentRingIndex };
}

export function sigilSeed(handle: string, accepted: number, biggestWonStake: number): string {
  return `${handle}|${accepted}|${biggestWonStake}`;
}
