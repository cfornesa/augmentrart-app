import { useAuth } from '@clerk/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { validPostText } from '../../../core/postRules.js';

type Post = { slug: string; title: string; body: string; pieceSlug: string | null; status: 'draft' | 'published'; versionId: number };
type PostText = { title: string; body: string; pieceSlug: string | null };
type Api = {
  list(token: string): Promise<unknown>;
  read(token: string, slug: string): Promise<Post>;
  create(token: string, text: PostText): Promise<Post>;
  save(token: string, slug: string, versionId: number, text: PostText): Promise<Post>;
  setStatus(token: string, slug: string, versionId: number, to: Post['status']): Promise<Post>;
};
type Problem = 'no_artist' | 'deleted' | 'not_found' | 'failure';
function problemFrom(cause: unknown): Problem | 'signed_out' {
  if (!(cause instanceof Error && 'status' in cause)) return 'failure';
  if (cause.status === 401) return 'signed_out';
  if (cause.status === 410) return 'deleted';
  if (cause.status === 404) return 'code' in cause && cause.code === 'no_artist' ? 'no_artist' : 'not_found';
  return 'failure';
}
type PieceChoice = { slug: string; title: string; status: string };
type Props = { api: Api; fetchPieces(token: string): Promise<PieceChoice[]> };

const empty: PostText = { title: '', body: '', pieceSlug: null };
const textOf = (post: Post): PostText => ({ title: post.title, body: post.body, pieceSlug: post.pieceSlug });

export default function PostWritePage({ api, fetchPieces }: Props) {
  // No slug means a new post: it is created by the first Save, because a post needs a title and words.
  const { slug } = useParams();
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const navigate = useNavigate();
  const [post, setPost] = useState<Post | null>(null);
  const [text, setText] = useState<PostText>(empty);
  const [pieces, setPieces] = useState<PieceChoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  // The post this screen already holds, so creating one does not reload it from its new address.
  const held = useRef<string | null>(null);

  const saved = post ? textOf(post) : empty;
  const dirty = text.title !== saved.title || text.body !== saved.body || text.pieceSlug !== saved.pieceSlug;

  const load = useCallback(async () => {
    setLoading(true); setProblem(null); setError(''); setMessage('');
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      // The posts call goes first: its answer names "no artist page" and "deleted" before anything is typed.
      const found = slug ? await api.read(token, slug) : await api.list(token).then(() => null);
      const all = await fetchPieces(token);
      held.current = found?.slug ?? null;
      setPost(found); setText(found ? textOf(found) : empty);
      setPieces(all.filter((piece) => piece.status === 'active'));
    } catch (cause) {
      const next = problemFrom(cause);
      if (next === 'signed_out') navigate('/sign-in'); else setProblem(next);
    } finally { setLoading(false); }
  }, [api, fetchPieces, getToken, navigate, slug]);

  useEffect(() => {
    if (isLoaded && !isSignedIn) navigate('/sign-in');
    else if (isLoaded && isSignedIn && (!slug || held.current !== slug)) void load();
  }, [isLoaded, isSignedIn, load, navigate, slug]);

  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    // Capture runs before the router reads the click, so it covers every link on the page, the corners too.
    const click = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest('a[href]') && !window.confirm('Leave with unsaved changes?')) event.preventDefault();
    };
    window.addEventListener('beforeunload', beforeUnload);
    document.addEventListener('click', click, true);
    return () => { window.removeEventListener('beforeunload', beforeUnload); document.removeEventListener('click', click, true); };
  }, [dirty]);

  async function write(to?: Post['status']) {
    // Unpublish only changes who can read; typed changes stay unsaved.
    const needsSave = to !== 'draft' && (!post || dirty);
    if (needsSave && !validPostText(text)) { setError('A post needs a title and some words.'); return; }
    setBusy(true); setError(''); setMessage('');
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      let current = post;
      if (needsSave) {
        current = current ? await api.save(token, current.slug, current.versionId, text) : await api.create(token, text);
        setText(textOf(current));
      }
      if (!current) return;
      const created = !post;
      // Kept before the status call, so a failed publish does not lose the saved post.
      held.current = current.slug;
      setPost(current);
      if (created) navigate(`/workspace/posts/${encodeURIComponent(current.slug)}`, { replace: true });
      if (to) setPost(await api.setStatus(token, current.slug, current.versionId, to));
      setMessage(to === 'published' ? 'Published.' : to === 'draft' ? 'Back to drafts. Only you can see it.' : 'Saved.');
    } catch (cause) {
      if (problemFrom(cause) === 'signed_out') navigate('/sign-in');
      else setError(cause instanceof Error && 'code' in cause && cause.code === 'stale'
        ? 'This post changed somewhere else. Reload the page to see it.'
        : 'We could not save this. Try again.');
    } finally { setBusy(false); }
  }

  if (!isLoaded || loading) return <main className="posts page-shell"><p className="state-message" role="status">Loading</p></main>;
  if (!isSignedIn) return null;
  if (problem) return <main className="posts page-shell">
    {problem === 'no_artist' && <><p role="status">Set up your artist page first.</p><Link className="button--secondary" to="/account">Go to your account</Link></>}
    {problem === 'deleted' && <p role="status">Your account was deleted. Contact the admin to bring it back.</p>}
    {problem === 'not_found' && <><p>We could not find that.</p><Link className="button--secondary" to="/workspace/posts">Back to your posts</Link></>}
    {problem === 'failure' && <><p role="alert">We could not load this. Try again.</p><button className="button--secondary" type="button" onClick={() => void load()}>Try again</button></>}
  </main>;

  const published = post?.status === 'published';
  const change = (part: Partial<PostText>) => { setText({ ...text, ...part }); setMessage(''); setError(''); };

  return <main className="posts page-shell">
    <p className="posts__back"><Link to="/workspace/posts">Back to your posts</Link></p>
    <header className="posts__header"><h1>{post ? 'Your post' : 'New post'}</h1><span>{published ? 'Published' : 'Draft'}</span></header>
    <form className="posts__form" onSubmit={(event) => { event.preventDefault(); void write(); }}>
      <label htmlFor="post-title">Title</label>
      <input id="post-title" value={text.title} maxLength={80} disabled={busy} onChange={(event) => change({ title: event.target.value })} />
      <label htmlFor="post-body">Your words</label>
      <textarea id="post-body" rows={12} value={text.body} maxLength={5000} disabled={busy} onChange={(event) => change({ body: event.target.value })} />
      <label htmlFor="post-piece">About one of your pieces</label>
      <select id="post-piece" value={text.pieceSlug ?? ''} disabled={busy} onChange={(event) => change({ pieceSlug: event.target.value || null })}>
        <option value="">None</option>
        {pieces.map((piece) => <option key={piece.slug} value={piece.slug}>{piece.title}</option>)}
      </select>
      {published && <p className="posts__note">A saved change shows to readers at once.</p>}
      {error && <p role="alert">{error}</p>}
      <div className="posts__actions">
        <button className="button" type="submit" disabled={busy || !dirty}>Save</button>
        <button className="button--secondary" type="button" disabled={busy} onClick={() => void write(published ? 'draft' : 'published')}>{published ? 'Unpublish' : 'Publish'}</button>
      </div>
      {message && <p role="status">{message}</p>}
      {published && post && <p><Link to={`/post/${encodeURIComponent(post.slug)}`}>Read it as visitors do</Link></p>}
    </form>
  </main>;
}
