import { useEffect, useState, type ComponentType } from 'react';
import { Link, useParams } from 'react-router';
import { fetchPiece, type PieceDetail } from '../api';
import PieceFrame from '../components/PieceFrame';

export default function PiecePage({ OwnerAction, Love }: { OwnerAction?: ComponentType<{ slug: string }>; Love?: ComponentType<{ slug: string }> }) {
  const { slug = '' } = useParams();
  const [piece, setPiece] = useState<PieceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setError(false);
    setPiece(null);
    void fetchPiece(slug)
      .then((result) => { if (current) setPiece(result); })
      .catch(() => { if (current) setError(true); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [slug]);

  function retry() {
    setLoading(true);
    setError(false);
    void fetchPiece(slug)
      .then(setPiece)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }

  if (loading) return <main className="page-shell"><p className="state-message" role="status">Loading</p></main>;
  if (error) {
    return (
      <main className="page-shell">
        <div className="state-message state-message--error" role="alert">
          <p>We could not load this. Try again.</p>
          <button className="button" type="button" onClick={retry}>Try again</button>
        </div>
      </main>
    );
  }
  if (!piece) {
    return <main className="page-shell not-found"><p>We could not find that.</p><Link to="/">Back to the universe</Link></main>;
  }

  return (
    <main className="page-shell piece-page">
      <nav className="piece-page__topline" aria-label="Piece navigation">
        <Link to="/">← Back to the universe</Link>
        <a href={`/api/pieces/${encodeURIComponent(piece.slug)}/render`} target="_blank" rel="noreferrer">Open on its own ↗</a>
      </nav>
      <PieceFrame piece={piece} />
      <section className="piece-details" aria-label="Piece details">
        <h1>{piece.title}</h1>
        <p className="piece-details__artist">by <Link to={`/artist/${encodeURIComponent(piece.artist.slug)}`}>{piece.artist.name}</Link></p>
        {piece.description && <p className="piece-details__description">{piece.description}</p>}
        {Love && <Love slug={piece.slug} />}
        {OwnerAction && <OwnerAction slug={piece.slug} />}
      </section>
    </main>
  );
}
