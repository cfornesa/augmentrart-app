import { FILE_SEARCH_LIMIT, FILE_TITLE_LIMIT, FILE_DESCRIPTION_LIMIT, FILE_ALT_LIMIT } from '../../../core/uploadRules.js';
import { UPLOAD_SIZE_LABEL, uploadDeleteWarning, uploadReplaceWarning } from '../../../core/uploadRules.js';
import { fetchLibrary, LIBRARY_PAGE_SIZE, replaceUploadContent, restoreUpload, updateFileDetails } from './uploadsApi';
import { FileStatusBadge } from '../../components/FileStatusBadge';
import { useAuth } from '@clerk/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { MAX_UPLOAD_BYTES } from '../../../core/uploadRules.js';

type UploadRole = 'image' | 'model' | 'audio';
const detailFieldStyle: React.CSSProperties = {
  display: 'block', width: '100%', minHeight: 44, padding: '10px 12px',
  marginTop: 6, font: 'inherit', color: 'inherit', background: 'var(--panel)',
  border: '1px solid #897d9b', borderRadius: 8, boxSizing: 'border-box',
};
type UploadedFile = {
  id: string;
  name: string;
  role: UploadRole;
  sizeBytes: number;
  createdAt: string;
  access: string;
  title: string | null;
  description: string;
  altText: string | null;
  state: 'draft' | 'ready';
  usedIn: { title: string; status: 'draft' | 'active' | 'archived' }[];
  hasPrevious: boolean;
};
type UploadsApiError = Error & { status: number; code: string };
type UploadsApi = {
  deleteUpload(token: string, id: string): Promise<void>;
  uploadFile(token: string, file: File, role: UploadRole, again?: boolean): Promise<void>;
};

function isApiError(error: unknown): error is UploadsApiError {
  return error instanceof Error && 'status' in error && 'code' in error;
}

function messageFor(error: unknown, role?: UploadRole, replacing = false): string {
  if (isApiError(error) && error.status === 413) return `That file is larger than ${UPLOAD_SIZE_LABEL}.`;
  if (isApiError(error) && error.code === 'role_mismatch') return replacing ? 'That file must match the kind of the current file.' : 'That file does not match your choice. Pick the other kind, or another file.';
  if (isApiError(error) && error.code === 'possible_duplicate') return 'possible_duplicate';
  if (isApiError(error) && error.code === 'model_not_single_file') return 'This model points to other files. Export it as a single .glb file and upload that.';
  if (isApiError(error) && error.code === 'storage_unavailable') return 'Uploads are not available right now.';
  if (isApiError(error) && (error.code === 'wrong_type' || error.code === 'invalid')) return role === 'audio' ? 'Choose an MP3, WAV or Ogg audio file.' : role === 'model' ? 'Choose a GLB or glTF model file.' : role === 'image' ? 'Choose a PNG, JPEG, GIF or WebP picture.' : 'That file type is not supported.';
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
  const [params, setParams] = useSearchParams();
  const kindValue = params.get('kind');
  const kind = kindValue === 'image' || kindValue === 'model' || kindValue === 'audio' ? kindValue : undefined;
  const state = params.get('state') === 'draft' ? 'draft' : undefined;
  const q = (params.get('q') ?? '').slice(0, FILE_SEARCH_LIMIT);
  const sortValue = params.get('sort');
  const sort = sortValue === 'name' || sortValue === 'size' ? sortValue : 'date';
  const offsetValue = Number(params.get('offset') ?? 0);
  const offset = Number.isSafeInteger(offsetValue) && offsetValue >= 0 ? Math.floor(offsetValue / LIBRARY_PAGE_SIZE) * LIBRARY_PAGE_SIZE : 0;
  const view = params.get('view') === 'list' ? 'list' : 'grid';
  const [revision, setRevision] = useState(0);
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [role, setRole] = useState<UploadRole | ''>('');
  const [selected, setSelected] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState('');
  const [confirmId, setConfirmId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [altText, setAltText] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState('');
  const [duplicateWarning, setDuplicateWarning] = useState(false);
  const [replaceId, setReplaceId] = useState('');
  const [replaceFile, setReplaceFile] = useState<File | null>(null);
  const [replaceError, setReplaceError] = useState('');
  const [replacing, setReplacing] = useState(false);
  const [restoreId, setRestoreId] = useState('');
  const [restoreError, setRestoreError] = useState('');
  const [restoring, setRestoring] = useState(false);
  const replaceInFlight = useRef(false);
  const restoreInFlight = useRef(false);
  const [askingId, setAskingId] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const keepButton = useRef<HTMLButtonElement>(null);
  const safeChoice = useRef<HTMLButtonElement>(null);
  const deletedMessage = useRef<HTMLParagraphElement>(null);
  const returnFocusTo = useRef('');

  // The pressed button leaves the page, so the focus is placed by hand for keyboard users.
  useEffect(() => {
    if (askingId) keepButton.current?.focus();
    else if (replaceId || restoreId) safeChoice.current?.focus();
    else if (returnFocusTo.current) {
      document.getElementById(returnFocusTo.current)?.focus();
      returnFocusTo.current = '';
    }
  }, [askingId, deleteFailed, replaceId, restoreId, confirmId]);
  useEffect(() => { if (deleted) deletedMessage.current?.focus(); }, [deleted]);

  useEffect(() => {
    if (!loading && returnFocusTo.current) {
      document.getElementById(returnFocusTo.current)?.focus();
      returnFocusTo.current = '';
    }
  }, [loading]);

  function changeQuery(changes: Record<string, string | undefined>, replace = false) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value); else next.delete(key);
    }
    setParams(next, { replace });
  }

  const load = useCallback(() => setRevision(value => value + 1), []);

  useEffect(() => {
    if (isLoaded && !isSignedIn) navigate('/sign-in');
  }, [isLoaded, isSignedIn, navigate]);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    let active = true;
    setLoading(true);
    setLoadError(false);
    void (async () => {
      try {
        const token = await getToken();
        if (!active) return;
        if (!token) { navigate('/sign-in'); return; }
        const page = await fetchLibrary(token, { kind, state, q, sort, offset });
        if (!active) return;
        setFiles(page.files);
        setTotal(page.total);
        if (offset > 0 && offset >= page.total) {
          const next = new URLSearchParams(params);
          const last = Math.max(0, Math.ceil(page.total / LIBRARY_PAGE_SIZE) - 1) * LIBRARY_PAGE_SIZE;
          if (last) next.set('offset', String(last)); else next.delete('offset');
          setParams(next, { replace: true });
        }
      } catch (error) {
        if (!active) return;
        if (isApiError(error) && error.status === 401) navigate('/sign-in');
        else setLoadError(true);
      } finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [isLoaded, isSignedIn, getToken, navigate, kind, state, q, sort, offset, revision, params, setParams]);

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
      load();
      setUploadMessage(role === 'audio' ? 'Uploaded. Your audio is ready.' : 'Uploaded. Confirm the file with a title and alt text.');
    } catch (error) {
      if (isApiError(error) && error.status === 401) navigate('/sign-in');
      else if (messageFor(error) === 'possible_duplicate') setDuplicateWarning(true);
      else setUploadMessage(messageFor(error, role));
    } finally { setUploading(false); }
  }

  async function uploadAnyway() {
    if (!selected || !role || uploading) return;
    setUploading(true); setDuplicateWarning(false);
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      await api.uploadFile(token, selected, role, true);
      setSelected(null); setRole('');
      const input = document.getElementById('uploads-file') as HTMLInputElement | null;
      if (input) input.value = '';
      load(); setUploadMessage('Uploaded.');
    } catch (error) { setUploadMessage(messageFor(error, role)); }
    finally { setUploading(false); }
  }

  function openConfirm(file: UploadedFile) {
    setConfirmId(file.id);
    requestAnimationFrame(() => document.getElementById('title-' + file.id)?.focus());
    setTitle(file.title ?? '');
    setDescription(file.description ?? '');
    setAltText(file.altText ?? '');
    setConfirmError('');
    setAskingId('');
  }

  async function confirm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const editing = files.find(file => file.id === confirmId);
    if (!title.trim() || (editing?.role !== 'audio' && !altText.trim()) || confirming) return;
    setConfirming(true);
    setConfirmError('');
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      await updateFileDetails(token, confirmId, title, description, editing?.role === 'audio' ? null : altText);
      setConfirmId('');
      returnFocusTo.current = 'details-' + confirmId;
      setUploadMessage('Saved details.');
      load();
    } catch (error) {
      if (isApiError(error) && error.status === 401) navigate('/sign-in');
      else setConfirmError(editing?.role === 'audio' ? 'We could not save these details. Check the title and description and try again.' : 'We could not save these details. Check the title, description and alt text and try again.');
    } finally { setConfirming(false); }
  }

  async function replace(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!replaceFile || replaceInFlight.current) return;
    replaceInFlight.current = true;
    setReplacing(true);
    setReplaceError('');
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      await replaceUploadContent(token, replaceId, replaceFile);
      returnFocusTo.current = 'replace-' + replaceId; setReplaceId(''); setReplaceFile(null); load();
      setUploadMessage(files.find(file => file.id === replaceId)?.usedIn.some(piece => piece.status === 'active') ? 'File replaced. Visitors see the change at once.' : 'File replaced.');
    } catch (error) { setReplaceError(messageFor(error, files.find(file => file.id === replaceId)?.role, true)); }
    finally { replaceInFlight.current = false; setReplacing(false); }
  }

  async function restore(id: string) {
    if (restoreInFlight.current) return;
    restoreInFlight.current = true;
    setRestoring(true);
    setRestoreError('');
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      await restoreUpload(token, id);
      returnFocusTo.current = 'restore-' + id; setRestoreId(''); load(); setUploadMessage('Previous file restored.');
    } catch { setRestoreError('We could not restore this file. Try again.'); }
    finally { restoreInFlight.current = false; setRestoring(false); }
  }

  function ask(id: string) {
    setDeleteFailed(false);
    setConfirmId('');
    setDeleted(false);
    setAskingId(id);
  }

  function keep() {
    returnFocusTo.current = 'delete-' + askingId;
    setDeleteFailed(false);
    setAskingId('');
  }

  async function deleteFile(id: string) {
    setDeleting(true);
    setDeleteFailed(false);
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      await api.deleteUpload(token, id);
      load();
      setAskingId('');
      setUploadMessage('');
      setDeleted(true);
    } catch (error) {
      if (isApiError(error) && error.status === 401) navigate('/sign-in');
      else setDeleteFailed(true);
    } finally { setDeleting(false); }
  }

  if (!isLoaded) return <main className="uploads page-shell"><p role="status">Loading</p></main>;
  if (!isSignedIn) return null;

  return <main className="uploads page-shell">
    <div className="uploads__topline"><Link to="/workspace">Back to your workspace</Link></div>
    <h1>Media library</h1>
    <form className="uploads__form" onSubmit={(event) => void submit(event)}>
      <fieldset className="uploads__roles" disabled={uploading}>
        <legend>What are you uploading?</legend>
        <label className="uploads__choice"><input type="radio" name="upload-role" value="image" checked={role === 'image'} onChange={() => { setRole('image'); setDuplicateWarning(false); }} />Picture (PNG, JPEG, GIF or WebP)</label>
        <label className="uploads__choice"><input type="radio" name="upload-role" value="audio" checked={role === 'audio'} onChange={() => { setRole('audio'); setDuplicateWarning(false); }} />Audio (MP3, WAV or Ogg)</label>
        <label className="uploads__choice"><input type="radio" name="upload-role" value="model" checked={role === 'model'} onChange={() => { setRole('model'); setDuplicateWarning(false); }} />3D model (GLB or glTF)</label>
      </fieldset>
      <label className="uploads__file-label" htmlFor="uploads-file">Choose a file</label>
      <input id="uploads-file" disabled={uploading} className="uploads__file" type="file" accept="audio/mpeg,audio/wav,audio/ogg,.mp3,.wav,.ogg,image/png,image/jpeg,image/gif,image/webp,.png,.jpg,.jpeg,.gif,.webp,.glb,.gltf,model/gltf-binary,model/gltf+json" onChange={(event) => { setSelected(event.currentTarget.files?.[0] ?? null); setDuplicateWarning(false); }} />
      <p className="uploads__limit">Up to {UPLOAD_SIZE_LABEL} per file.</p>
      <button className="button" type="submit" disabled={!role || !selected || uploading}>{uploading ? 'Uploading…' : 'Upload'}</button>
      <div aria-live="polite" aria-atomic="true">{duplicateWarning && <span>A possible duplicate upload was found.</span>}</div>
      {duplicateWarning && <div className="uploads__question" role="group" aria-label="Possible duplicate upload"><p>This file has the same name and size as one already in your library.</p><button className="button" type="button" disabled={uploading} onClick={() => void uploadAnyway()}>Upload anyway?</button><button className="button--secondary" type="button" onClick={() => setDuplicateWarning(false)}>Keep existing</button></div>}
      {uploadMessage && <p className={uploadMessage === 'possible_duplicate' ? 'uploads__error' : uploadMessage.startsWith('Uploaded.') || uploadMessage.startsWith('Saved') || uploadMessage.startsWith('File replaced') || uploadMessage.startsWith('Previous file') ? 'uploads__success' : 'uploads__error'} role={uploadMessage === 'possible_duplicate' ? 'alert' : uploadMessage.startsWith('Uploaded.') || uploadMessage.startsWith('Saved') || uploadMessage.startsWith('File replaced') || uploadMessage.startsWith('Previous file') ? 'status' : 'alert'}>{uploadMessage}</p>}
    </form>
    <p className="uploads__privacy">A file stays private until you publish a piece that uses it.</p>
    <section className="uploads__list" aria-labelledby="uploads-list-heading">
      <h2 id="uploads-list-heading">Files</h2>
      <div className="library-controls">
        <label>Kind<select aria-label="Kind" value={kind ?? ''} onChange={event => changeQuery({ kind: event.target.value || undefined, offset: undefined })}>
          <option value="">All</option><option value="image">Pictures</option><option value="model">3D models</option><option value="audio">Audio</option>
        </select></label>
        <label>State<select aria-label="State" value={state ?? ''} onChange={event => changeQuery({ state: event.target.value || undefined, offset: undefined })}>
          <option value="">All states</option><option value="draft">Needs confirm</option>
        </select></label>
        <label>Search files<input type="search" maxLength={FILE_SEARCH_LIMIT} value={q} onChange={event => changeQuery({ q: event.target.value || undefined, offset: undefined }, true)} /></label>
        <label>Sort by<select aria-label="Sort by" value={sort} onChange={event => changeQuery({ sort: event.target.value, offset: undefined })}>
          <option value="date">Date</option><option value="name">Name</option><option value="size">Size</option>
        </select></label>
        <div className="library-view" role="group" aria-label="View">
          <button type="button" className="button--secondary" aria-pressed={view === 'grid'} onClick={() => changeQuery({ view: 'grid' })}>Grid</button>
          <button type="button" className="button--secondary" aria-pressed={view === 'list'} onClick={() => changeQuery({ view: 'list' })}>List</button>
        </div>
      </div>
      <p aria-live="polite" className="library-count">{loading ? 'Loading files…' : `${total} ${total === 1 ? 'file' : 'files'}`}</p>
      {deleted && <p className="uploads__success" role="status" tabIndex={-1} ref={deletedMessage}>File deleted.</p>}
      {loading && !files.length ? null : loadError ? <div className="uploads__load-error" role="alert"><p>We could not load this. Try again.</p><button className="button--secondary" onClick={load}>Try again</button></div>
        : files.length === 0 ? <p className="uploads__empty">{kind || state || q ? 'No files match these choices.' : 'You have no files yet.'}</p>
          : <ul className={`library-files library-files--${view}`}>{files.map((file) => <li className="uploads__row" key={file.id}>
            {file.role === 'image' ? <img loading="lazy" className="uploads__thumbnail" src={`/files/${encodeURIComponent(file.id)}?access=${encodeURIComponent(file.access)}`} alt="" /> : <span className="uploads__model">{file.role === 'audio' ? 'Audio' : '3D model'}</span>}
            <div className="uploads__details"><strong>{file.title || file.name}</strong>{file.title && file.title !== file.name && <span className="uploads__filename">{file.name}</span>}<span>{file.role === 'image' ? 'Picture' : file.role === 'audio' ? 'Audio' : '3D model'}</span><FileStatusBadge state={file.state} audio={file.role === 'audio'} /><span>{formatSize(file.sizeBytes)}</span><time dateTime={file.createdAt}>{new Date(file.createdAt).toLocaleDateString()}</time><p className="uploads__used">{file.usedIn.length === 0 ? 'Not used in any piece.' : `Used in: ${file.usedIn.map((piece) => piece.title).join(', ')}`}</p></div>
            {confirmId !== file.id && <button className="button--secondary uploads__delete" type="button" id={`details-${file.id}`} aria-label={`${file.state === 'ready' ? 'Edit details' : 'Add details'} for ${file.name}`} onClick={() => openConfirm(file)}>{file.state === 'ready' ? 'Edit details' : 'Add details'}</button>}
            {confirmId === file.id && <form className="uploads__question" onSubmit={event => void confirm(event)}>
              <label style={{ width: '100%' }}>Title<input id={`title-${file.id}`} required maxLength={FILE_TITLE_LIMIT} value={title} onChange={event => setTitle(event.target.value)} style={detailFieldStyle} /></label>
              <label style={{ width: '100%' }}>Description<textarea maxLength={FILE_DESCRIPTION_LIMIT} value={description} onChange={event => setDescription(event.target.value)} style={detailFieldStyle} /></label>
              {file.role !== 'audio' && <label style={{ width: '100%' }}>Alt text<textarea required maxLength={FILE_ALT_LIMIT} value={altText} onChange={event => setAltText(event.target.value)} style={detailFieldStyle} /></label>}
              {confirmError && <p className="uploads__error" role="alert">{confirmError}</p>}
              <button className="button" type="submit" disabled={confirming}>Save details</button>
              <button className="button--secondary" type="button" disabled={confirming} onClick={() => { returnFocusTo.current = 'details-' + file.id; setConfirmId(''); }}>Cancel</button>
            </form>}
            <button className="button--secondary uploads__delete" type="button" id={`replace-${file.id}`} aria-label={`Replace file ${file.name}`} onClick={() => document.getElementById(`replace-file-${file.id}`)?.click()}>Replace file</button>
            <input id={`replace-file-${file.id}`} className="uploads__replace-input" type="file" tabIndex={-1} aria-label={`Choose replacement for ${file.name}`} onChange={event => { setReplaceFile(event.currentTarget.files?.[0] ?? null); event.currentTarget.value = ''; setReplaceId(file.id); setReplaceError(''); }} />
            {replaceId === file.id && <form className="uploads__question" onSubmit={event => void replace(event)}>
              <p>{uploadReplaceWarning(file.usedIn)}{file.role !== 'audio' ? ` Check the current alt text: ${file.altText ?? 'none set'}.` : ''}</p>
              {replaceFile && <p>Selected: {replaceFile.name}</p>}
              {replaceError && <p className="uploads__error" role="alert">{replaceError}</p>}
              <button className="button" type="submit" disabled={!replaceFile || replacing}>Replace file</button>
              <button className="button--secondary" ref={safeChoice} type="button" disabled={replacing} onClick={() => { returnFocusTo.current = 'replace-' + file.id; setReplaceId(''); setReplaceFile(null); }}>Keep current file</button>
            </form>}
            {file.hasPrevious && restoreId !== file.id && <button className="button--secondary uploads__delete" type="button" id={`restore-${file.id}`} aria-label={`Restore previous file for ${file.name}`} onClick={() => setRestoreId(file.id)}>Restore previous file</button>}
            {restoreId === file.id && <div className="uploads__question" role="group" aria-labelledby={`restore-question-${file.id}`}>
              <p id={`restore-question-${file.id}`}>Restore the previous file? This swaps the current file into the previous slot, so you can undo this restore.</p>
              {restoreError && <p className="uploads__error" role="alert">{restoreError}</p>}
              <button className="button" type="button" disabled={restoring} onClick={() => void restore(file.id)}>Restore previous file</button>
              <button className="button--secondary" ref={safeChoice} type="button" disabled={restoring} onClick={() => { returnFocusTo.current = 'restore-' + file.id; setRestoreId(''); }}>Keep current file</button>
            </div>}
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
      {!loadError && total > 0 && <nav className="library-pages" aria-label="File pages">
        <button className="button--secondary" aria-disabled={offset === 0} onClick={() => { if (!offset) return; returnFocusTo.current = 'library-previous'; changeQuery({ offset: offset > LIBRARY_PAGE_SIZE ? String(offset - LIBRARY_PAGE_SIZE) : undefined }); }} id="library-previous">Previous</button>
        <span>Page {Math.floor(offset / LIBRARY_PAGE_SIZE) + 1} of {Math.ceil(total / LIBRARY_PAGE_SIZE)}</span>
        <button className="button--secondary" aria-disabled={offset + LIBRARY_PAGE_SIZE >= total} onClick={() => { if (offset + LIBRARY_PAGE_SIZE >= total) return; returnFocusTo.current = 'library-next'; changeQuery({ offset: String(offset + LIBRARY_PAGE_SIZE) }); }} id="library-next">Next</button>
      </nav>}
    </section>
  </main>;
}
