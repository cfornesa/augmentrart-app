import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { fetchPiece, type PieceDetail } from '../../api.js';
import PieceFrame from '../../components/PieceFrame.js';
import { readSetting } from '../../../core/pieceRegistry.js';
import DrawingSurface from './DrawingSurface.js';

export default function PhotoEmbedPage() {
  const { slug = '' } = useParams();
  const [piece, setPiece] = useState<PieceDetail | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  useEffect(() => {
    let live = true;
    setState('loading');
    void fetchPiece(slug).then(result => { if (live) { setPiece(result); setState('ready'); } })
      .catch(() => { if (live) setState('failed'); });
    return () => { live = false; };
  }, [slug]);
  if (state === 'loading') return <main className="embed embed--message"><p role="status">Loading</p></main>;
  if (state === 'failed') return <main className="embed embed--message" role="alert"><p>We could not load this. Try again.</p></main>;
  if (!piece) return <main className="embed embed--message"><p>We could not find that.</p></main>;
  const frame = <PieceFrame piece={piece} />;
  return <main className="embed">
    {readSetting(piece.version.htmlCode, 'piece-type') === 'photo'
      ? <DrawingSurface key={piece.slug} piece={piece} readOnly>{frame}</DrawingSurface> : frame}
    <div className="embed__caption"><div className="embed__names"><h1>{piece.title}</h1><p>by {piece.artist.name}</p></div>
      <a href={`/piece/${encodeURIComponent(piece.slug)}`} target="_blank" rel="noreferrer">View on AugmentrART ↗</a></div>
  </main>;
}
