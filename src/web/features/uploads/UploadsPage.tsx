import { UPLOAD_SIZE_LABEL, uploadDeleteWarning } from '../../../core/uploadRules.js';
import { confirmUpload } from './uploadsApi';
import { useAuth } from '@clerk/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { MAX_UPLOAD_BYTES } from '../../../core/uploadRules.js';

type UploadRole = 'image' | 'model' | 'audio';
const detailFieldStyle: React.CSSProperties = {
  display: 'block', width: '100%', minHeight: 44, padding: '10px 12px',
  marginTop: 6, font: 'inherit', color: 'inherit', background: 'var(--panel)',
  border: '1px solid var(--line)', borderRadius: 8, boxSizing: 'border-box',
};
type UploadedFile = {
  id: string;
  name: string;
  role: UploadRole;
  sizeBytes: number;
  createdAt: string;
  access: string;
  title: string | null;
  altText: string | null;
  state: 'draft' | 'ready';
  usedIn: { title: string; status: 'draft' | 'active' | 'archived' }[];
};
type UploadsApiError = Error & { status: number; code: string };
type UploadsApi = {
  fetchUploads(token: string, deleteId?: string): Promise<UploadedFile[] | void>;
  uploadFile(token: string, file: File, role: UploadRole): Promise<void>;
};

function isApiError(error: unknown): error is UploadsApiError {
  return error instanceof Error && 'status' in error && 'code' in error;
}

function messageFor(error: unknown): string {
  if (isApiError(error) && error.status === 413) return `That file is larger than ${UPLOAD_SIZE_LABEL}.`;
  if (isApiError(error) && error.code === 'role_mismatch') return 'That file does not match your choice. Pick the other kind, or another file.';
  if (isApiError(error) && error.code === 'model_not_single_file') return 'This model points to other files. Export it as a single .glb file and upload that.';
  if (isApiError(error) && error.code === 'storage_unavailable') return 'Uploads are not available right now.';
  if (isApiError(error) && (error.code === 'wrong_type' || error.code === 'invalid')) return 'That file is not a PNG, JPEG, GIF, WebP, GLB or glTF, so it was not uploaded.';
  return 'We could not upload this. Try again.';
}

function formatSize(size: number): string {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}


export default function UploadsPage({ api }: { api: UploadsApi }) {
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const navigate = useNavigate();
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [role, setRole] = useState<UploadRole | ''>('');
  const [selected, setSelected] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState('');
  const [confirmId, setConfirmId] = useState('');
  const [title, setTitle] = useState('');
  const [altText, setAltText] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState('');
  const [askingId, setAskingId] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const keepButton = useRef<HTMLButtonElement>(null);
  const deletedMessage = useRef<HTMLParagraphElement>(null);
  const returnFocusTo = useRef('');

  // The pressed button leaves the page, so the focus is placed by hand for keyboard users.
  useEffect(() => {
    if (askingId) keepButton.current?.focus();
    else if (returnFocusTo.current) {
      document.getElementById(`delete-${returnFocusTo.current}`)?.focus();
      returnFocusTo.current = '';
    }
  }, [askingId, deleteFailed]);
  useEffect(() => { if (deleted) deletedMessage.current?.focus(); }, [deleted]);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      setFiles(await api.fetchUploads(token) ?? []);
    } catch (error) {
      if (isApiError(error) && error.status === 401) navigate('/sign-in');
      else setLoadError(true);
    } finally { setLoading(false); }
  }, [api, getToken, navigate]);

  useEffect(() => {
    if (isLoaded && !isSignedIn) navigate('/sign-in');
    else if (isLoaded && isSignedIn) void load();
  }, [isLoaded, isSignedIn, load, navigate]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || !role || uploading) return;
    setUploadMessage('');
    if (selected.size > MAX_UPLOAD_BYTES) { setUploadMessage(`That file is larger than ${UPLOAD_SIZE_LABEL}.`); return; }
    const extension = selected.name.split('.').pop()?.toLowerCase();
    if ((role === 'image' && ['glb', 'gltf'].includes(extension ?? '')) || (role === 'model' && ['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(extension ?? ''))) {
      setUploadMessage('That file does not match your choice. Pick the other kind, or another file.');
      return;
    }
    setUploading(true);
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      await api.uploadFile(token, selected, role);
      setSelected(null);
      setRole('');
      const input = document.getElementById('uploads-file') as HTMLInputElement | null;
      if (input) input.value = '';
      await load();
      setUploadMessage(role === 'audio' ? 'Uploaded. Your audio is ready.' : 'Uploaded. Confirm the file with a title and alt text.');
    } catch (error) {
      if (isApiError(error) && error.status === 401) navigate('/sign-in');
      else setUploadMessage(messageFor(error));
    } finally { setUploading(false); }
  }

  function openConfirm(file: UploadedFile) {
    setConfirmId(file.id);
    setTitle(file.title ?? '');
    setAltText(file.altText ?? '');
    setConfirmError('');
    setAskingId('');
  }

  async function confirm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || !altText.trim() || confirming) return;
    setConfirming(true);
    setConfirmError('');
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      await confirmUpload(token, confirmId, title, altText);
      setConfirmId('');
      await load();
    } catch (error) {
      if (isApiError(error) && error.status === 401) navigate('/sign-in');
      else setConfirmError('We could not confirm this file. Check the title and alt text and try again.');
    } finally { setConfirming(false); }
  }

  function ask(id: string) {
    setDeleteFailed(false);
    setConfirmId('');
    setDeleted(false);
    setAskingId(id);
  }

  function keep() {
    returnFocusTo.current = askingId;
    setDeleteFailed(false);
    setAskingId('');
  }

  async function deleteFile(id: string) {
    setDeleting(true);
    setDeleteFailed(false);
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      await api.fetchUploads(token, id);
      setFiles((current) => current.filter((file) => file.id !== id));
      setAskingId('');
      setUploadMessage('');
      setDeleted(true);
    } catch (error) {
      if (isApiError(error) && error.status === 401) navigate('/sign-in');
      else setDeleteFailed(true);
    } finally { setDeleting(false); }
  }

  if (!isLoaded || loading) return <main className="uploads page-shell"><p role="status">Loading</p></main>;
  if (!isSignedIn) return null;

  return <main className="uploads page-shell">
    <div className="uploads__topline"><Link to="/workspace">Back to your workspace</Link></div>
    <h1>Your files</h1>
    <form className="uploads__form" onSubmit={(event) => void submit(event)}>
      <fieldset className="uploads__roles">
        <legend>What are you uploading?</legend>
        <label className="uploads__choice"><input type="radio" name="upload-role" value="image" checked={role === 'image'} onChange={() => setRole('image')} />Picture (PNG, JPEG, GIF or WebP)</label>
        <label className="uploads__choice"><input type="radio" name="upload-role" value="audio" checked={role === 'audio'} onChange={() => setRole('audio')} />Audio (MP3, WAV or Ogg)</label>
        <label className="uploads__choice"><input type="radio" name="upload-role" value="model" checked={role === 'model'} onChange={() => setRole('model')} />3D model (GLB or glTF)</label>
      </fieldset>
      <label className="uploads__file-label" htmlFor="uploads-file">Choose a file</label>
      <input id="uploads-file" className="uploads__file" type="file" accept="audio/mpeg,audio/wav,audio/ogg,.mp3,.wav,.ogg,image/png,image/jpeg,image/gif,image/webp,.png,.jpg,.jpeg,.gif,.webp,.glb,.gltf,model/gltf-binary,model/gltf+json" onChange={(event) => setSelected(event.currentTarget.files?.[0] ?? null)} />
      <p className="uploads__limit">Up to {UPLOAD_SIZE_LABEL} per file.</p>
      <button className="button" type="submit" disabled={!role || !selected || uploading}>{uploading ? 'Uploading…' : 'Upload'}</button>
      {uploadMessage && <p className={uploadMessage.startsWith('Uploaded.') ? 'uploads__success' : 'uploads__error'} role={uploadMessage.startsWith('Uploaded.') ? 'status' : 'alert'}>{uploadMessage}</p>}
    </form>
    <p className="uploads__privacy">A file stays private until you publish a piece that uses it.</p>
    <section className="uploads__list" aria-labelledby="uploads-list-heading">
      <h2 id="uploads-list-heading">Your files</h2>
      {deleted && <p className="uploads__success" role="status" tabIndex={-1} ref={deletedMessage}>File deleted.</p>}
      {loadError ? <div className="uploads__load-error" role="alert"><p>We could not load this. Try again.</p></div>
        : files.length === 0 ? <p className="uploads__empty">You have no files yet.</p>
          : <ul>{files.map((file) => <li className="uploads__row" key={file.id}>
            {file.role === 'image' ? <img className="uploads__thumbnail" src={`/files/${encodeURIComponent(file.id)}?access=${encodeURIComponent(file.access)}`} alt="" /> : <span className="uploads__model">{file.role === 'audio' ? 'Audio' : '3D model'}</span>}
            <div className="uploads__details"><strong>{file.title || file.name}</strong><span>{file.role === 'image' ? 'Picture' : file.role === 'audio' ? 'Audio' : '3D model'}</span><span>{file.role !== 'audio' && (file.state === 'ready' ? 'Ready' : 'Draft')}</span><span>{formatSize(file.sizeBytes)}</span><time dateTime={file.createdAt}>{new Date(file.createdAt).toLocaleDateString()}</time><p className="uploads__used">{file.usedIn.length === 0 ? 'Not used in any piece.' : `Used in: ${file.usedIn.map((piece) => piece.title).join(', ')}`}</p></div>
            {file.role !== 'audio' && confirmId !== file.id && <button className="button--secondary uploads__delete" type="button" onClick={() => openConfirm(file)}>{file.state === 'ready' ? 'Edit details' : 'Confirm file'}</button>}
            {confirmId === file.id && <form className="uploads__question" onSubmit={event => void confirm(event)}>
              <label style={{ width: '100%' }}>Title<input required maxLength={120} value={title} onChange={event => setTitle(event.target.value)} style={detailFieldStyle} /></label>
              <label style={{ width: '100%' }}>Alt text<textarea required maxLength={500} value={altText} onChange={event => setAltText(event.target.value)} style={detailFieldStyle} /></label>
              {confirmError && <p className="uploads__error" role="alert">{confirmError}</p>}
              <button className="button" type="submit" disabled={confirming}>Save details</button>
              <button className="button--secondary" type="button" disabled={confirming} onClick={() => setConfirmId('')}>Cancel</button>
            </form>}
            {askingId === file.id ? (
              <div className="uploads__question" role="group" aria-labelledby={`delete-question-${file.id}`}>
                <p id={`delete-question-${file.id}`}>{uploadDeleteWarning(file.usedIn)}</p>
                {deleteFailed && <p className="uploads__error" role="alert">We could not delete this. Try again.</p>}
                <button className="button" type="button" aria-describedby={`delete-question-${file.id}`} disabled={deleting} onClick={() => void deleteFile(file.id)}>Delete</button>
                <button className="button--secondary" type="button" aria-describedby={`delete-question-${file.id}`} disabled={deleting} ref={keepButton} onClick={keep}>Keep it</button>
              </div>
            ) : (
              <button className="button--secondary uploads__delete" type="button" id={`delete-${file.id}`} aria-label={`Delete ${file.name}`} disabled={deleting} onClick={() => ask(file.id)}>Delete</button>
            )}
          </li>)}</ul>}
    </section>
  </main>;
}
