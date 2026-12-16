import { useAuth } from '@clerk/react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';

type Post = { slug: string; title: string; status: 'draft' | 'published' };
type Api = { list(token: string): Promise<Post[]>; remove(token: string, slug: string): Promise<void> };
type Problem = 'no_artist' | 'deleted' | 'not_found' | 'failure';
function problemFrom(cause: unknown): Problem | 'signed_out' {
  if (!(cause instanceof Error && 'status' in cause)) return 'failure';
  if (cause.status === 401) return 'signed_out';
  if (cause.status === 410) return 'deleted';
  if (cause.status === 404) return 'code' in cause && cause.code === 'no_artist' ? 'no_artist' : 'not_found';
  return 'failure';
}

export default function PostsPage({ api }: { api: Api }) {
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const navigate = useNavigate();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [pending, setPending] = useState<Post | null>(null);
  const [busy, setBusy] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setProblem(null);
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      setPosts(await api.list(token));
    } catch (cause) {
      const next = problemFrom(cause);
      if (next === 'signed_out') navigate('/sign-in'); else setProblem(next);
    } finally { setLoading(false); }
  }, [api, getToken, navigate]);

  useEffect(() => {
    if (isLoaded && !isSignedIn) navigate('/sign-in');
    else if (isLoaded && isSignedIn) void load();
  }, [isLoaded, isSignedIn, load, navigate]);

  async function confirmDelete() {
    if (!pending) return;
    setBusy(true); setDeleteFailed(false);
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      await api.remove(token, pending.slug);
      setPosts((rows) => rows.filter((post) => post.slug !== pending.slug));
    } catch { setDeleteFailed(true); }
    finally { setPending(null); setBusy(false); }
  }

  if (!isLoaded || loading) return <main className="posts page-shell"><p className="state-message" role="status">Loading</p></main>;
  if (!isSignedIn) return null;
  if (problem) return <main className="posts page-shell">
    {problem === 'no_artist' && <><p role="status">Set up your artist page first.</p><Link className="button--secondary" to="/account">Go to your account</Link></>}
    {problem === 'deleted' && <p role="status">Your account was deleted. Contact the admin to bring it back.</p>}
    {problem === 'not_found' && <><p>We could not find that.</p><Link className="button--secondary" to="/workspace/posts">Back to your posts</Link></>}
    {problem === 'failure' && <><p role="alert">We could not load this. Try again.</p><button className="button--secondary" type="button" onClick={() => void load()}>Try again</button></>}
  </main>;

  return <main className="posts page-shell">
    <p className="posts__back"><Link to="/workspace">Back to your workspace</Link></p>
    <header className="posts__header"><h1>Your posts</h1><Link className="button--secondary" to="/workspace/posts/new">New post</Link></header>
    {deleteFailed && <p role="alert">We could not delete this. Try again.</p>}
    {posts.length === 0 && <p className="posts__empty">You have no posts yet. Start one with New post.</p>}
    <ul className="posts__list">{posts.map((post) => <li className="posts__row" key={post.slug}>
      <div><strong>{post.title}</strong><span>{post.status === 'published' ? 'Published' : 'Draft'}</span></div>
      <div className="posts__actions"><Link className="button--secondary" to={`/workspace/posts/${encodeURIComponent(post.slug)}`}>Open</Link><button className="button--secondary" type="button" onClick={() => setPending(post)}>Delete</button></div>
    </li>)}</ul>
    {pending && <div className="posts__backdrop"><section className="posts__dialog" role="dialog" aria-modal="true" aria-labelledby="post-delete-question">
      <h2 id="post-delete-question">Delete this post?</h2>
      <p>You can ask the admin to bring it back.</p>
      <div className="posts__actions"><button className="button" type="button" onClick={() => void confirmDelete()} disabled={busy}>Delete</button><button className="button--secondary" type="button" onClick={() => setPending(null)} disabled={busy}>Keep it</button></div>
    </section></div>}
  </main>;
}
