import { pieceKind } from '../../../core/pieceKind.js';
import { requestJson } from '../../request.js';
import { FILE_ID_BATCH_SIZE } from '../../../core/uploadRules.js';
import { AI_LIMITS, type ReferenceImage } from '../../../core/aiRules.js';
import { applyPlacement } from '../../../core/mediaPlacement.js';
import { incompatibleMedia, mediaIncompatibilityMessage, type MediaRef } from '../../../core/mediaRules.js';
import { resolvePickerFiles, type MediaPickerProps, type PickerFile, type PickerQuery, type PickerPage } from '../../components/MediaPicker.js';
import { referencedFileIds } from '../../../core/pieceDownload.js';
import { DuplicatePieceTitleError, MediaSaveError } from './editorApi.js';
import { instrumentLabel } from '../../../core/sonicPresets.js';
import { AI_SENTENCES, ReferencePicture } from '../../aiSentences.js';
import { VERSION_CODE_LIMIT } from '../../../core/versionRules.js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useAuth } from '@clerk/react';
import type { ComponentType, MouseEvent } from 'react';
import { insertModel, insertPicture } from '../../../core/pieceInsert';
import { CLICK_HELPER_SCRIPT } from '../../../core/clickHelper';
import { hasClickHelper, readSetting, writeSetting, PIECE_SETTINGS, type ClickPlacement } from '../../../core/pieceRegistry';
type EditorState = { htmlCode: string; cssCode: string; generatedCode: string };
type EditorVersion = EditorState & { id: number; versionNumber: number; parentVersionId: number | null; createdAt: string };
type EditorView = { piece: { slug: string; title: string; status: 'draft' | 'active' | 'archived' }; version: EditorState & { id: number; versionNumber: number; thumbnailFileId?: string | null; mediaRefs?: MediaRef[] }; versions: EditorVersion[] };
type EditorFile = PickerFile;
type Api = {
  files(token: string, query: PickerQuery): Promise<PickerPage>;
  read(token: string, slug: string): Promise<EditorView>;
  rename(token: string, slug: string, title: string): Promise<{ piece: EditorView['piece'] }>;
  save(token: string, slug: string, baseVersionId: number, state: EditorState, refs?: MediaRef[]): Promise<EditorView>;
  edit(token: string, slug: string, baseVersionId: number, target: string, prompt: string, image?: ReferenceImage): Promise<EditorView>;
  undo(token: string, slug: string): Promise<EditorView>;
  restore(token: string, slug: string, versionId: number): Promise<EditorView>;
  remove(token: string, slug: string, versionId: number): Promise<void>;
  aiStatus(token: string): Promise<{ configured: boolean; remainingToday?: number }>;
  repairClicks(token: string, slug: string, baseVersionId: number): Promise<EditorView>;
};
type PreviewProps = { moving?: string | null; onPlace?: (x: number, y: number) => void; onCancelMove?: () => void; title: string; srcDoc: string; hasEarlier: boolean; onUndo: () => void; onLeave: (event: MouseEvent<HTMLAnchorElement>) => void };

function isApiError(error: unknown): error is Error & { status: number; code: string } { return error instanceof Error && 'status' in error && 'code' in error; }
const blank: EditorState = { htmlCode: '', cssCode: '', generatedCode: '' };
const same = (a: EditorState, b: EditorState) => a.htmlCode === b.htmlCode && a.cssCode === b.cssCode && a.generatedCode === b.generatedCode;
const tabs = [
  { key: 'htmlCode', title: 'HTML' }, { key: 'cssCode', title: 'CSS' }, { key: 'generatedCode', title: 'JS' },
] as const;
const targets = [
  { id: 'background', label: 'Background' }, { id: 'visual-object', label: 'Picture or shape' },
  { id: 'audio', label: 'Sound' }, { id: 'overlay', label: 'Text or overlay' },
  { id: 'settings', label: 'Settings' }, { id: 'html', label: 'Layout (HTML)' },
  { id: 'css', label: 'Style (CSS)' }, { id: 'js', label: 'Behaviour (JS)' },
];
const editSentences: Record<string, string> = {
  ...AI_SENTENCES,
  ai_no_change: 'The AI could not make that change. Nothing changed. Try naming the part differently.',
  piece_too_large: 'This piece is too large for AI changes. You can still edit the code.',
  too_large: 'This piece is too large for AI changes. You can still edit the code.',
  stale: 'This piece changed in another window.',
  connection: 'We lost the connection. Check your workspace before trying again.',
  needs_click_repair: 'Use Make clicks land where I click first.',
};
// Words only. Which values exist, and how they are read and written, is core's to say.
const clickPlaces: [ClickPlacement, string][] = [['exact', 'Exactly where I click'], ['top', 'In the top part'], ['middle', 'In the middle'], ['bottom', 'In the bottom part']];
// The settings element as the editor's HTML holds it now, for reading only.
const settingsLine = (html: string) => new DOMParser().parseFromString(html, 'text/html').getElementById('augmentrart-settings')?.outerHTML.replace(' hidden=""', ' hidden');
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

export default function EditorPage({ api, Preview, Picker, PhotoPicker, makePreviewDocument, thumbnails, Tile }: { PhotoPicker?: ComponentType<{ onPick: (file: PickerFile) => void; onClose: () => void; label: string }>; api: Api; Preview: ComponentType<PreviewProps>; Picker: ComponentType<MediaPickerProps>; makePreviewDocument: (state: EditorState, title: string, access?: Record<string, string>) => string;
  thumbnails: { capture(token: string, id: number, code: EditorState, title: string, access: Record<string, string>, forceTile?: boolean, slug?: string): Promise<string | null>; url(token: string, id: number): Promise<string | null> };
  Tile: ComponentType<{ url?: string | null }> }) {
  const { slug = '' } = useParams();
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const navigate = useNavigate();
  const [view, setView] = useState<EditorView | null>(null);
  const [changingPhoto, setChangingPhoto] = useState(false);
  const [state, setState] = useState<EditorState>(blank);
  const [saved, setSaved] = useState<EditorState>(blank);
  const [title, setTitle] = useState('');
  const [tab, setTab] = useState<(typeof tabs)[number]['key']>('htmlCode');
  const [target, setTarget] = useState('html');
  const [image, setImage] = useState<ReferenceImage>();
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [duplicateTitle, setDuplicateTitle] = useState('');
  const [editError, setEditError] = useState('');
  const [previewSrcDoc, setPreviewSrcDoc] = useState('');
  const [files, setFiles] = useState<EditorFile[] | null>(null);
  const [filesFailed, setFilesFailed] = useState(false);
  const [filesChecked, setFilesChecked] = useState(0);
  const [audioFiles, setAudioFiles] = useState<EditorFile[]>([]);
  const [audioTotal, setAudioTotal] = useState(0);
  const [audioLoaded, setAudioLoaded] = useState(false);
  const [audioFailed, setAudioFailed] = useState(false);
  const [picking, setPicking] = useState(false);
  const [refs, setRefs] = useState<MediaRef[]>([]);
  const [savedRefs, setSavedRefs] = useState<MediaRef[]>([]);
  const [refusal, setRefusal] = useState('');
  const [aiOff, setAiOff] = useState(false);
  const [runsLeft, setRunsLeft] = useState<number | null>(null);
  const [moving, setMoving] = useState<string | null>(null);
  const [fixing, setFixing] = useState(false);
  const [clickError, setClickError] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const captureAttempts = useRef(new Set<number>());
  const dirty = !same(state, saved) || JSON.stringify(refs) !== JSON.stringify(savedRefs);
  const access = useMemo(() => Object.fromEntries((files ?? []).map((file) => [file.id, file.access])), [files]);
  const fileIds = useMemo(() => JSON.stringify([...new Set([...referencedFileIds(state), ...refs.map(ref => ref.fileId)])]), [state, refs]);
  const loadPage = useCallback(async (query: PickerQuery) => {
    const token = await getToken();
    if (!token) throw new Error('sign_in');
    return api.files(token, query);
  }, [api, getToken]);

  useEffect(() => {
    let live = true;
    setThumbnailUrl(null);
    if (view?.version.thumbnailFileId) void (async () => {
      const token = await getToken();
      if (token) { const url = await thumbnails.url(token, view.version.id); if (live) setThumbnailUrl(url); }
    })().catch(() => {});
    return () => { live = false; };
  }, [view?.version.id, view?.version.thumbnailFileId, getToken, thumbnails]);

  // The save has already returned. Capture and upload never hold up editor actions.
  const captureSaved = useCallback((next: EditorView, token: string) => {
    if (next.version.thumbnailFileId) return;
    if (captureAttempts.current.has(next.version.id)) return;
    captureAttempts.current.add(next.version.id);
    void thumbnails.capture(token, next.version.id, next.version, next.piece.title, access, false, next.piece.slug).then(id => {
      if (id) setView(current => current?.version.id === next.version.id
        ? { ...current, version: { ...current.version, thumbnailFileId: id.replace(/^title-tile:/, '') } } : current);
    }).catch(() => {});
  }, [access, thumbnails]);

  useEffect(() => {
    if (!view || view.piece.status !== 'active' || view.version.thumbnailFileId || !filesChecked) return;
    let live = true;
    void getToken().then(token => { if (live && token) captureSaved(view, token); }).catch(() => {});
    return () => { live = false; };
  }, [view, filesChecked, getToken, captureSaved]);

  // A failed read leaves the files already held; the editor works without them.
  const loadFiles = useCallback(async () => {
    setFilesFailed(false);
    try {
      const token = await getToken();
      if (!token) return;
      const next = await resolvePickerFiles(query => api.files(token, query), JSON.parse(fileIds) as string[]);
      setFiles((current) => mergeFiles(current, next));
    } catch { setFilesFailed(true); }
    finally { setFilesChecked((value) => value + 1); }
  }, [api, getToken, fileIds]);

  useEffect(() => { void loadFiles(); }, [loadFiles]);

  async function loadAudio(more = false) {
    setAudioFailed(false);
    try {
      const page = await loadPage({ kind: 'audio', state: 'ready', limit: FILE_ID_BATCH_SIZE, offset: more ? audioFiles.length : 0 });
      setAudioFiles(current => more ? [...current, ...page.files.filter(file => !current.some(held => held.id === file.id))] : page.files);
      setAudioTotal(page.total); setAudioLoaded(true);
    } catch { setAudioFailed(true); }
  }

  const load = useCallback(async () => {
    setLoading(true); setError(''); setEditError(''); setClickError('');
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      const result = await api.read(token, slug);
      // A failed status read leaves the button on; the repair call itself still answers.
      void api.aiStatus(token).then((status) => { setAiOff(!status.configured); setRunsLeft(status.remainingToday ?? null); }).catch(() => {});
      setView(result); setState(result.version); setSaved(result.version); setRefs(result.version.mediaRefs ?? []); setSavedRefs(result.version.mediaRefs ?? []); setTitle(result.piece.title);
    } catch (cause) {
      if (isApiError(cause) && cause.status === 401) navigate('/sign-in');
      else setError(isApiError(cause) && cause.code === 'no_artist' ? 'no_artist' : isApiError(cause) && cause.status === 404 ? 'not_found' : 'failure');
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
    const timer = window.setTimeout(() => setPreviewSrcDoc(makePreviewDocument(applyPlacement(state, refs), title, access)), 250);
    return () => window.clearTimeout(timer);
  }, [access, makePreviewDocument, state, title, refs]);
  useEffect(() => {
    if (!files?.length) return;
    const soonest = Math.min(...files.map((file) => expiresAt(file.access)));
    // At least a minute between reads, also after a failure or with a wrong device clock.
    const delay = Number.isFinite(soonest) ? Math.min(2_147_483_647, Math.max(60_000, soonest - Date.now() - TOKEN_MARGIN)) : 60_000;
    const timer = window.setTimeout(() => void loadFiles(), delay);
    return () => window.clearTimeout(timer);
  }, [files, filesChecked, loadFiles]);

  async function withToken(action: (token: string) => Promise<void>) {
    setBusy(true); setError(''); setDuplicateTitle(''); setEditError(''); setClickError(''); setMessage('');
    try { const token = await getToken(); if (!token) { navigate('/sign-in'); return; } await action(token); }
    catch (cause) {
      if (cause instanceof MediaSaveError) {
        setRefusal(mediaIncompatibilityMessage(cause.problem)); setPicking(true);
      }
      else if (cause instanceof DuplicatePieceTitleError) { setDuplicateTitle(cause.title); }
      else if (isApiError(cause) && cause.status === 409 && cause.code === 'stale') setError('stale');
      else if (isApiError(cause) && cause.status === 413) setError('too_large');
      else setError('failure');
    } finally { setBusy(false); }
  }
  async function save() {
    if (!view || !dirty) return;
    if ([state.htmlCode, state.cssCode, state.generatedCode].some(code => code.length > VERSION_CODE_LIMIT)) { setError('code_limit'); return; }
    await withToken(async (token) => {
      const next = await api.save(token, slug, view.version.id, state, refs);
      setRefusal(''); setView(next); setState(next.version); setSaved(next.version); setRefs(next.version.mediaRefs ?? []); setSavedRefs(next.version.mediaRefs ?? []); captureSaved(next, token); setMessage(`Saved as version ${next.version.versionNumber}.`);
    });
  }
  async function refreshRuns() {
    try {
      const token = await getToken();
      if (!token) return;
      const status = await api.aiStatus(token);
      setAiOff(!status.configured); setRunsLeft(status.remainingToday ?? null);
    } catch { /* Keep the last known count. */ }
  }
  async function changeIt() {
    if (!view || dirty || busy || !prompt.trim()) return;
    setBusy(true); setEditError(''); setClickError(''); setMessage('');
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      let request = prompt;
      if (target === 'settings' && /audio|sound|loop|music/i.test(prompt)) {
        const matchesById = new Map<string, EditorFile>();
        const words = [...new Set(prompt.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])];
        for (const word of words) {
          if (word.length > 120) continue;
          let offset = 0, total = 1;
          while (offset < total) {
            const page = await api.files(token, { kind: 'audio', q: word, offset });
            total = page.total; offset += 24;
            for (const file of page.files) if (prompt.toLowerCase().includes(file.name.toLowerCase())) matchesById.set(file.id, file);
          }
        }
        const matches = [...matchesById.values()];
        if (matches.length === 1) request += ` (Uploaded audio reference /files/${matches[0]!.id})`;
      }
      const next = await api.edit(token, slug, view.version.id, target, request, image);
      setView(next); setState(next.version); setSaved(next.version); setRefs(next.version.mediaRefs ?? []); setSavedRefs(next.version.mediaRefs ?? []); captureSaved(next, token);
      setImage(undefined); setPrompt(''); setMessage(`Changed. Saved as version ${next.version.versionNumber}. Undo takes it back.`);
    } catch (cause) {
      const code = isApiError(cause) ? cause.code : 'connection';
      setEditError(code);
    } finally { setBusy(false); void refreshRuns(); }
  }
  async function fixClicks() {
    if (!view || dirty || busy || aiOff) return;
    setBusy(true); setFixing(true); setEditError(''); setClickError(''); setMessage('');
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      const next = await api.repairClicks(token, slug, view.version.id);
      setView(next); setState(next.version); setSaved(next.version); setRefs(next.version.mediaRefs ?? []); setSavedRefs(next.version.mediaRefs ?? []); captureSaved(next, token);
      setMessage(`Fixed. Saved as version ${next.version.versionNumber}. Undo takes it back.`);
    } catch (cause) {
      setClickError(isApiError(cause) ? cause.code : 'connection');
    } finally { setBusy(false); setFixing(false); void refreshRuns(); }
  }
  function add(file: PickerFile) {
    if (busy || file.role === 'audio' || file.state !== 'ready' || refs.some(ref => ref.fileId === file.id)) return;
    const next = (file.role === 'model' ? insertModel : insertPicture)(state, { id: file.id, name: file.altText ?? file.title ?? file.name });
    const problem = incompatibleMedia(state, next, [{ fileId: file.id, title: file.title ?? file.name, role: file.role }]);
    if (problem) { setRefusal(mediaIncompatibilityMessage(problem)); return; }
    setRefusal(''); setMessage('');
    setFiles(current => [...(current ?? []).filter(item => item.id !== file.id), file]);
    setState(next); setRefs(current => [...current, { fileId: file.id, intent: '', sortOrder: current.length }]);
    setMessage('Added to the piece. Save to keep it.');
    window.requestAnimationFrame(() => document.getElementById('intent-media-' + file.id)?.focus());
  }
  function togglePicker() {
    if (!picking) void loadFiles();
    setPicking(!picking); setRefusal('');
  }
  async function undo() {
    await withToken(async (token) => {
      const next = await api.undo(token, slug); setView(next); setState(next.version); setSaved(next.version); setRefs(next.version.mediaRefs ?? []); setSavedRefs(next.version.mediaRefs ?? []); captureSaved(next, token); setMessage('');
    });
  }
  async function restore(versionId: number) {
    await withToken(async (token) => {
      const next = await api.restore(token, slug, versionId); setView(next); setState(next.version); setSaved(next.version); setRefs(next.version.mediaRefs ?? []); setSavedRefs(next.version.mediaRefs ?? []); captureSaved(next, token); setMessage(`Restored as version ${next.version.versionNumber}.`);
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
  if (error === 'no_artist') return <main className="editor page-shell"><p>Set up your artist page first.</p><Link to="/account">Go to your account</Link></main>;
  if (error === 'not_found') return <main className="editor page-shell"><p>We could not find that.</p><Link to="/workspace">Back to your workspace</Link></main>;
  if (!view) return <main className="editor page-shell"><p role="alert">We could not load this piece.</p></main>;
  const fixed = message.startsWith('Fixed.');
  const settings = settingsLine(state.htmlCode);

  return <main className="editor page-shell">
    <header className="editor__header"><Link to="/workspace" onClick={leave}>Back to your workspace</Link><div><input aria-label="Piece title" value={title} onChange={(event) => { setTitle(event.target.value); setDuplicateTitle(''); }} onBlur={() => void rename()} /><span>{view.piece.status === 'active' ? 'Published' : view.piece.status === 'archived' ? 'Archived' : 'Draft'}</span></div></header>
    {error === 'stale' && <aside className="editor__notice" role="alert"><span>This piece changed in another window.</span><button className="button--secondary" onClick={() => void load()}>Load the latest</button></aside>}
    {error === 'code_limit' && <p role="alert">{`Each code field can hold at most ${VERSION_CODE_LIMIT.toLocaleString('en-US')} characters.`}</p>}
    {error === 'too_large' && <p role="alert">This piece is too large to save.</p>}
    {duplicateTitle && <p role="alert">You already have a piece called {duplicateTitle}. Choose another title.</p>}
    {error === 'failure' && <p role="alert">We could not save this. Try again.</p>}
    {message && !fixed && <p className="editor__success" role="status">{message}</p>}
    <div className="editor__columns">
      <div className="editor__left">
        <Tile url={thumbnailUrl} />
        <Preview moving={moving ? (files?.find(file => file.id === moving)?.title ?? files?.find(file => file.id === moving)?.name ?? 'file') : null}
          onCancelMove={() => { if (moving) document.getElementById('move-media-' + moving)?.focus(); setMoving(null); }}
          onPlace={(x, y) => {
            if (!moving) return;
            setRefs(current => current.map(ref => ref.fileId === moving && ref.placement && ref.placement.layer !== 'background'
              ? { ...ref, placement: { ...ref.placement, x, y } } : ref));
            document.getElementById('move-media-' + moving)?.focus();
            setMoving(null); setMessage(`Position ${x}% across, ${y}% down. Save to keep it.`);
          }}
          title={title} srcDoc={previewSrcDoc} hasEarlier={hasEarlier} onUndo={() => void undo()} onLeave={leave} />
        {readSetting(state.htmlCode, 'piece-type') === 'photo' && <section aria-label="Photo">
          <button className="button--secondary" disabled={busy || dirty} onClick={() => setChangingPhoto(true)}>Change photo</button>
          {dirty && <p>Save your changes before changing the photo.</p>}
          {changingPhoto && PhotoPicker && <PhotoPicker label="Change photo" onClose={() => setChangingPhoto(false)} onPick={async file => {
            if (!view) throw new Error('missing_piece');
            const token = await getToken();
            if (!token) throw new Error('sign_in');
            setBusy(true);
            try {
              const next = await requestJson<EditorView>(`/api/photo/pieces/${encodeURIComponent(slug)}/change`, token, 'POST',
                { fileId: file.id, baseVersionId: view.version.id });
              setView(next); setState(next.version); setSaved(next.version);
              setRefs(next.version.mediaRefs ?? []); setSavedRefs(next.version.mediaRefs ?? []);
              captureSaved(next, token); setMessage(`Saved as version ${next.version.versionNumber}.`);
            } finally { setBusy(false); }
          }} />}
        </section>}
        <section className="editor__prompt" aria-label="Change one part">
          {!aiOff && runsLeft !== null && <p>You have {runsLeft} of {AI_LIMITS.dailyPerArtist} runs left. Each run comes back 24 hours after you use it.</p>}
          <label htmlFor="editor-prompt">Describe the change</label>
          <textarea id="editor-prompt" placeholder="Name the part, for example: make the big circle slower." value={prompt} disabled={busy || dirty} onChange={(event) => { setPrompt(event.target.value); setMessage(''); setEditError(''); }} />
          <ReferencePicture image={image} onChange={setImage} disabled={busy || dirty} id="editor-reference" />
          <div className="editor__target-row"><div className="editor__target-control"><label htmlFor="editor-target">What should change</label>
          <select id="editor-target" value={target} disabled={busy || dirty} onChange={(event) => {
            const next = event.target.value; setTarget(next);
            if (next === 'html') setTab('htmlCode'); if (next === 'css') setTab('cssCode'); if (next === 'js') setTab('generatedCode');
          }}>
            {targets.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select></div>
          <button className="button" disabled={busy || dirty || !prompt.trim()} onClick={() => void changeIt()}>{busy && !fixing ? 'Changing…' : message.startsWith('Changed.') ? 'Changed' : 'Change it'}</button></div>
          {dirty && <p>Save your changes first.</p>}
          {view.piece.status === 'active' && <p>This piece is published. A change shows to visitors at once.</p>}
          {busy && !fixing && <p role="status">Changing your piece. This can take a few minutes.</p>}
          {editError && <p className="editor__edit-error" role="alert">{editSentences[editError] ?? 'We could not do that. Try again.'}{editError === 'stale' && <> <button className="button--secondary" onClick={() => void load()}>Load the latest</button></>}</p>}
        </section>
        <section className="editor__clicks" aria-labelledby="editor-controls-heading">
          <h2 id="editor-controls-heading">Controls</h2>
          <p>Published pieces appear in the platform room. Turn off “Show in the platform room” to keep this piece out of the room. It stays on your artist page and in the gallery.</p>
          {PIECE_SETTINGS.filter(item => item.key !== 'piece-type' && (item.key !== 'drawing' || readSetting(state.htmlCode, 'piece-type') === 'photo' || pieceKind(state) === '2d') && (item.key !== 'visitor-editing' || readSetting(state.htmlCode, 'piece-type') === 'photo' || pieceKind(state) === '3d') && item.key !== 'click-placement' && (!('publishedOnly' in item) || view?.piece.status === 'active')).map(item => (
            <div key={item.key}>
              <label htmlFor={`control-${item.key}`}>{'immersive' in item ? `Immersive · ${item.name}` : item.name}</label>
              {item.key === 'drawing' ? <select id="control-drawing" disabled={busy} value={readSetting(state.htmlCode, 'drawing')}
                onChange={event => { const value = event.target.value; setState(current => ({ ...current, htmlCode: writeSetting(current.htmlCode, value, 'drawing') })); setMessage(''); }}>
                <option value="off">No one</option><option value="owner">Only me</option>
                <option value="signed-in">Signed-in people</option><option value="anyone">Anyone</option>
              </select> : item.key === 'recurring-audio' ? <select id="control-recurring-audio" disabled={busy}
                value={readSetting(state.htmlCode, item.key)} onFocus={() => { if (!audioLoaded) void loadAudio(); }}
                onChange={event => { const value = event.target.value; setState(current => ({ ...current, htmlCode: writeSetting(current.htmlCode, value, 'recurring-audio') })); setMessage(''); }}>
                <option value="">None</option>
                {audioFiles.map(file => <option key={file.id} value={`/files/${file.id}`}>{file.name}</option>)}
                {readSetting(state.htmlCode, item.key) && !audioFiles.some(file => `/files/${file.id}` === readSetting(state.htmlCode, item.key)) && <option value={readSetting(state.htmlCode, item.key)}>{files?.find(file => `/files/${file.id}` === readSetting(state.htmlCode, item.key))?.name ?? 'Current audio'}</option>}
              </select> : <select id={`control-${item.key}`} disabled={busy} value={readSetting(state.htmlCode, item.key)}
                onChange={event => {
                  const value = event.target.value;
                  setState(current => ({ ...current, htmlCode: writeSetting(current.htmlCode, value, item.key) }));
                  setMessage('');
                }}>
                {item.values.map(value => <option key={value} value={value}>{item.key === 'sound-instrument' ? instrumentLabel(value) : value === '' ? 'None' : value === 'same' ? 'Same as regular' : value.includes(',') ? value.split(',').join(' → ') : value === '2d' ? '2D' : value === '3d' ? '3D' : value[0].toUpperCase() + value.slice(1)}</option>)}
              </select>}
              {item.key === 'recurring-audio' && audioLoaded && audioFiles.length < audioTotal &&
                <button className="button--secondary" disabled={busy} onClick={() => void loadAudio(true)}>Show more audio</button>}
              {item.key === 'recurring-audio' && audioFailed && <button className="button--secondary" onClick={() => void loadAudio()}>Try again</button>}
            </div>
          ))}
        </section>
        <section className="editor__clicks" aria-labelledby="editor-clicks-heading">
          <h2 id="editor-clicks-heading">Clicks</h2>
          {hasClickHelper(state.generatedCode) ? <>
            <label htmlFor="editor-click-place">Where new things appear when you click</label>
            <select id="editor-click-place" value={readSetting(state.htmlCode)} disabled={busy} onChange={(event) => {
              const value = event.target.value as ClickPlacement; setState((current) => ({ ...current, htmlCode: writeSetting(current.htmlCode, value) })); setMessage('');
            }}>
              {clickPlaces.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </> : <>
            <button className="button" disabled={busy || dirty || aiOff} onClick={() => void fixClicks()}>Make clicks land where I click</button>
            <p>Uses one AI run and saves a new version.</p>
            {dirty && <p>Save your changes first.</p>}
            {aiOff && <p>{editSentences.ai_not_configured}</p>}
          </>}
          {fixing && <p role="status">Fixing where clicks land. This can take a few minutes.</p>}
          {fixed && <p className="editor__success" role="status">{message}</p>}
          {clickError && <p className="editor__edit-error" role="alert">{clickError === 'ai_no_change' ? 'The AI could not fix the clicks. Nothing changed. Try again.' : editSentences[clickError] ?? 'We could not do that. Try again.'}{clickError === 'stale' && <> <button className="button--secondary" onClick={() => void load()}>Load the latest</button></>}</p>}
          <details className="editor__platform">
            <summary>Platform code</summary>
            <p>Added by the platform when the piece runs. Not stored in your piece.</p>
            <pre aria-label="Click helper script" tabIndex={0}>{CLICK_HELPER_SCRIPT}</pre>
            {settings ? <pre aria-label="Settings element" tabIndex={0}>{settings}</pre> : <p>No settings element yet. The platform reads the value as: Exactly where I click.</p>}
          </details>
        </section>
      </div>
      <div className="editor__right">
        <section className="editor__code" aria-label="Code view"><div className="editor__tabs" role="tablist">{tabs.map((item) => <button key={item.key} role="tab" aria-selected={tab === item.key} disabled={busy} onClick={() => { setTab(item.key); setTarget(item.key === 'htmlCode' ? 'html' : item.key === 'cssCode' ? 'css' : 'js'); }}>{item.title}</button>)}</div>
          <textarea aria-label={`${currentTab.title} code`} spellCheck={false} readOnly={busy} value={state[tab]} onChange={(event) => { setState((value) => ({ ...value, [tab]: event.target.value })); setEditError(''); }} />
        </section>
        <div className="editor__actions"><button className="button" disabled={!dirty || busy} onClick={() => void save()}>Save</button><button className="button--secondary" disabled={busy || !hasEarlier} onClick={() => void undo()}>Undo</button><Link className="button--secondary" to={`/workspace/piece/${encodeURIComponent(slug)}/publish`} onClick={leave}>Publish…</Link><button className="button--secondary editor__add" disabled={busy} aria-expanded={picking} aria-controls="editor-picker" onClick={togglePicker}>Add media</button></div>
        {dirty && <p className="editor__hint">Save to keep your changes.</p>}
        {picking && <Picker moving={moving} onMove={setMoving} placementCode={state} loadPage={loadPage} files={files} failed={filesFailed} disabled={busy} refs={refs} refusal={refusal}
          onPick={add} onRefsChange={next => { setRefs(next); setMessage(''); }} onRetry={() => void loadFiles()}
          onClose={() => { setMoving(null); setPicking(false); setRefusal(''); }} onLeave={leave} />}
        <section className="editor__versions"><h2>Earlier versions</h2><ul>{view.versions.filter((item) => item.id !== view.version.id).map((version) => <li key={version.id}><span>Version {version.versionNumber} · {new Date(version.createdAt).toLocaleString()}</span><button className="button--secondary" disabled={busy} onClick={() => void restore(version.id)}>Restore</button><button className="button--secondary" disabled={busy} onClick={() => void remove(version.id)}>Remove</button></li>)}</ul></section>
      </div>
    </div>
  </main>;
}
