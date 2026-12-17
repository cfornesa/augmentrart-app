import { Link } from 'react-router';
import { createContext, useContext, type ComponentType, type CSSProperties } from 'react';
import type { GalleryPiece } from '../api';
import { colourForSlug } from '../universeLayout';

export const ThumbnailContext = createContext<ComponentType<{ url?: string | null; className?: string }> | null>(null);

export function PieceThumbnail({ url }: { url: string | null }) {
  const Tile = useContext(ThumbnailContext);
  if (!Tile) throw new Error('Thumbnail component is required');
  return <Tile url={url} />;
}

interface GridViewProps {
  pieces: GalleryPiece[];
}

export default function GridView({ pieces }: GridViewProps) {
  return (
    <div className="piece-grid">
      {pieces.map((piece) => (
        <article
          className="piece-card"
          key={piece.slug}
          style={{ '--piece-colour': colourForSlug(piece.slug) } as CSSProperties}
        >
          <Link className="piece-card__title" to={`/piece/${encodeURIComponent(piece.slug)}`}>
            <span className="piece-card__picture" aria-hidden="true"><PieceThumbnail url={piece.thumbnailUrl} /></span>
            <span>{piece.title}</span>
          </Link>
          <Link className="piece-card__artist" to={`/artist/${encodeURIComponent(piece.artist.slug)}`}>
            by {piece.artist.name}
          </Link>
          {piece.description && <p className="piece-card__description">{piece.description}</p>}
        </article>
      ))}
    </div>
  );
}
