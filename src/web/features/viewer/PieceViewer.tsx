import { useEffect, useRef, useState, type RefObject } from 'react';
import { buildPieceDocument } from '../../../core/pieceDocument';
import type { PieceDetail } from '../../api';
import { pieceKind } from '../../../core/pieceKind';
import PieceFrame from '../../components/PieceFrame';

import type { ViewerProps } from '../../screens/PiecePage';

export default function PieceViewer({ piece, Controls, Love, OwnerAction, standalone }: ViewerProps) {
  const slug = piece.slug;
  const immersive = standalone && new URLSearchParams(window.location.search).get('form') === 'immersive';
  const kind = immersive ? pieceKind(piece.version) : null;
  const [resetKey, setResetKey] = useState(0);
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

  return <div ref={viewer} className={`piece-viewer${standalone ? ' piece-viewer--standalone' : ''}${fullscreen ? ' piece-viewer--fullscreen' : ''}`}>
    {kind === '2d' ? <GalleryForm piece={piece} frame={frame} resetKey={resetKey} />
      : kind === '3d' ? <WorldForm piece={piece} frame={frame} resetKey={resetKey} />
      : <PieceFrame piece={piece} viewerFrame={frame} />}
    <Controls {...(immersive ? { resetView: () => setResetKey(n => n + 1) } : {})} slug={piece.slug} standalone={standalone}
      fullscreen={fullscreen} toggleFullscreen={() => void toggleFullscreen()} capture={capture}
      capturing={capturing} captureFailed={captureFailed}
      love={Love && <Love slug={piece.slug} />} download={OwnerAction && <OwnerAction slug={piece.slug} />} />
  </div>;
}

type Props = {
  piece: PieceDetail;
  frame: RefObject<HTMLIFrameElement | null>;
  resetKey: number;
};

function ImmersiveFrame({ piece, frame, world = false }: Omit<Props, 'resetKey'> & { world?: boolean }) {
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    function receive(event: MessageEvent) {
      if (event.source === frame.current?.contentWindow && event.data?.type === 'augmentrart:piece-error') setFailed(true);
    }
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [frame]);
  return <div className="piece-frame-wrap">
    <iframe key={reload} ref={frame} className="piece-frame" title={piece.title}
      sandbox="allow-scripts" srcDoc={buildPieceDocument({ title: piece.title, version: piece.version, thumbnailCapture: true, worldSteering: world })} />
    {failed && <div className="piece-frame-error" role="alert">
      <p>This piece could not run.</p>
      <button className="button" type="button" onClick={() => { setFailed(false); setReload(n => n + 1); }}>Try again</button>
      <a className="button button--secondary" href="/">Back to the universe</a>
    </div>}
  </div>;
}

function GalleryForm({ piece, frame, resetKey }: Props) {
  const [angle, setAngle] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => { setAngle({ x: 0, y: 0 }); }, [resetKey]);
  const turn = (x: number, y: number) => setAngle(a => ({
    x: Math.max(-28, Math.min(28, a.x + x)),
    y: Math.max(-45, Math.min(45, a.y + y)),
  }));
  return <div className="immersive-gallery" tabIndex={0} aria-label="Gallery. Drag the room or use arrow keys to look around."
    onPointerDown={e => {
      drag.current = { x: e.clientX, y: e.clientY };
      e.currentTarget.setPointerCapture(e.pointerId);
    }}
    onPointerMove={e => {
      if (!drag.current) return;
      turn((e.clientY - drag.current.y) * .18, (e.clientX - drag.current.x) * .18);
      drag.current = { x: e.clientX, y: e.clientY };
    }}
    onPointerUp={() => { drag.current = null; }}
    onPointerCancel={() => { drag.current = null; }}
    onKeyDown={e => {
      const delta: Record<string, [number, number]> = { ArrowLeft: [0, -5], ArrowRight: [0, 5], ArrowUp: [-5, 0], ArrowDown: [5, 0] };
      if (delta[e.key]) { e.preventDefault(); turn(...delta[e.key]); }
    }}>
    <div className="gallery-room" style={{ transform: `rotateX(${angle.x}deg) rotateY(${angle.y}deg)` }}>
      <div className="gallery-wall" /><div className="gallery-floor" /><div className="gallery-ceiling" />
      <div className="gallery-art" onPointerDown={e => e.stopPropagation()}>
        <ImmersiveFrame piece={piece} frame={frame} />
      </div>
    </div>
  </div>;
}

function WorldForm({ piece, frame, resetKey }: Props) {
  useEffect(() => {
    if (resetKey) frame.current?.contentWindow?.postMessage({ type: 'augmentrart:reset-view' }, '*');
  }, [frame, resetKey]);
  return <div className="immersive-world"><ImmersiveFrame piece={piece} frame={frame} world /></div>;
}
