import { useAuth } from '@clerk/react';
import { useState } from 'react';

export default function DownloadButton({ slug, fetchFile }: { slug: string; fetchFile(token: string, slug: string): Promise<Blob> }) {
  const { getToken } = useAuth();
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

  return <>
    <button className="button--secondary download-button" type="button" onClick={() => void download()} disabled={busy}>{busy ? 'Downloading…' : 'Download'}</button>
    {failed && <span className="download-button__error" role="alert">We could not download this. Try again.</span>}
  </>;
}
