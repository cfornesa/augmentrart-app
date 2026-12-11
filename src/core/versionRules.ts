export const VERSION_CODE_LIMIT = 100_000;

export type VersionCode = { htmlCode: string; cssCode: string; generatedCode: string };
export type VersionNode = { id: number; parentVersionId: number | null; deletedAt?: Date | string | null };

export function invalidVersionField(value: unknown): keyof VersionCode | null {
  if (!value || typeof value !== 'object') return 'htmlCode';
  const code = value as Record<string, unknown>;
  for (const field of ['htmlCode', 'cssCode', 'generatedCode'] as const) {
    if (typeof code[field] !== 'string' || code[field].length > VERSION_CODE_LIMIT) return field;
  }
  return null;
}

export function undoTarget(currentVersionId: number, versions: readonly VersionNode[]): number | null {
  const byId = new Map(versions.map((version) => [version.id, version]));
  const current = byId.get(currentVersionId);
  let cursor = current?.parentVersionId === null || current?.parentVersionId === undefined
    ? undefined : byId.get(current.parentVersionId);
  const visited = new Set<number>();
  while (cursor && !visited.has(cursor.id)) {
    visited.add(cursor.id);
    if (!cursor.deletedAt) return cursor.id;
    cursor = cursor.parentVersionId === null ? undefined : byId.get(cursor.parentVersionId);
  }
  return null;
}
