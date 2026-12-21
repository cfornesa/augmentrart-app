import { useEffect, useRef, useState } from 'react';
import { Toast } from '../../components/scheme/Toast.js';

// The caller shows this to the piece's owner alone.
export default function EmbedCode({ slug }: { slug: string }) {
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const timer = useRef<number | null>(null);
  const address = `${window.location.origin}/embed/${encodeURIComponent(slug)}`;
  const code = `<iframe src="${address}" title="AugmentrART piece" width="100%" height="480" style="border:0" loading="lazy"></iframe>`;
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
    <span>Embed this piece on your site</span>
    <button className="embed-pill" type="button" onClick={() => void copy(code, 'Embed code')}>Embed code</button>
    <button className="embed-pill" type="button" onClick={() => void copy(`${window.location.origin}/piece/${encodeURIComponent(slug)}`, 'Page link')}>Page link</button>
    <textarea aria-label="Selectable embed code" readOnly value={code} onFocus={event => event.currentTarget.select()} />
    <Toast message={message} />
    {failed && <span role="status">Select the code and copy it.</span>}
  </div>;
}
