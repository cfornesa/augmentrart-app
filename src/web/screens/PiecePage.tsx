import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { fetchPiece, type PieceDetail } from '../api';
export type ControlProps = {
  slug: string;
  standalone: boolean;
  fullscreen: boolean;
  toggleFullscreen(): void;
  capture(): void;
  capturing: boolean;
  captureFailed: boolean;
  love?: ReactNode;
  download?: ReactNode;
};

export type ViewerProps = {
  piece: PieceDetail;
  Controls: ComponentType<ControlProps>;
  Love?: ComponentType<{ slug: string }>;
  OwnerAction?: ComponentType<{ slug: string }>;
  standalone: boolean;
};



export default function PiecePage({ Controls, Viewer, OwnerAction, Love, Embed, standalone = false }: {
  Controls: ComponentType<ControlProps>;
  Viewer: ComponentType<ViewerProps>;
  standalone?: boolean;
  OwnerAction?: ComponentType<{ slug: string }>;
  Love?: ComponentType<{ slug: string }>;
  Embed?: ComponentType<{ slug: string }>;
}) {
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

  if (standalone) return <main className="standalone-view">
    <Viewer key={piece.slug} piece={piece} Controls={Controls} Love={Love} OwnerAction={OwnerAction} standalone />
  </main>;

  return (
    <main className="page-shell piece-page">
      <nav className="piece-page__topline" aria-label="Piece navigation">
        <Link to="/">← Back to the universe</Link>
      </nav>
      <Viewer key={piece.slug} piece={piece} Controls={Controls} Love={Love} OwnerAction={OwnerAction} standalone={standalone} />
      <section className="piece-details" aria-label="Piece details">
        <h1>{piece.title}</h1>
        <p className="piece-details__artist">by <Link to={`/artist/${encodeURIComponent(piece.artist.slug)}`}>{piece.artist.name}</Link></p>
        {piece.description && <p className="piece-details__description">{piece.description}</p>}
        {Embed && <Embed slug={piece.slug} />}
      </section>
    </main>
  );
}
