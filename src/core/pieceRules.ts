const DEFAULT_PIECE_TITLE = 'Untitled piece';

export function resolvePieceTitle(title: string, existing: readonly string[], typed: boolean): { title: string } | { duplicate: string } {
  const used = new Set(existing.map(value => value.trim().toLocaleLowerCase()));
  if (!used.has(title.trim().toLocaleLowerCase())) return { title };
  if (typed) return { duplicate: title };
  for (let number = 2; ; number++) {
    const suffix = ` ${number}`;
    const candidate = title.slice(0, 80 - suffix.length).trimEnd() + suffix;
    if (!used.has(candidate.trim().toLocaleLowerCase())) return { title: candidate };
  }
}

export function normalizePieceTitle(title?: unknown): string | null {
  if (title === undefined || title === null || (typeof title === 'string' && title.trim() === '')) {
    return DEFAULT_PIECE_TITLE;
  }
  if (typeof title !== 'string') return null;
  const trimmed = title.trim();
  return trimmed.length >= 1 && trimmed.length <= 80 ? trimmed : null;
}

export function makePieceSlug(title: string, number = 1): string {
  const base = title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '') || 'piece';
  if (number <= 1) return base;
  const suffix = `-${number}`;
  return `${base.slice(0, 40 - suffix.length).replace(/-+$/g, '')}${suffix}`;
}

// A supplied piece address must already be in the form produced by the create path.
export function isPieceSlug(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && makePieceSlug(value) === value;
}
