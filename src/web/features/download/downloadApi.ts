import { apiFetch } from '../../request.js';
export async function fetchPieceFile(token: string, slug: string, instruments = false): Promise<Blob> {
  const view = window.location.pathname.startsWith('/view/')
    ? (new URLSearchParams(window.location.search).get('form') === 'immersive' ? 'immersive' : 'standalone')
    : 'regular';
  const response = await apiFetch(`/api/download/pieces/${encodeURIComponent(slug)}?view=${view}${instruments ? '&instruments=on' : ''}`, token);
  if (!response.ok) throw new Error('Download request failed');
  return response.blob();
}

// The existing owner-only piece read answers 200 to the owner alone.
export async function ownsPiece(token: string, slug: string): Promise<boolean> {
  const response = await apiFetch(`/api/editor/pieces/${encodeURIComponent(slug)}`, token);
  return response.ok;
}
