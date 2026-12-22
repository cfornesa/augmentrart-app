import { useEffect, useRef, useState } from 'react';
import { Toast } from '../../components/scheme/Toast.js';

export type EmbedProps = { slug: string; immersive?: boolean; embedPath?: string; pagePath?: string };

export default function EmbedCode({ slug, immersive = false, embedPath, pagePath }: EmbedProps) {
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const timer = useRef<number | null>(null);
  const address = new URL(embedPath ?? `/embed/${encodeURIComponent(slug)}`, window.location.origin).href;
  const link = new URL(pagePath ?? `/piece/${encodeURIComponent(slug)}`, window.location.origin).href;
  const code = `<iframe src="${address.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}" title="AugmentrART piece" width="100%" height="480" style="border:0" loading="lazy" allow="gyroscope; accelerometer"></iframe>`;
  useEffect(() => () => { if (timer.current !== null) clearTimeout(timer.current); }, []);
  async function copy(value: string, label: string) {
    if (timer.current !== null) clearTimeout(timer.current);
    setMessage(''); setFailed(false);
    try {
      await navigator.clipboard.writeText(value);
      setMessage(label + ' copied.');
      timer.current = window.setTimeout(() => setMessage(''), 2500);
    } catch { setFailed(true); }
  }
  return <div className="embed-code">
    {immersive ? <>
      <button className="embed-pill" type="button" aria-label="Copy embed code (Custom)" onClick={() => void copy(code, 'Embed code')}>Copy embed code (Custom)</button>
      <button className="embed-pill" type="button" aria-label="Copy embed code (CMS)" onClick={() => void copy(code, 'Embed code')}>Copy embed code (CMS)</button>
    </> : <button className="embed-pill" type="button" aria-label="Copy embed code" onClick={() => void copy(code, 'Embed code')}>Copy embed code</button>}
    <button className="embed-link" type="button" onClick={() => void copy(link, 'Page link')}>Copy page link</button>
    <textarea aria-label="Selectable embed code" readOnly value={code} onFocus={event => event.currentTarget.select()} />
    {failed && <span role="status">Select the code and copy it.</span>}
    <Toast message={message} />
  </div>;
}
