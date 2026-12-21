import { useEffect, useState, type CSSProperties } from 'react';
import { Link, useParams } from 'react-router';
import { fetchArtist, type ArtistDetail } from '../api';
import { ViewingEmbed, CollectionMetadata } from '../components/WallOverlay.js';
import GridView from '../components/GridView';
import { artistAccentColor } from '../../core/artistAccent.js';

export default function ArtistPage() {
  const { slug = '' } = useParams();
  const [result, setResult] = useState<ArtistDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState(false);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setError(false);
    setResult(null);
    setMoreError(false);
    void fetchArtist(slug)
      .then((value) => { if (current) setResult(value); })
      .catch(() => { if (current) setError(true); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [slug]);

  async function more() {
    if (!result) return;
    setMoreError(false);
    setLoadingMore(true);
    try {
      const next = await fetchArtist(slug, result.pieces.length);
      if (next) setResult((previous) => previous && ({ ...next, pieces: [...previous.pieces, ...next.pieces] }));
    } catch { setMoreError(true); } finally { setLoadingMore(false); }
  }

  function retry() {
    setLoading(true);
    setError(false);
    void fetchArtist(slug)
      .then(setResult)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }

  if (loading) return <main className="page-shell"><p className="state-message" role="status">Loading</p></main>;
  if (error) {
    return (
      <main className="page-shell">
        <nav className="artist-page__topline"><Link to="/">← Back to the universe</Link></nav>
        <div className="state-message state-message--error" role="alert">
          <p>We could not load this. Try again.</p>
          <button className="button" type="button" onClick={retry}>Try again</button>
        </div>
      </main>
    );
  }
  if (!result) {
    return <main className="page-shell not-found"><p>We could not find that.</p><Link to="/">Back to the universe</Link></main>;
  }

  return (
    <main className="page-shell artist-page" style={{ '--artist-accent': artistAccentColor(result.artist.accent) ?? '#cdbfff' } as CSSProperties}>
      <nav className="artist-page__topline" aria-label="Artist navigation">
        <Link to="/">← Back to the universe</Link>
      </nav>
      <header className="artist-profile">
        <p className="eyebrow">Artist</p>
        {result.artist.photoUrl && <img className="artist-profile__photo" src={result.artist.photoUrl} alt={`${result.artist.name}'s profile`} />}
        <h1>{result.artist.name}</h1>
        <Link to={`/room?artist=${encodeURIComponent(slug)}`}>Artist room</Link>
        <Link to={`/artist/${encodeURIComponent(slug)}/wall`}>Artist gallery wall</Link>
        {result.artist.bio && <p className="artist-profile__bio">{result.artist.bio}</p>}
      </header>
      {result.pieces.length ? <GridView pieces={result.pieces} /> : <p className="state-message">No pieces yet.</p>}
      {result.hasMore && <button className="button" disabled={loadingMore} onClick={() => void more()}>More</button>}
      {moreError && <p role="alert">We could not load more. Try again.</p>}
      <ViewingEmbed slug={slug} embedPath={`/room?artist=${encodeURIComponent(slug)}`} pagePath={`/artist/${encodeURIComponent(slug)}`} />
      <CollectionMetadata title={result.artist.name} count={result.pieces.length} artist={result.artist.name} bio={result.artist.bio} />
    </main>
  );
}
