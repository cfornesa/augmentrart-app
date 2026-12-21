import { apiFetch } from '../../request.js';
import { selectionCode, type DownloadSelection, type DownloadSurface, type SizedPiece } from '../../../core/downloadBundle.js';

export function downloadView(): DownloadSurface {
  return window.location.pathname.startsWith('/view/')
    ? (new URLSearchParams(window.location.search).get('form') === 'immersive' ? 'immersive' : 'standalone')
    : 'regular';
}

export async function downloadParts(token: string, slug: string): Promise<SizedPiece> {
  const response = await apiFetch(`/api/download/pieces/${encodeURIComponent(slug)}/estimate`, token);
  if (!response.ok) throw new Error('Size unavailable');
  return response.json() as Promise<SizedPiece>;
}

export async function fetchPieceFile(token: string, slug: string, selection: DownloadSelection): Promise<Blob> {
  const response = await apiFetch(`/api/download/pieces/${encodeURIComponent(slug)}?view=${downloadView()}&selection=${selectionCode(selection)}`, token);
  if (!response.ok) throw new Error('Download request failed');
  return response.blob();
}

export async function ownsPiece(token: string, slug: string): Promise<boolean> {
  const response = await apiFetch(`/api/editor/pieces/${encodeURIComponent(slug)}`, token);
  return response.ok;
}
