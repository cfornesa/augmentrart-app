import { useCallback, useEffect, useState, type ComponentType } from 'react';
import { Link, useParams } from 'react-router';
import { fetchArtist, fetchPiece } from '../../api';

type Post = { title: string; body: string; pieceSlug: string | null; artistSlug: string; updatedAt: string };
type Api = { readPublic(slug: string): Promise<Post | null> };

type Shown = { post: Post; artistName: string; pieceTitle: string | null };

export default function PostPage({ api, Love }: { api: Api; Love?: ComponentType<{ slug: string }> }) {
  const { slug = '' } = useParams();
  const [shown, setShown] = useState<Shown | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'not_found' | 'failure'>('loading');

  const load = useCallback(async (current: () => boolean) => {
    setState('loading');
    try {
      const post = await api.readPublic(slug);
      if (!post) { if (current()) setState('not_found'); return; }
      const [author, piece] = await Promise.all([
        fetchArtist(post.artistSlug),
        // The card is extra: a piece that cannot be read just leaves it out.
        post.pieceSlug ? fetchPiece(post.pieceSlug).catch(() => null) : null,
      ]);
      if (!current()) return;
      if (!author) { setState('not_found'); return; }
      setShown({ post, artistName: author.artist.name, pieceTitle: piece?.title ?? null });
      setState('ready');
    } catch { if (current()) setState('failure'); }
  }, [api, slug]);

  useEffect(() => {
    let live = true;
    void load(() => live);
    return () => { live = false; };
  }, [load]);

  if (state === 'failure') return <main className="posts page-shell"><div className="state-message state-message--error" role="alert"><p>We could not load this. Try again.</p><button className="button" type="button" onClick={() => void load(() => true)}>Try again</button></div></main>;
  if (state === 'not_found') return <main className="page-shell not-found"><p>We could not find that.</p><Link to="/">Back to the universe</Link></main>;
  if (state === 'loading' || !shown) return <main className="posts page-shell"><p className="state-message" role="status">Loading</p></main>;

  const { post, artistName, pieceTitle } = shown;
  return <main className="posts page-shell">
    <p className="posts__back"><Link to="/">← Back to the universe</Link></p>
    <article className="posts__article">
      <h1>{post.title}</h1>
      <p className="posts__byline">by <Link to={`/artist/${encodeURIComponent(post.artistSlug)}`}>{artistName}</Link> · <time dateTime={post.updatedAt}>{new Date(post.updatedAt).toLocaleDateString()}</time></p>
      <p className="posts__words">{post.body}</p>
      {post.pieceSlug && pieceTitle !== null && <Link className="posts__card" to={`/piece/${encodeURIComponent(post.pieceSlug)}`}><span>About this piece</span><strong>{pieceTitle}</strong></Link>}
      {Love && <Love slug={slug} />}
    </article>
  </main>;
}
