import { useAuth } from '@clerk/react';
import { useEffect, useState } from 'react';
import { instrumentBinding } from '../../../core/instrumentSignals';
import { readSetting } from '../../../core/pieceRegistry';
import { apiFetch } from '../../request';
import { downloadSize } from './downloadApi';

export default function DownloadButton({ slug, fetchFile }: { slug: string; fetchFile(token: string, slug: string, instruments?: boolean): Promise<Blob> }) {
  const { getToken } = useAuth();
  const [allowed, setAllowed] = useState(false);
  const [size, setSize] = useState<number | null>(null);
  const [optIn, setOptIn] = useState(false);
  useEffect(() => {
    let current = true;
    setAllowed(false); setSize(null); setOptIn(false);
    void getToken().then(token => token ? canDownload(token, slug) : null)
      .then(value => {
        if (!current) return;
        setAllowed(Boolean(value?.allowed));
        if (value?.allowed && value.binding) void getToken().then(token => token ? downloadSize(token, slug) : null)
          .then(bytes => { if (current && bytes !== null) setSize(bytes); }).catch(() => {});
      }).catch(() => {});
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
      const address = URL.createObjectURL(await fetchFile(token, slug, optIn));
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
    {size !== null && <label><input type="checkbox" checked={optIn} onChange={e => setOptIn(e.target.checked)} /> Include instruments (about {(size / 1_000_000).toFixed(1)} MB extra)</label>}
    <button className="button--secondary download-button" type="button" onClick={() => void download()} disabled={busy}>{busy ? 'Downloading…' : 'Download'}</button>
    {failed && <span className="download-button__error" role="alert">We could not download this. Try again.</span>}
  </>;
}

export async function canDownload(token: string, slug: string): Promise<{ allowed: boolean; binding: boolean } | null> {
  const response = await apiFetch(`/api/editor/pieces/${encodeURIComponent(slug)}`, token);
  if (!response.ok) return null;
  const result = await response.json() as { piece: { status: string }; version: { htmlCode: string } };
  const immersive = new URLSearchParams(window.location.search).get('form') === 'immersive';
  return { allowed: result.piece.status === 'active' && readSetting(result.version.htmlCode, 'download') === 'on',
    binding: Boolean(instrumentBinding(result.version.htmlCode, immersive)) };
}
