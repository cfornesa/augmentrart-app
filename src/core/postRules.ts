export type PostStatus = 'draft' | 'published';
export type PostText = { title: string; body: string; pieceSlug?: string | null };
export function validPostText(value: unknown): value is PostText {
  if (!value || typeof value !== 'object') return false;
  const v = value as PostText;
  return typeof v.title === 'string' && v.title.trim().length >= 1 && v.title.length <= 80
    && typeof v.body === 'string' && v.body.trim().length >= 1 && v.body.length <= 5000
    && (v.pieceSlug == null || typeof v.pieceSlug === 'string');
}
