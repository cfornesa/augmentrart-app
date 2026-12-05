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
