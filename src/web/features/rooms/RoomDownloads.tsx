import { useAuth } from '@clerk/react';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { IconButton } from '../../components/scheme/index.js';
import { readSetting } from '../../../core/pieceRegistry.js';
import { apiFetch } from '../../request.js';

export function RoomDownload({ slug, icon }: { slug?: string; icon?: ReactNode }) {
  const { getToken, isSignedIn } = useAuth();
  const [state, setState] = useState<{ path: string; bytes: number; extra?: number; disabled?: boolean } | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const path = slug ? `/api/download/pieces/${encodeURIComponent(slug)}?view=immersive&features=instruments,camera,hand%20movements` : '/api/download/collection.zip';
  useEffect(() => {
    let current = true;
    setState(null); setFailed(false);
    if (isSignedIn) void (async () => {
      const token = await getToken();
      if (!token) return;
      if (slug) {
        const owner = await apiFetch(`/api/editor/pieces/${encodeURIComponent(slug)}`, token);
        if (!owner.ok) return;
        const view = await owner.json() as { piece: { status: string }; version: { htmlCode: string } };
        if (view.piece.status !== 'active') return;
        if (readSetting(view.version.htmlCode, 'download') !== 'on') {
          if (current) setState({ path, bytes: 0, disabled: true });
          return;
        }
      }
      const head = await apiFetch(path, token, 'HEAD');
      const bytes = Number(head.headers.get('content-length'));
      if (!head.ok || bytes <= 0) return;
      let extra: number | undefined;
      if (slug) {
        const baseline = await apiFetch(`/api/download/pieces/${encodeURIComponent(slug)}?view=immersive&features=`, token, 'HEAD');
        if (!baseline.ok) return;
        extra = Math.max(0, bytes - Number(baseline.headers.get('content-length')));
      }
      if (current) setState({ path, bytes, extra });
    })().catch(() => {});
    return () => { current = false; };
  }, [getToken, isSignedIn, path, slug]);
  async function download() {
    setBusy(true); setFailed(false);
    try {
      const token = await getToken();
      if (!token) throw new Error('No session');
      const response = await apiFetch(path, token);
      if (!response.ok) throw new Error('Download failed');
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = url; link.download = slug ? `${slug}.html` : 'collection.zip';
      document.body.append(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch { setFailed(true); } finally { setBusy(false); }
  }
  if (!isSignedIn || state?.path !== path) return null;
  if (state.disabled) return <span>Download is off for this piece.</span>;
  if (icon) return <><IconButton name="Download collection ZIP" icon={icon}
    onClick={busy ? undefined : () => void download()} />
    {failed && <span role="alert">Download failed. Try again.</span>}</>;
  return <span className="room-download">
    <button type="button" disabled={busy} onClick={() => void download()}>{busy ? 'Downloading…' : slug ? 'Download piece' : 'Download collection ZIP'}</button>
    <span>{state.extra === undefined ? `${state.bytes} bytes` : `${state.extra} bytes extra`}</span>
    {failed && <span role="alert">Download failed. Try again.</span>}
  </span>;
}
