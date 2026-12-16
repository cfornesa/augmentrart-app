import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { fetchPiece, type PieceDetail } from '../../api';
import PieceFrame from '../../components/PieceFrame';

// One public piece alone, for another site to frame. The public read decides what shows.
export default function EmbedPage() {
  const { slug = '' } = useParams();
  const [piece, setPiece] = useState<PieceDetail | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setState('loading');
    void fetchPiece(slug)
      .then((result) => { if (current) { setPiece(result); setState('ready'); } })
      .catch(() => { if (current) setState('failed'); });
    return () => { current = false; };
  }, [slug, attempt]);

  if (state === 'loading') return <main className="embed embed--message"><p role="status">Loading</p></main>;
  if (state === 'failed') {
    return (
      <main className="embed embed--message" role="alert">
        <p>We could not load this. Try again.</p>
        <button className="button" type="button" onClick={() => setAttempt((count) => count + 1)}>Try again</button>
      </main>
    );
  }
  if (!piece) return <main className="embed embed--message"><p>We could not find that.</p></main>;

  return (
    <main className="embed">
      <PieceFrame piece={piece} />
      <div className="embed__caption">
        <div className="embed__names">
          <h1>{piece.title}</h1>
          <p>by {piece.artist.name}</p>
        </div>
        <a href={`/piece/${encodeURIComponent(piece.slug)}`} target="_blank" rel="noreferrer">View on AugmentrART ↗</a>
      </div>
    </main>
  );
}
