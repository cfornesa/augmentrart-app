export async function fetchPieceFile(token: string, slug: string): Promise<Blob> {
  const response = await fetch(`/api/download/pieces/${encodeURIComponent(slug)}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!response.ok) throw new Error('Download request failed');
  return response.blob();
}

// The existing owner-only piece read answers 200 to the owner alone.
export async function ownsPiece(token: string, slug: string): Promise<boolean> {
  const response = await fetch(`/api/editor/pieces/${encodeURIComponent(slug)}`, { headers: { Authorization: `Bearer ${token}` } });
  return response.ok;
}
