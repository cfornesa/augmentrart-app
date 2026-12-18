import { apiFetch } from '../../request.js';
function downloadView() {
  return window.location.pathname.startsWith('/view/')
    ? (new URLSearchParams(window.location.search).get('form') === 'immersive' ? 'immersive' : 'standalone')
    : 'regular';
}

export async function downloadSize(token: string, slug: string) {
  const path = `/api/download/pieces/${encodeURIComponent(slug)}?view=${downloadView()}`;
  const responses = await Promise.all([apiFetch(path, token, 'HEAD'), apiFetch(path + '&instruments=on', token, 'HEAD')]);
  if (responses.some(response => !response.ok)) throw new Error('Size unavailable');
  return Math.max(0, Number(responses[1]!.headers.get('content-length')) - Number(responses[0]!.headers.get('content-length')));
}

export async function fetchPieceFile(token: string, slug: string, instruments = false): Promise<Blob> {
  const view = downloadView();
  const response = await apiFetch(`/api/download/pieces/${encodeURIComponent(slug)}?view=${view}${instruments ? '&instruments=on' : ''}`, token);
  if (!response.ok) throw new Error('Download request failed');
  return response.blob();
}

// The existing owner-only piece read answers 200 to the owner alone.
export async function ownsPiece(token: string, slug: string): Promise<boolean> {
  const response = await apiFetch(`/api/editor/pieces/${encodeURIComponent(slug)}`, token);
  return response.ok;
}
