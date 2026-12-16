import { useRef, useState } from 'react';

// The caller shows this to the piece's owner alone.
export default function EmbedCode({ slug }: { slug: string }) {
  const field = useRef<HTMLTextAreaElement>(null);
  const [copied, setCopied] = useState('');
  const address = `${window.location.origin}/embed/${encodeURIComponent(slug)}`;
  const code = `<iframe src="${address}" title="AugmentrART piece" width="100%" height="480" style="border:0" loading="lazy"></iframe>`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied('Copied.');
    } catch {
      field.current?.select();
      setCopied('Select the code and copy it.');
    }
  }

  return (
    <div className="embed-code">
      <label htmlFor="embed-code">Embed this piece on your site</label>
      <textarea id="embed-code" ref={field} readOnly rows={6} value={code} onFocus={(event) => event.target.select()} />
      <button className="button--secondary download-button" type="button" onClick={() => void copy()}>Copy code</button>
      <span role="status">{copied}</span>
    </div>
  );
}
