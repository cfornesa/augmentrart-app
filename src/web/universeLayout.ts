/** Return the same vivid accent colour for a slug on every visit. */
export function colourForSlug(slug: string): string {
  let hash = 2166136261;
  for (let index = 0; index < slug.length; index += 1) {
    hash ^= slug.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  const hue = (hash >>> 0) % 360;
  return `hsl(${hue} 68% 58%)`;
}

export interface PlanetLayout {
  slug: string;
  column: number;
  row: number;
  offsetX: number;
  offsetY: number;
  size: number;
}

/** Assign stable slots whose fixed label boxes fit without touching. */
export function layoutPlanets(slugs: string[], width: number): PlanetLayout[] {
  const columns = width < 700 ? 2 : Math.max(3, Math.min(6, Math.floor(width / 190)));
  return slugs.map((slug, index) => {
    let hash = 0;
    for (let char = 0; char < slug.length; char += 1) hash = (hash * 31 + slug.charCodeAt(char)) >>> 0;
    return {
      slug,
      column: index % columns,
      row: Math.floor(index / columns),
      offsetX: (hash % 9) - 4,
      offsetY: ((hash >>> 4) % 9) - 4,
      size: 54 + ((hash >>> 8) % 19),
    };
  });
}
