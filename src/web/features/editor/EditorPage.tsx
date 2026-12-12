import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useAuth } from '@clerk/react';
import type { ComponentType, MouseEvent } from 'react';
type EditorState = { htmlCode: string; cssCode: string; generatedCode: string };
type EditorVersion = EditorState & { id: number; versionNumber: number; parentVersionId: number | null; createdAt: string };
type EditorView = { piece: { slug: string; title: string; status: 'draft' | 'active' | 'archived' }; version: EditorState & { id: number; versionNumber: number }; versions: EditorVersion[] };
type Api = {
  read(token: string, slug: string): Promise<EditorView>;
  rename(token: string, slug: string, title: string): Promise<{ piece: EditorView['piece'] }>;
  save(token: string, slug: string, baseVersionId: number, state: EditorState): Promise<EditorView>;
  undo(token: string, slug: string): Promise<EditorView>;
  restore(token: string, slug: string, versionId: number): Promise<EditorView>;
  remove(token: string, slug: string, versionId: number): Promise<void>;
};
type PreviewProps = { title: string; srcDoc: string; onUndo: () => void };
function isApiError(error: unknown): error is Error & { status: number; code: string } { return error instanceof Error && 'status' in error && 'code' in error; }
const blank: EditorState = { htmlCode: '', cssCode: '', generatedCode: '' };
const same = (a: EditorState, b: EditorState) => a.htmlCode === b.htmlCode && a.cssCode === b.cssCode && a.generatedCode === b.generatedCode;
const tabs = [
  { key: 'htmlCode', title: 'HTML' }, { key: 'cssCode', title: 'CSS' }, { key: 'generatedCode', title: 'JS' },
] as const;
const targets = ['Background', 'Visual object', 'Audio', 'Overlay', 'Settings', 'HTML', 'CSS', 'JS'];

export default function EditorPage({ api, Preview, makePreviewDocument }: { api: Api; Preview: ComponentType<PreviewProps>; makePreviewDocument: (state: EditorState, title: string) => string }) {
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
  const dirty = !same(state, saved);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      const result = await api.read(token, slug);
      setView(result); setState(result.version); setSaved(result.version); setTitle(result.piece.title);
    } catch (cause) {
      if (isApiError(cause) && cause.status === 401) navigate('/sign-in');
      else setError(isApiError(cause) && cause.status === 404 ? 'not_found' : 'failure');
    } finally { setLoading(false); }
  }, [api, getToken, navigate, slug]);

  useEffect(() => { if (isLoaded && !isSignedIn) navigate('/sign-in'); else if (isLoaded && isSignedIn) void load(); }, [isLoaded, isSignedIn, load, navigate]);
  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [dirty]);
  useEffect(() => {
    const timer = window.setTimeout(() => setPreviewSrcDoc(makePreviewDocument(state, title)), 250);
    return () => window.clearTimeout(timer);
  }, [makePreviewDocument, state, title]);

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
        <Preview title={title} srcDoc={previewSrcDoc} onUndo={() => void undo()} />
        <section className="editor__prompt"><label htmlFor="editor-prompt">Describe the change</label><textarea id="editor-prompt" disabled placeholder="AI editing arrives in a later release." /><label htmlFor="editor-target">Target</label><select id="editor-target" value={target} onChange={(event) => { setTarget(event.target.value); if (event.target.value === 'HTML') setTab('htmlCode'); if (event.target.value === 'CSS') setTab('cssCode'); if (event.target.value === 'JS') setTab('generatedCode'); }}>
          {targets.map((item, index) => <option key={item} value={item} disabled={index < 5}>{item}</option>)}
        </select><p>AI editing arrives in a later release.</p></section>
      </div>
      <div className="editor__right">
        <section className="editor__code" aria-label="Code view"><div className="editor__tabs" role="tablist">{tabs.map((item) => <button key={item.key} role="tab" aria-selected={tab === item.key} onClick={() => { setTab(item.key); setTarget(item.title); }}>{item.title}</button>)}</div>
          <textarea aria-label={`${currentTab.title} code`} spellCheck={false} value={state[tab]} onChange={(event) => setState((value) => ({ ...value, [tab]: event.target.value }))} />
        </section>
        <div className="editor__actions"><button className="button" disabled={!dirty || busy} onClick={() => void save()}>Save</button><button className="button--secondary" disabled={busy || !view.versions.some((item) => item.id === view.version.id && item.parentVersionId !== null)} onClick={() => void undo()}>Undo</button><Link className="button--secondary" to={`/workspace/piece/${encodeURIComponent(slug)}/publish`} onClick={leave}>Publish…</Link></div>
        <section className="editor__versions"><h2>Earlier versions</h2><ul>{view.versions.filter((item) => item.id !== view.version.id).map((version) => <li key={version.id}><span>Version {version.versionNumber} · {new Date(version.createdAt).toLocaleString()}</span><button className="button--secondary" disabled={busy} onClick={() => void restore(version.id)}>Restore</button><button className="button--secondary" disabled={busy} onClick={() => void remove(version.id)}>Remove</button></li>)}</ul></section>
      </div>
    </div>
  </main>;
}
