import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useAuth } from '@clerk/react';
import type { ComponentType, MouseEvent } from 'react';
import { insertModel, insertPicture } from '../../../core/pieceInsert';
type EditorState = { htmlCode: string; cssCode: string; generatedCode: string };
type EditorVersion = EditorState & { id: number; versionNumber: number; parentVersionId: number | null; createdAt: string };
type EditorView = { piece: { slug: string; title: string; status: 'draft' | 'active' | 'archived' }; version: EditorState & { id: number; versionNumber: number }; versions: EditorVersion[] };
type EditorFile = { id: string; name: string; role: 'image' | 'model'; access: string };
type Api = {
  files(token: string): Promise<EditorFile[]>;
  read(token: string, slug: string): Promise<EditorView>;
  rename(token: string, slug: string, title: string): Promise<{ piece: EditorView['piece'] }>;
  save(token: string, slug: string, baseVersionId: number, state: EditorState): Promise<EditorView>;
  undo(token: string, slug: string): Promise<EditorView>;
  restore(token: string, slug: string, versionId: number): Promise<EditorView>;
  remove(token: string, slug: string, versionId: number): Promise<void>;
};
type PreviewProps = { title: string; srcDoc: string; hasEarlier: boolean; onUndo: () => void; onLeave: (event: MouseEvent<HTMLAnchorElement>) => void };
type PickerProps = { role: EditorFile['role']; files: EditorFile[] | null; failed: boolean; disabled: boolean; onAdd: (file: EditorFile) => void; onRetry: () => void; onClose: () => void; onLeave: (event: MouseEvent<HTMLAnchorElement>) => void };
function isApiError(error: unknown): error is Error & { status: number; code: string } { return error instanceof Error && 'status' in error && 'code' in error; }
const blank: EditorState = { htmlCode: '', cssCode: '', generatedCode: '' };
const same = (a: EditorState, b: EditorState) => a.htmlCode === b.htmlCode && a.cssCode === b.cssCode && a.generatedCode === b.generatedCode;
const tabs = [
  { key: 'htmlCode', title: 'HTML' }, { key: 'cssCode', title: 'CSS' }, { key: 'generatedCode', title: 'JS' },
] as const;
const targets = ['Background', 'Visual object', 'Audio', 'Overlay', 'Settings', 'HTML', 'CSS', 'JS'];
// A token starts with its expiry time. Fetch a new one this long before it ends.
const TOKEN_MARGIN = 5 * 60 * 1000;
const expiresAt = (access: string) => Number(access.split('.')[0]);
// Keep a token that still has time left, so the preview does not restart for nothing.
function mergeFiles(current: EditorFile[] | null, next: EditorFile[]): EditorFile[] {
  return next.map((file) => {
    const held = current?.find((item) => item.id === file.id);
    return held && expiresAt(held.access) - Date.now() > TOKEN_MARGIN ? { ...file, access: held.access } : file;
  });
}

export default function EditorPage({ api, Preview, Picker, makePreviewDocument }: { api: Api; Preview: ComponentType<PreviewProps>; Picker: ComponentType<PickerProps>; makePreviewDocument: (state: EditorState, title: string, access?: Record<string, string>) => string }) {
  const { slug = '' } = useParams();
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const navigate = useNavigate();
  const [view, setView] = useState<EditorView | null>(null);
  const [state, setState] = useState<EditorState>(blank);
  const [saved, setSaved] = useState<EditorState>(blank);
  const [title, setTitle] = useState('');
  const [tab, setTab] = useState<(typeof tabs)[number]['key']>('htmlCode');
  const [target, setTarget] = useState('HTML');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [previewSrcDoc, setPreviewSrcDoc] = useState('');
  const [files, setFiles] = useState<EditorFile[] | null>(null);
  const [filesFailed, setFilesFailed] = useState(false);
  const [filesChecked, setFilesChecked] = useState(0);
  const [picking, setPicking] = useState<EditorFile['role'] | null>(null);
  const dirty = !same(state, saved);
  const access = useMemo(() => Object.fromEntries((files ?? []).map((file) => [file.id, file.access])), [files]);

  // A failed read leaves the files already held; the editor works without them.
  const loadFiles = useCallback(async () => {
    setFilesFailed(false);
    try {
      const token = await getToken();
      if (!token) return;
      const next = await api.files(token);
      setFiles((current) => mergeFiles(current, next));
    } catch { setFilesFailed(true); }
    finally { setFilesChecked((value) => value + 1); }
  }, [api, getToken]);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      const [result] = await Promise.all([api.read(token, slug), loadFiles()]);
      setView(result); setState(result.version); setSaved(result.version); setTitle(result.piece.title);
    } catch (cause) {
      if (isApiError(cause) && cause.status === 401) navigate('/sign-in');
      else setError(isApiError(cause) && cause.status === 404 ? 'not_found' : 'failure');
    } finally { setLoading(false); }
  }, [api, getToken, loadFiles, navigate, slug]);

  useEffect(() => { if (isLoaded && !isSignedIn) navigate('/sign-in'); else if (isLoaded && isSignedIn) void load(); }, [isLoaded, isSignedIn, load, navigate]);
  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [dirty]);
  useEffect(() => {
    const timer = window.setTimeout(() => setPreviewSrcDoc(makePreviewDocument(state, title, access)), 250);
    return () => window.clearTimeout(timer);
  }, [access, makePreviewDocument, state, title]);
  useEffect(() => {
    if (!files?.length) return;
    const soonest = Math.min(...files.map((file) => expiresAt(file.access)));
    // At least a minute between reads, also after a failure or with a wrong device clock.
    const timer = window.setTimeout(() => void loadFiles(), Math.max(60_000, soonest - Date.now() - TOKEN_MARGIN));
    return () => window.clearTimeout(timer);
  }, [files, filesChecked, loadFiles]);

  async function withToken(action: (token: string) => Promise<void>) {
    setBusy(true); setError(''); setMessage('');
    try { const token = await getToken(); if (!token) { navigate('/sign-in'); return; } await action(token); }
    catch (cause) {
      if (isApiError(cause) && cause.status === 409 && cause.code === 'stale') setError('stale');
      else if (isApiError(cause) && cause.status === 413) setError('too_large');
      else setError('failure');
    } finally { setBusy(false); }
  }
  async function save() {
    if (!view || !dirty) return;
    await withToken(async (token) => {
      const next = await api.save(token, slug, view.version.id, state);
      setView(next); setState(next.version); setSaved(next.version); setMessage(`Saved as version ${next.version.versionNumber}.`);
    });
  }
  async function add(file: EditorFile) {
    if (!view || dirty) return;
    await withToken(async (token) => {
      const next = await api.save(token, slug, view.version.id, (file.role === 'model' ? insertModel : insertPicture)(state, file));
      setView(next); setState(next.version); setSaved(next.version); setPicking(null); setMessage(`Added. Saved as version ${next.version.versionNumber}.`);
    });
  }
  function togglePicker(role: EditorFile['role']) {
    if (picking !== role) void loadFiles();
    setPicking(picking === role ? null : role);
  }
  async function undo() {
    await withToken(async (token) => {
      const next = await api.undo(token, slug); setView(next); setState(next.version); setSaved(next.version); setMessage('');
    });
  }
  async function restore(versionId: number) {
    await withToken(async (token) => {
      const next = await api.restore(token, slug, versionId); setView(next); setState(next.version); setSaved(next.version); setMessage(`Restored as version ${next.version.versionNumber}.`);
    });
  }
  async function remove(versionId: number) {
    if (!window.confirm('Remove this earlier version?')) return;
    await withToken(async (token) => { await api.remove(token, slug, versionId); setView(await api.read(token, slug)); });
  }
  async function rename() {
    if (!view || title.trim() === view.piece.title || !title.trim()) return;
    await withToken(async (token) => { const result = await api.rename(token, slug, title.trim()); setView({ ...view, piece: result.piece }); setTitle(result.piece.title); });
  }
  function leave(event: MouseEvent<HTMLAnchorElement>) {
    if (dirty && !window.confirm('Leave with unsaved changes?')) event.preventDefault();
  }

  const currentTab = useMemo(() => tabs.find((item) => item.key === tab)!, [tab]);
  const hasEarlier = Boolean(view?.versions.some((item) => item.id === view.version.id && item.parentVersionId !== null));
  if (!isLoaded || loading) return <main className="editor page-shell"><p role="status">Loading</p></main>;
  if (!isSignedIn) return null;
  if (error === 'not_found') return <main className="editor page-shell"><p>We could not find that.</p><Link to="/workspace">Back to your workspace</Link></main>;
  if (!view) return <main className="editor page-shell"><p role="alert">We could not load this piece.</p><button className="button--secondary" onClick={() => void load()}>Try again</button></main>;

  return <main className="editor page-shell">
    <header className="editor__header"><Link to="/workspace" onClick={leave}>Back to your workspace</Link><div><input aria-label="Piece title" value={title} onChange={(event) => setTitle(event.target.value)} onBlur={() => void rename()} /><span>{view.piece.status === 'active' ? 'Published' : view.piece.status === 'archived' ? 'Archived' : 'Draft'}</span></div></header>
    {error === 'stale' && <aside className="editor__notice" role="alert"><span>This piece changed in another window.</span><button className="button--secondary" onClick={() => void load()}>Load the latest</button></aside>}
    {error === 'too_large' && <p role="alert">This piece is too large to save.</p>}
    {error === 'failure' && <p role="alert">We could not save this. Try again.</p>}
    {message && <p className="editor__success" role="status">{message}</p>}
    <div className="editor__columns">
      <div className="editor__left">
        <Preview title={title} srcDoc={previewSrcDoc} hasEarlier={hasEarlier} onUndo={() => void undo()} onLeave={leave} />
        <section className="editor__prompt"><label htmlFor="editor-prompt">Describe the change</label><textarea id="editor-prompt" disabled placeholder="AI editing arrives in a later release." /><label htmlFor="editor-target">Target</label><select id="editor-target" value={target} onChange={(event) => { setTarget(event.target.value); if (event.target.value === 'HTML') setTab('htmlCode'); if (event.target.value === 'CSS') setTab('cssCode'); if (event.target.value === 'JS') setTab('generatedCode'); }}>
          {targets.map((item, index) => <option key={item} value={item} disabled={index < 5}>{item}</option>)}
        </select><p>AI editing arrives in a later release.</p></section>
      </div>
      <div className="editor__right">
        <section className="editor__code" aria-label="Code view"><div className="editor__tabs" role="tablist">{tabs.map((item) => <button key={item.key} role="tab" aria-selected={tab === item.key} onClick={() => { setTab(item.key); setTarget(item.title); }}>{item.title}</button>)}</div>
          <textarea aria-label={`${currentTab.title} code`} spellCheck={false} value={state[tab]} onChange={(event) => setState((value) => ({ ...value, [tab]: event.target.value }))} />
        </section>
        <div className="editor__actions"><button className="button" disabled={!dirty || busy} onClick={() => void save()}>Save</button><button className="button--secondary" disabled={busy || !hasEarlier} onClick={() => void undo()}>Undo</button><Link className="button--secondary" to={`/workspace/piece/${encodeURIComponent(slug)}/publish`} onClick={leave}>Publish…</Link><button className="button--secondary editor__add" disabled={dirty || busy} aria-expanded={picking === 'image'} aria-controls="editor-picker" onClick={() => togglePicker('image')}>Add a picture</button><button className="button--secondary editor__add" disabled={dirty || busy} aria-expanded={picking === 'model'} aria-controls="editor-picker" onClick={() => togglePicker('model')}>Add a 3D model</button></div>
        {dirty && <p className="editor__hint">Save your changes first.</p>}
        {picking && <Picker role={picking} files={files && files.filter((file) => file.role === picking)} failed={filesFailed && !files} disabled={dirty || busy} onAdd={(file) => void add(file)} onRetry={() => void loadFiles()} onClose={() => setPicking(null)} onLeave={leave} />}
        <section className="editor__versions"><h2>Earlier versions</h2><ul>{view.versions.filter((item) => item.id !== view.version.id).map((version) => <li key={version.id}><span>Version {version.versionNumber} · {new Date(version.createdAt).toLocaleString()}</span><button className="button--secondary" disabled={busy} onClick={() => void restore(version.id)}>Restore</button><button className="button--secondary" disabled={busy} onClick={() => void remove(version.id)}>Remove</button></li>)}</ul></section>
      </div>
    </div>
  </main>;
}
