import { useAuth } from '@clerk/react';
import { useEffect, useState } from 'react';
import { fetchPickerPage, type PickerFile } from '../../components/MediaPicker.js';
import { requestJson } from '../../request.js';

export function PhotoPicker({ onPick, onClose, label }: {
  onPick: (file: PickerFile) => void | Promise<void>; onClose: () => void; label: string;
}) {
  const { getToken } = useAuth();
  const [files, setFiles] = useState<PickerFile[]>([]);
  const [offset, setOffset] = useState(0);
  const [total, setTotal] = useState(0);
  const [chosen, setChosen] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    void (async () => {
      const token = await getToken();
      if (!token) throw new Error('sign_in');
      const page = await fetchPickerPage(token, { kind: 'image', state: 'ready', offset });
      if (live) { setFiles(page.files); setTotal(page.total); setError(false); }
    })().catch(() => { if (live) setError(true); });
    return () => { live = false; };
  }, [getToken, offset]);
  return <section className="photo-picker" aria-label={label}>
    <label htmlFor="photo-file">Choose a ready photo from your media library</label>
    <select id="photo-file" value={chosen} onChange={event => setChosen(event.target.value)} disabled={busy}>
      <option value="">Choose a photo</option>
      {files.map(file => <option key={file.id} value={file.id}>{file.title ?? file.name}</option>)}
    </select>
    <button className="button--secondary" disabled={!offset || busy} onClick={() => { setChosen(''); setOffset(0); }}>First photos</button>
    <button className="button--secondary" disabled={offset + files.length >= total || busy || !files.length} onClick={() => { setChosen(''); setOffset(offset + files.length); }}>More photos</button>
    <button className="button" disabled={!chosen || busy} onClick={() => {
      const file = files.find(item => item.id === chosen);
      if (!file) return;
      setBusy(true); setError(false);
      void Promise.resolve(onPick(file)).then(onClose).catch(() => setError(true)).finally(() => setBusy(false));
    }}>{label}</button>
    <button className="button--secondary" disabled={busy} onClick={onClose}>Cancel</button>
    {error && <p role="alert">Could not load or save the photo. Try again.</p>}
  </section>;
}

export function NewPhotoPiece({ onCreated, onClose }: { onCreated: (slug: string) => void; onClose: () => void }) {
  const { getToken } = useAuth();
  return <PhotoPicker label="New photo piece" onClose={onClose} onPick={async file => {
    const token = await getToken();
    if (!token) throw new Error('sign_in');
    const result = await requestJson<{ piece: { slug: string } }>('/api/photo/pieces', token, 'POST', { fileId: file.id });
    onCreated(result.piece.slug);
  }} />;
}
