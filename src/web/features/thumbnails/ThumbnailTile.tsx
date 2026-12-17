import { useState, type CSSProperties } from 'react';

const tile: CSSProperties = { width: 120, height: 90, objectFit: 'contain', borderRadius: 6, background: '#30343b' };
export default function ThumbnailTile({ url }: { url?: string | null }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  return url && failedUrl !== url
    ? <img style={tile} src={url} alt="Current version thumbnail" onError={() => setFailedUrl(url)} />
    : <div style={{ ...tile, display: 'grid', placeItems: 'center', color: '#e0e2e6', fontSize: '.75rem' }} role="img" aria-label="No thumbnail">No picture yet</div>;
}
