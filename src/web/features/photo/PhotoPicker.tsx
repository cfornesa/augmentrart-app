import { useAuth } from '@clerk/react';
import { useEffect, useRef, useState } from 'react';
import { makePieceSlug } from '../../../core/pieceRules.js';
import { FILE_ALT_LIMIT, FILE_TITLE_LIMIT, LIBRARY_PAGE_SIZE, MAX_UPLOAD_BYTES } from '../../../core/uploadRules.js';
import { fetchPickerPage, type PickerFile } from '../../components/MediaPicker.js';
import { ApiError, requestJson } from '../../request.js';

export function PhotoPicker({ onPick, onCreate, onClose, label }: {
  onPick?: (file: PickerFile) => void | Promise<void>;
  onCreate?: (file: PickerFile, title: string, slug: string) => Promise<void>; onClose: () => void; label: string;
}) {
  const { getToken } = useAuth();
  const dialog = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [selected, setSelected] = useState<PickerFile | null>(null);
  const [pieceTitle, setPieceTitle] = useState('Photo piece');
  const [slug, setSlug] = useState(makePieceSlug('Photo piece'));
  const [slugEdited, setSlugEdited] = useState(false);
  const [files, setFiles] = useState<PickerFile[]>([]);
  const [offset, setOffset] = useState(0);
  const [total, setTotal] = useState(0);
  const [revision, refresh] = useState(0);
  const [draft, setDraft] = useState<{ id: string; name: string } | null>(null);
  const [title, setTitle] = useState('');
  const [alt, setAlt] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement as HTMLElement | null;
    element?.showModal();
    return () => { element?.close(); opener?.focus(); };
  }, []);

  useEffect(() => {
    let live = true;
    setLoading(true);
    void (async () => {
      const token = await getToken();
      if (!token) throw new Error('sign_in');
      const page = await fetchPickerPage(token, { kind: 'image', state: 'ready', offset });
      if (live) {
        setFiles(page.files.filter(file => file.role === 'image' && file.state === 'ready'));
        setTotal(page.total);
      }
    })().catch(() => { if (live) setError('Could not load photos. Try again.'); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [getToken, offset, revision]);

  async function token() {
    const value = await getToken();
    if (!value) throw new Error('sign_in');
    return value;
  }

  async function upload(file: File) {
    if (busy || draft) return;
    setError('');
    if (file.size > MAX_UPLOAD_BYTES) { setError('That picture is too large.'); if (fileInput.current) fileInput.current.value = ''; return; }
    setBusy(true);
    try {
      const query = new URLSearchParams({ role: 'image', name: file.name });
      const response = await fetch(`/api/uploads?${query}`, {
        method: 'POST', headers: { Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/octet-stream' }, body: file,
      });
      const result = await response.json() as { file?: { id: string; name?: string; originalName?: string }; error?: string };
      if (!response.ok || !result.file?.id) throw new ApiError(response.status, result.error ?? 'upload_failed');
      setDraft({ id: result.file.id, name: result.file.name ?? result.file.originalName ?? file.name });
      setTitle(''); setAlt('');
    } catch (cause) {
      if (fileInput.current) fileInput.current.value = '';
      setError(cause instanceof ApiError && cause.code === 'possible_duplicate'
        ? 'A picture with that name and size already exists. Try a different file.'
        : 'Could not upload that picture. Try another file.');
    } finally { setBusy(false); }
  }

  async function confirm(event: React.FormEvent) {
    event.preventDefault();
    if (!draft || busy || !title.trim() || !alt.trim()) return;
    setBusy(true); setError('');
    try {
      await requestJson(`/api/uploads/${encodeURIComponent(draft.id)}/details`, await token(), 'POST',
        { title, description: '', altText: alt });
      setDraft(null); setOffset(0); refresh(n => n + 1);
      if (fileInput.current) fileInput.current.value = '';
    } catch { setError('Could not save the title and alt text. Try again.'); }
    finally { setBusy(false); }
  }

  async function pick(file: PickerFile) {
    if (busy || draft) return;
    if (onCreate) { setSelected(file); setError(''); return; }
    setBusy(true); setError('');
    try { await onPick?.(file); onClose(); }
    catch { setError('Could not save the photo choice. Try again.'); }
    finally { setBusy(false); }
  }

  async function create(event: React.FormEvent) {
    event.preventDefault();
    if (!selected || !onCreate || busy) return;
    setBusy(true); setError('');
    try { await onCreate(selected, pieceTitle, slug); onClose(); }
    catch (cause) {
      setError(cause instanceof ApiError && cause.code === 'slug_taken' ? 'That address is taken.'
        : cause instanceof ApiError && cause.field === 'slug' ? 'That address has an invalid format.'
        : cause instanceof ApiError && cause.code === 'duplicate_title' ? 'That title is already used.'
        : 'Could not create the photo piece. Try again.');
    } finally { setBusy(false); }
  }

  return <dialog ref={dialog} className="photo-picker" aria-label={label === 'Change photo' ? 'Choose a photo' : label} aria-modal="true"
    onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
    <h2>{label === 'Change photo' ? 'Choose a photo' : label}</h2>
    {error && <p role="alert">{error}</p>}
    {selected && onCreate ? <form className="photo-picker__confirm" onSubmit={event => void create(event)}>
      <p>{selected.name}</p>
      <label>Title<input required maxLength={80} value={pieceTitle} onChange={event => {
        setPieceTitle(event.target.value);
        if (!slugEdited) setSlug(makePieceSlug(event.target.value));
      }} /></label>
      <label>Address<input value={slug} onChange={event => { setSlugEdited(true); setSlug(event.target.value); setError(''); }} /></label>
      <button className="button" disabled={busy || !pieceTitle.trim()}>Create photo piece</button>
      <button type="button" className="button--secondary" disabled={busy} onClick={() => { setSelected(null); setError(''); }}>Choose another photo</button>
    </form> : <>
    <label className="photo-picker__upload">Upload a picture
      <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/gif,image/webp" disabled={busy || Boolean(draft)}
        onChange={event => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
        }} />
    </label>
    {draft && <form className="photo-picker__confirm" onSubmit={event => void confirm(event)}>
      <h3>Confirm {draft.name}</h3>
      <label>Title<input required maxLength={FILE_TITLE_LIMIT} value={title} onChange={event => setTitle(event.target.value)} /></label>
      <label>Alt text<input required maxLength={FILE_ALT_LIMIT} value={alt} onChange={event => setAlt(event.target.value)} /></label>
      <button className="button" disabled={busy || !title.trim() || !alt.trim()}>Confirm photo</button>
    </form>}
    {loading && <p role="status">Loading photos</p>}
    {!loading && !files.length && <p>No ready photos yet.</p>}
    <div className="photo-picker__grid">
      {files.map(file => <button key={file.id} className="photo-picker__tile" disabled={busy || Boolean(draft)}
        onClick={() => void pick(file)}>
        <img src={`/files/${encodeURIComponent(file.id)}?access=${encodeURIComponent(file.access)}`} alt="" />
        <span>{file.title || file.name}</span>
      </button>)}
    </div>
    {total > LIBRARY_PAGE_SIZE && <nav className="photo-picker__pages" aria-label="Photo pages">
      {offset > 0 && <button className="button--secondary" disabled={busy || loading}
        onClick={() => { setError(''); setOffset(n => Math.max(0, n - LIBRARY_PAGE_SIZE)); }}>Previous photos</button>}
      {offset + LIBRARY_PAGE_SIZE < total && <button className="button--secondary" disabled={busy || loading}
        onClick={() => { setError(''); setOffset(n => n + LIBRARY_PAGE_SIZE); }}>More photos</button>}
    </nav>}
    </>}
    <button className="button--secondary" disabled={busy} onClick={onClose}>Cancel</button>
  </dialog>;
}

export function NewPhotoPiece({ onCreated, onClose }: { onCreated: (slug: string) => void; onClose: () => void }) {
  const { getToken } = useAuth();
  return <PhotoPicker label="New photo piece" onClose={onClose} onCreate={async (file, title, slug) => {
    const token = await getToken();
    if (!token) throw new Error('sign_in');
    const result = await requestJson<{ piece: { slug: string } }>('/api/photo/pieces', token, 'POST', { fileId: file.id, title, slug });
    onCreated(result.piece.slug);
  }} />;
}
