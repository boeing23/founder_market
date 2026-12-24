import { SECTORS } from "./constants";

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Deterministic gradient cover for a startup with no uploaded image. */
export function coverStyle(seed: string, sector: string): React.CSSProperties {
  const base = SECTORS.find((s) => s.slug === sector)?.hue ?? hash(seed) % 360;
  const h = hash(seed);
  const h1 = (base + (h % 30)) % 360;
  const h2 = (base + 40 + (h % 50)) % 360;
  const angle = 110 + (h % 90);
  return {
    backgroundImage: `radial-gradient(circle at ${20 + (h % 60)}% ${15 + (h % 40)}%, hsl(${h2} 90% 70% / 0.55), transparent 55%), linear-gradient(${angle}deg, hsl(${h1} 70% 22%), hsl(${h2} 75% 42%))`,
  };
}

export function avatarStyle(seed: string): React.CSSProperties {
  const h = hash(seed) % 360;
  return { backgroundColor: `hsl(${h} 55% 88%)`, color: `hsl(${h} 60% 28%)` };
}
