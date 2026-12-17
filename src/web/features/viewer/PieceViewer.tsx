import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import type { PieceDetail } from '../../api';
import PieceFrame from '../../components/PieceFrame';

import type { ControlProps, ViewerProps } from '../../screens/PiecePage';

export default function PieceViewer({ piece, Controls, Love, OwnerAction, standalone }: ViewerProps) {
  const slug = piece.slug;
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

  return <div ref={viewer} className={fullscreen ? 'piece-viewer piece-viewer--fullscreen' : standalone ? 'piece-viewer piece-viewer--standalone' : 'piece-viewer'}>
    <PieceFrame piece={piece} viewerFrame={frame} />
    <Controls slug={piece.slug} standalone={standalone}
      fullscreen={fullscreen} toggleFullscreen={() => void toggleFullscreen()} capture={capture}
      capturing={capturing} captureFailed={captureFailed}
      love={Love && <Love slug={piece.slug} />} download={OwnerAction && <OwnerAction slug={piece.slug} />} />
  </div>;
}
