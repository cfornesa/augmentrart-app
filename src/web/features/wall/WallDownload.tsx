import { useAuth } from '@clerk/react';
import { useEffect, useState } from 'react';
import { apiFetch } from '../../request.js';

export default function WallDownload({ slug }: { slug: string }) {
  const { getToken, isSignedIn } = useAuth();
  const [size, setSize] = useState<{ slug: string; bytes: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const path = '/api/download/wall.zip';
  useEffect(() => {
    let current = true;
    setSize(null); setFailed(false);
    if (isSignedIn) void (async () => {
      const token = await getToken();
      if (!token) return;
      const me = await apiFetch('/api/me', token);
      if (!me.ok) return;
      const profile = await me.json() as { artist: { slug: string } };
      if (profile.artist.slug !== slug) return;
      const head = await apiFetch(path, token, 'HEAD');
      const bytes = Number(head.headers.get('content-length'));
      if (current && head.ok && bytes > 0) setSize({ slug, bytes });
    })().catch(() => {});
    return () => { current = false; };
  }, [getToken, isSignedIn, slug]);
  async function download() {
    setBusy(true); setFailed(false);
    try {
      const token = await getToken();
      if (!token) throw new Error('No session');
      const response = await apiFetch(path, token);
      if (!response.ok) throw new Error('Download failed');
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = url; link.download = 'wall.zip';
      document.body.append(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch { setFailed(true); } finally { setBusy(false); }
  }
  if (!isSignedIn || size?.slug !== slug) return null;
  return <span className="room-download">
    <button type="button" disabled={busy} onClick={() => void download()}>{busy ? 'Downloading…' : 'Download wall ZIP'}</button>
    <span>{size.bytes} bytes</span>
    {failed && <span role="alert">Download failed. Try again.</span>}
  </span>;
}
