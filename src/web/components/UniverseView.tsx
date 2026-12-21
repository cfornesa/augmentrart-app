import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { PieceThumbnail, useGalleryDialog } from './GridView';
import type { GalleryPiece } from '../api';
import { colourForSlug, layoutPlanets } from '../universeLayout';

interface UniverseViewProps {
  pieces: GalleryPiece[];
}

export default function UniverseView({ pieces }: UniverseViewProps) {
  const { open, dialog } = useGalleryDialog(pieces);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const updateWidth = () => setWidth(window.innerWidth);
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  const planets = useMemo(() => layoutPlanets(pieces.map((piece) => piece.slug), width), [pieces, width]);
  const columns = width < 700 ? 2 : Math.max(3, Math.min(6, Math.floor(width / 190)));

  return (
    <><div className="universe-sky" style={{ '--universe-columns': columns } as CSSProperties}>
      {pieces.map((piece, index) => {
        const planet = planets[index];
        return (
          <Link
            onClick={event => open(event, piece.slug)}
            className="planet"
            key={piece.slug}
            to={`/piece/${encodeURIComponent(piece.slug)}`}
            style={{
              '--piece-colour': colourForSlug(piece.slug),
              '--planet-size': `${planet.size}px`,
              '--planet-offset-x': `${planet.offsetX}px`,
              '--planet-offset-y': `${planet.offsetY}px`,
              '--planet-delay': `${(planet.size % 7) * -0.35}s`,
            } as CSSProperties}
          >
            <span className="planet__orb" aria-hidden="true"><PieceThumbnail url={piece.thumbnailUrl} /></span>
            <span className="planet__title">{piece.title}</span>
            <span className="planet__artist">by {piece.artist.name}</span>
          </Link>
        );
      })}
    </div>{dialog}</>
  );
}
