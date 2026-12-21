import { Link } from 'react-router';
import { createContext, useContext, useState, type MouseEvent, type ComponentType, type CSSProperties } from 'react';
import type { GalleryPiece } from '../api';
import { colourForSlug } from '../universeLayout';
import WallOverlay from './WallOverlay';
import { initialRoomSound } from './roomSound';

export function useGalleryDialog(pieces: GalleryPiece[]) {
  const [selected, setSelected] = useState<string | null>(null);
  const [sound, setSound] = useState(initialRoomSound);
  function open(event: MouseEvent<HTMLAnchorElement>, slug: string) {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); setSelected(slug);
  }
  const index = pieces.findIndex(piece => piece.slug === selected);
  const dialog = index < 0 ? null : <WallOverlay pieces={[pieces[index]!]} index={0}
    select={() => {}} close={() => { setSelected(null); setSound(initialRoomSound()); }} sound={sound} change={setSound} />;
  return { open, dialog };
}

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
  const { open, dialog } = useGalleryDialog(pieces);
  return (
    <><div className="piece-grid">
      {pieces.map((piece) => (
        <article
          className="piece-card"
          key={piece.slug}
          style={{ '--piece-colour': colourForSlug(piece.slug) } as CSSProperties}
        >
          <Link className="piece-card__title" onClick={event => open(event, piece.slug)} to={`/piece/${encodeURIComponent(piece.slug)}`}>
            <span className="piece-card__picture" aria-hidden="true"><PieceThumbnail url={piece.thumbnailUrl} /></span>
            <span>{piece.title}</span>
          </Link>
          <Link className="piece-card__artist" to={`/artist/${encodeURIComponent(piece.artist.slug)}`}>
            by {piece.artist.name}
          </Link>
          {piece.description && <p className="piece-card__description">{piece.description}</p>}
        </article>
      ))}
    </div>{dialog}</>
  );
}
