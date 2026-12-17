import { useAuth } from '@clerk/react';
import { useEffect, useState } from 'react';
import { readSetting } from '../../../core/pieceRegistry';
import { apiFetch } from '../../request';

export default function DownloadButton({ slug, fetchFile }: { slug: string; fetchFile(token: string, slug: string): Promise<Blob> }) {
  const { getToken } = useAuth();
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    let current = true;
    setAllowed(false);
    void getToken().then(token => token ? canDownload(token, slug) : false)
      .then(value => { if (current) setAllowed(Boolean(value)); }).catch(() => {});
    return () => { current = false; };
  }, [getToken, slug]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function download() {
    setBusy(true);
    setFailed(false);
    try {
      const token = await getToken();
      if (!token) throw new Error('No session');
      const address = URL.createObjectURL(await fetchFile(token, slug));
      const link = document.createElement('a');
      link.href = address;
      link.download = `${slug}.html`;
      document.body.append(link);
      link.click();
      link.remove();
      // The browser reads the address after the click returns.
      setTimeout(() => URL.revokeObjectURL(address), 60_000);
    } catch { setFailed(true); }
    finally { setBusy(false); }
  }

  if (!allowed) return null;

  return <>
    <button className="button--secondary download-button" type="button" onClick={() => void download()} disabled={busy}>{busy ? 'Downloading…' : 'Download'}</button>
    {failed && <span className="download-button__error" role="alert">We could not download this. Try again.</span>}
  </>;
}

export async function canDownload(token: string, slug: string): Promise<boolean> {
  const response = await apiFetch(`/api/editor/pieces/${encodeURIComponent(slug)}`, token);
  if (!response.ok) return false;
  const result = await response.json() as { piece: { status: string }; version: { htmlCode: string } };
  return result.piece.status === 'active' && readSetting(result.version.htmlCode, 'download') === 'on';
}
