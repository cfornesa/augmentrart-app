import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { fetchPiece, type PieceDetail } from '../api';
import PieceFrame from '../components/PieceFrame';

type ControlProps = {
  renderUrl: string;
  fullscreen: boolean;
  toggleFullscreen(): void;
  capture(): void;
  capturing: boolean;
  captureFailed: boolean;
  love?: ReactNode;
  download?: ReactNode;
};

export default function PiecePage({ Controls, OwnerAction, Love, Embed }: {
  Controls: ComponentType<ControlProps>;
  OwnerAction?: ComponentType<{ slug: string }>;
  Love?: ComponentType<{ slug: string }>;
  Embed?: ComponentType<{ slug: string }>;
}) {
  const { slug = '' } = useParams();
  const frame = useRef<HTMLIFrameElement>(null);
  const viewer = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [captureFailed, setCaptureFailed] = useState(false);
  const pending = useRef<{ request: string; timer: number } | null>(null);

  useEffect(() => {
    function fullscreenChanged() {
      if (!document.fullscreenElement) setFullscreen(false);
    }
    function keydown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !document.fullscreenElement) setFullscreen(false);
    }
    function receive(event: MessageEvent) {
      const current = pending.current;
      if (!current || event.source !== frame.current?.contentWindow ||
        event.data?.type !== 'augmentrart:thumbnail' || event.data.request !== current.request) return;
      const image = event.data.image;
      if (image !== null && (typeof image !== 'string' || !image.startsWith('data:image/png;base64,') || image.length > 2_800_000)) return;
      clearTimeout(current.timer);
      pending.current = null;
      setCapturing(false);
      if (image === null) { setCaptureFailed(true); return; }
      try {
        const bytes = Uint8Array.from(atob(image.slice(22)), char => char.charCodeAt(0));
        const url = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = `${slug}.png`;
        document.body.append(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      } catch { setCaptureFailed(true); }
    }
    document.addEventListener('fullscreenchange', fullscreenChanged);
    window.addEventListener('keydown', keydown);
    window.addEventListener('message', receive);
    return () => {
      document.removeEventListener('fullscreenchange', fullscreenChanged);
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('message', receive);
      if (pending.current) clearTimeout(pending.current.timer);
      pending.current = null;
    };
  }, [slug]);

  async function toggleFullscreen() {
    if (fullscreen) {
      if (document.fullscreenElement === viewer.current) await document.exitFullscreen().catch(() => {});
      setFullscreen(false);
    } else {
      setFullscreen(true);
      if (viewer.current?.requestFullscreen) await viewer.current.requestFullscreen().catch(() => {});
    }
  }

  function capture() {
    if (pending.current || !frame.current?.contentWindow) return;
    const request = crypto.randomUUID();
    setCaptureFailed(false);
    setCapturing(true);
    const timer = window.setTimeout(() => {
      pending.current = null;
      setCapturing(false);
      setCaptureFailed(true);
    }, 12_000);
    pending.current = { request, timer };
    frame.current.contentWindow.postMessage({ type: 'augmentrart:capture', request }, '*');
  }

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
      </nav>
      <div ref={viewer} className={fullscreen ? 'piece-viewer piece-viewer--fullscreen' : 'piece-viewer'}>
        <PieceFrame piece={piece} viewerFrame={frame} />
        <Controls renderUrl={`/api/pieces/${encodeURIComponent(piece.slug)}/render`}
          fullscreen={fullscreen} toggleFullscreen={() => void toggleFullscreen()} capture={capture}
          capturing={capturing} captureFailed={captureFailed}
          love={Love && <Love slug={piece.slug} />} download={OwnerAction && <OwnerAction slug={piece.slug} />} />
      </div>
      <section className="piece-details" aria-label="Piece details">
        <h1>{piece.title}</h1>
        <p className="piece-details__artist">by <Link to={`/artist/${encodeURIComponent(piece.artist.slug)}`}>{piece.artist.name}</Link></p>
        {piece.description && <p className="piece-details__description">{piece.description}</p>}
        {Embed && <Embed slug={piece.slug} />}
      </section>
    </main>
  );
}
