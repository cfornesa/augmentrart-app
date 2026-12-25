import { useAuth } from '@clerk/react';
import { useCallback, useEffect, useState, type ComponentType } from 'react';
import { Link, useNavigate } from 'react-router';
import { templates } from '../../../core/templates/index.js';

type WorkspacePiece = { slug: string; title: string; status: 'draft' | 'active' | 'archived'; updatedAt: string };
type WorkspaceApiError = Error & { status: number; code: string };
function isWorkspaceApiError(error: unknown): error is WorkspaceApiError {
  return error instanceof Error && 'status' in error && 'code' in error;
}
type WorkspaceApi = {
  fetchWorkspacePieces(token: string): Promise<WorkspacePiece[]>;
  createWorkspacePiece(token: string, templateId: string): Promise<{ slug: string }>;
  deleteWorkspacePiece(token: string, slug: string): Promise<void>;
};

const groups = [
  { status: 'draft', title: 'Drafts', word: 'Draft' },
  { status: 'active', title: 'Published', word: 'Published' },
  { status: 'archived', title: 'Archived', word: 'Archived' },
] as const;
const templateDescriptions: Record<string, string> = {
  blank: 'Start with an empty piece.',
  threejs: 'Build a moving 3D scene.',
  aframe: 'Make a scene for exploring in 3D.',
  svg: 'Draw and animate vector art.',
  p5: 'Make a sketch with moving shapes.',
  c2: 'Draw motion on a canvas.',
};

export default function WorkspacePage({ api, Download, NewPhoto }: { NewPhoto: ComponentType<{ onCreated: (slug: string) => void; onClose: () => void }>; api: WorkspaceApi; Download: ComponentType<{ slug: string }> }) {
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const navigate = useNavigate();
  const [pieces, setPieces] = useState<WorkspacePiece[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<WorkspacePiece | null>(null);
  const [choosingPhoto, setChoosingPhoto] = useState(false);
  const [choosingTemplate, setChoosingTemplate] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      setPieces(await api.fetchWorkspacePieces(token));
    } catch (cause) {
      if (isWorkspaceApiError(cause) && cause.status === 401) navigate('/sign-in');
      else if (isWorkspaceApiError(cause) && cause.status === 404 && cause.code === 'no_artist') setError('no_artist');
      else if (isWorkspaceApiError(cause) && cause.status === 410) setError('deleted');
      else setError('failure');
    } finally {
      setLoading(false);
    }
  }, [api, getToken, navigate]);

  useEffect(() => {
    if (isLoaded && !isSignedIn) navigate('/sign-in');
    else if (isLoaded && isSignedIn) void load();
  }, [isLoaded, isSignedIn, load, navigate]);

  async function createPiece(templateId: string) {
    setBusy(true);
    setError('');
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      const piece = await api.createWorkspacePiece(token, templateId);
      navigate(`/workspace/piece/${encodeURIComponent(piece.slug)}`);
    } catch (cause) {
      if (isWorkspaceApiError(cause) && cause.status === 404 && cause.code === 'no_artist') setError('no_artist');
      else if (isWorkspaceApiError(cause) && cause.status === 410) setError('deleted');
      else setError('failure');
    } finally { setBusy(false); }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setBusy(true);
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      await api.deleteWorkspacePiece(token, pendingDelete.slug);
      setPieces((current) => current.filter((piece) => piece.slug !== pendingDelete.slug));
      setPendingDelete(null);
    } catch { setError('failure'); }
    finally { setBusy(false); }
  }

  if (!isLoaded || loading) return <main className="workspace page-shell"><p className="state-message">Loading</p></main>;
  if (!isSignedIn) return null;
  if (error === 'no_artist') return <main className="workspace page-shell"><p role="status">Set up your artist page first.</p><Link className="button--secondary" to="/account">Go to your account</Link></main>;
  if (error === 'deleted') return <main className="workspace page-shell"><p role="status">Your account was deleted. Contact the admin to bring it back.</p></main>;

  return (
    <main className="workspace page-shell">
      <header className="workspace__header"><h1>Your workspace</h1><div className="workspace__starts"><Link className="button--secondary" to="/workspace/create">Make with a prompt</Link><button className="button--secondary" onClick={() => setChoosingPhoto(true)} disabled={busy}>New photo piece</button><button className="button" onClick={() => setChoosingTemplate(true)} disabled={busy}>New piece</button></div></header>
      <p className="workspace__files-link"><Link to="/workspace/uploads">Media library</Link><Link to="/workspace/posts">Your posts</Link><Link to="/workspace/ai-pictures">AI pictures you sent</Link></p>
      {error === 'failure' && <div className="workspace__error" role="alert"><p>We could not load this. Try again.</p></div>}
      {choosingPhoto && <NewPhoto onClose={() => setChoosingPhoto(false)} onCreated={slug => navigate(`/workspace/piece/${encodeURIComponent(slug)}`)} />}
      {choosingTemplate && <div className="workspace__dialog-backdrop"><section className="workspace__dialog workspace__templates" role="dialog" aria-modal="true" aria-labelledby="template-question"><h2 id="template-question">Choose a starting point</h2><ul>{templates.map((template) => <li key={template.id}><button className="button--secondary" onClick={() => { setChoosingTemplate(false); void createPiece(template.id); }} disabled={busy}><span><strong>{template.label}</strong><small>{templateDescriptions[template.id]}</small></span></button></li>)}</ul><button className="button--secondary" onClick={() => setChoosingTemplate(false)} disabled={busy}>Cancel</button></section></div>}
      {pieces.length === 0 && !error && <p className="workspace__empty">You have no pieces yet. Start one with New piece.</p>}
      {groups.map((group) => {
        const rows = pieces.filter((piece) => piece.status === group.status);
        if (!rows.length) return null;
        return <section className="workspace__group" key={group.status} aria-labelledby={`workspace-${group.status}`}>
          <h2 id={`workspace-${group.status}`}>{group.title}</h2>
          <ul>{rows.map((piece) => <li className="workspace__row" key={piece.slug}>
            <div className="workspace__piece"><Link className="workspace__title" to={`/workspace/piece/${encodeURIComponent(piece.slug)}`}>{piece.title}</Link><span className="workspace__state">{group.word}</span><span className="workspace__changed">Changed {new Date(piece.updatedAt).toLocaleDateString()}</span></div>
            <div className="workspace__actions"><Link className="button--secondary" to={`/workspace/piece/${encodeURIComponent(piece.slug)}`}>Open</Link><Link className="button--secondary" to={`/workspace/piece/${encodeURIComponent(piece.slug)}/publish`}>{piece.status === 'active' ? 'Unpublish…' : 'Publish…'}</Link><Download slug={piece.slug} /><button className="button--secondary" onClick={() => setPendingDelete(piece)}>Delete</button></div>
          </li>)}</ul>
        </section>;
      })}
      {pendingDelete && <div className="workspace__dialog-backdrop"><section className="workspace__dialog" role="dialog" aria-modal="true" aria-labelledby="delete-question"><h2 id="delete-question">Delete this piece?</h2><p>You can ask the admin to bring it back.</p><div><button className="button" onClick={() => void confirmDelete()} disabled={busy}>Delete</button><button className="button--secondary" onClick={() => setPendingDelete(null)} disabled={busy}>Keep it</button></div></section></div>}
    </main>
  );
}
