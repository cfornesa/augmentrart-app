import { FILE_ID_BATCH_SIZE } from '../../../core/uploadRules.js';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useAuth } from '@clerk/react';
import { referencedFileIds } from '../../../core/pieceDownload.js';

type PublishingPiece = { slug: string; title: string; description: string; status: 'draft' | 'active' | 'archived' };
type Api = {
  read(token: string, slug: string): Promise<PublishingPiece>;
  changeStatus(token: string, slug: string, to: PublishingPiece['status'], description?: string): Promise<PublishingPiece>;
  saveDescription(token: string, slug: string, description: string): Promise<PublishingPiece>;
};

function stateWord(status: PublishingPiece['status']) {
  return status === 'active' ? 'Published' : status === 'archived' ? 'Archived' : 'Draft';
}

type CaptureServices = {
  read(token: string, slug: string): Promise<{ piece: { title: string }; version: { id: number; thumbnailFileId?: string | null; htmlCode: string; cssCode: string; generatedCode: string; mediaRefs?: Array<{ fileId: string }> } }>;
  files(token: string, query: { ids?: string[] }): Promise<{ files: Array<{ id: string; access: string }> }>;
  capture(token: string, id: number, code: { htmlCode: string; cssCode: string; generatedCode: string }, title: string, access: Record<string, string>, forceTile?: boolean, slug?: string): Promise<string | null>;
};

export default function PublishPage({ api, captureServices }: { api: Api; captureServices: CaptureServices }) {
  const { slug = '' } = useParams();
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const navigate = useNavigate();
  const [piece, setPiece] = useState<PublishingPiece | null>(null);
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [captureMessage, setCaptureMessage] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      const result = await api.read(token, slug);
      setPiece(result); setDescription(result.description);
    } catch (cause) {
      if (cause instanceof Error && 'status' in cause && cause.status === 401) navigate('/sign-in');
      else setError(cause instanceof Error && 'code' in cause && cause.code === 'no_artist' ? 'no_artist' : cause instanceof Error && 'status' in cause && cause.status === 404 ? 'not_found' : 'failure');
    } finally { setLoading(false); }
  }, [api, getToken, navigate, slug]);

  useEffect(() => {
    if (isLoaded && !isSignedIn) navigate('/sign-in');
    else if (isLoaded && isSignedIn) void load();
  }, [isLoaded, isSignedIn, load, navigate]);

  async function move(to: PublishingPiece['status'], text: string, nextDescription?: string) {
    setBusy(true); setError(''); setMessage(''); setCaptureMessage('');
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      let thumbnailResult = '';
      if (to === 'active') {
        setCaptureMessage('Making the thumbnail…');
        try {
          const current = await captureServices.read(token, slug);
          if (!current.version.thumbnailFileId) {
            const ids = [...new Set([...referencedFileIds(current.version), ...(current.version.mediaRefs ?? []).map(ref => ref.fileId)])];
            const access: Record<string, string> = {};
            let missingFiles = false;
            try {
              for (let i = 0; i < ids.length; i += FILE_ID_BATCH_SIZE) {
                const files = await captureServices.files(token, { ids: ids.slice(i, i + FILE_ID_BATCH_SIZE) });
                for (const file of files.files) access[file.id] = file.access;
              }
            } catch { missingFiles = true; }
            missingFiles ||= ids.some(id => !access[id]);
            const saved = await captureServices.capture(token, current.version.id, current.version, current.piece.title, access, missingFiles, slug);
            thumbnailResult = saved?.startsWith('title-tile:') ? 'Title tile saved.' : saved ? 'Picture thumbnail saved.' : 'Thumbnail could not be saved.';
          } else thumbnailResult = 'Thumbnail already saved.';
        } catch { thumbnailResult = 'Thumbnail could not be saved.'; }
      }
      const updated = await api.changeStatus(token, slug, to, nextDescription);
      setPiece(updated); setDescription(updated.description); setCaptureMessage(thumbnailResult); setMessage(text);
    } catch (cause) {
      setError(cause instanceof Error && 'status' in cause && cause.status === 409 ? 'not_allowed' : 'failure');
    } finally { setBusy(false); }
  }

  async function saveDescription() {
    setBusy(true); setError(''); setMessage('');
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      const updated = await api.saveDescription(token, slug, description);
      setPiece(updated); setDescription(updated.description); setMessage('Description saved.');
    } catch { setError('failure'); }
    finally { setBusy(false); }
  }

  if (!isLoaded || loading) return <main className="publishing page-shell"><p role="status">Loading</p></main>;
  if (!isSignedIn) return null;
  if (error === 'no_artist') return <main className="publishing page-shell"><p>Set up your artist page first.</p><Link to="/account">Go to your account</Link></main>;
  if (error === 'not_found') return <main className="publishing page-shell"><p>We could not find that.</p><Link to="/workspace">Back to your workspace</Link></main>;
  if (!piece) return <main className="publishing page-shell"><p role="alert">We could not load this. Try again.</p></main>;

  const publicLink = <Link to={`/piece/${encodeURIComponent(piece.slug)}`}>See it in the universe</Link>;
  const workspaceLink = <Link to="/workspace">Back to your workspace</Link>;
  return <main className="publishing page-shell">
    <header className="publishing__header">
      <Link to={`/workspace/piece/${encodeURIComponent(slug)}`}>Back to the editor</Link>
      <span>{stateWord(piece.status)}</span>
    </header>
    <h1>{piece.title}</h1>
    <p className="publishing__note">Published pieces appear in the platform room. To block this piece from the room, turn off “Show in the platform room” in the editor’s Controls.</p>
    {error && <p role="alert">{error === 'not_allowed' ? 'This piece cannot make that move right now.' : 'We could not save this. Try again.'}</p>}
    <label className="publishing__description" htmlFor="piece-description">
      <span>Description</span>
      <span>Say something about this piece, in your own words. You can leave it empty.</span>
      <textarea id="piece-description" value={description} maxLength={1000} onChange={(event) => setDescription(event.target.value)} />
    </label>
    {piece.status === 'draft' && <div className="publishing__actions">
      <button className="button" disabled={busy} onClick={() => void move('active', 'Published. It now appears in the universe.', description)}>Publish with this description</button>
      <button className="button--secondary" disabled={busy} onClick={() => void move('active', 'Published. It now appears in the universe.', '')}>Publish without a description</button>
    </div>}
    {piece.status === 'active' && <div className="publishing__actions">
      <button className="button" disabled={busy} onClick={() => void saveDescription()}>Save description</button>
      <button className="button--secondary" disabled={busy} onClick={() => void move('draft', 'Back to drafts. Only you can see it.')}>Unpublish</button>
      <button className="button--secondary" disabled={busy} onClick={() => void move('archived', 'Put away. This piece is archived.')}>Put away</button>
    </div>}
    {piece.status === 'archived' && <div className="publishing__actions">
      <button className="button" disabled={busy} onClick={() => void move('draft', 'Back in drafts. Only you can see it.')}>Move to drafts</button>
    </div>}
    {piece.status === 'draft' && <p className="publishing__note">The description is optional. You can publish without one.</p>}
    {(captureMessage || message) && <p className="publishing__success" role="status">{captureMessage && <>{captureMessage} </>}{message} {message && (piece.status === 'active' ? publicLink : workspaceLink)}</p>}
    {piece.status === 'active' && <p className="publishing__public-link">Public address: {publicLink}</p>}
  </main>;
}
