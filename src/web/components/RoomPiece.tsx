import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { readSetting } from '../../core/pieceRegistry.js';
import { buildPieceDocument } from '../../core/pieceDocument.js';
import { pieceKind } from '../../core/pieceKind.js';
import { instrumentBinding } from '../../core/instrumentSignals.js';
import { fetchPiece, type PieceDetail, type GalleryPiece } from '../api.js';
import { InstrumentControls } from './InstrumentControls.js';
import { exhibitControls } from '../../core/exhibitControls.js';
import { overlayKind } from './roomKinds.js';

// Piece HTML can run scripts before the standard document's error listener.
function roomDocument(piece: PieceDetail, steering: boolean, overlay: boolean) {
  return buildPieceDocument({ title: piece.title, version: piece.version, worldSteering: steering, escapeToParent: overlay, thumbnailCapture: true })
    .replace('<head>', '<head><script>window.addEventListener("error",function(){parent.postMessage({type:"augmentrart:piece-error"},"*")});window.addEventListener("unhandledrejection",function(){parent.postMessage({type:"augmentrart:piece-error"},"*")});</script>');
}

export function RoomPiece({ piece, overlay = false, passive = false, register, onBinding, onEscape, sound, instrumentSlot, onAudio }: {
  instrumentSlot?: HTMLElement | null;
  onAudio?(path: string): void;
  sound?: import('./roomSound.js').RoomSoundState;
  piece: GalleryPiece; overlay?: boolean; passive?: boolean;
  register?(frame: HTMLIFrameElement | null): void;
  onEscape?(): void;
  onBinding?(binding: ReturnType<typeof instrumentBinding>): void;
}) {
  const viewer = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement | null>(null);
  const [detail, setDetail] = useState<PieceDetail | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    setDetail(null); setFailed(false);
    void fetchPiece(piece.slug).then(value => {
      if (!current) return;
      if (!value) { setFailed(true); return; }
      setDetail(value);
    }).catch(() => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [piece.slug, attempt]);
  useEffect(() => {
    if (detail) { const binding = instrumentBinding(detail.version.htmlCode, true); onBinding?.(binding && { ...binding, slug: piece.slug, controls: exhibitControls(detail.version.htmlCode, overlayKind(detail.version)) } as typeof binding); onAudio?.(readSetting(detail.version.htmlCode, 'recurring-audio')); }
  }, [detail, onBinding, onAudio, piece.slug]);
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow) return;
      if (event.data?.type === 'augmentrart:piece-error') setFailed(true);
      if (event.data?.type === 'augmentrart:overlay-escape') onEscape?.();
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [onEscape]);
  if (failed) return <div className="room-piece-error" role="alert">This piece could not run. <button onClick={() => setAttempt(n => n + 1)}>Try again</button></div>;
  if (!detail) return <div className="room-piece-loading">Loading</div>;
  const preview = overlay && overlayKind(detail.version) === 'preview';
  const binding = overlay ? instrumentBinding(detail.version.htmlCode, true) : null;
  const controls = exhibitControls(detail.version.htmlCode, overlayKind(detail.version));
  const iframe = <iframe key={attempt} ref={node => { frame.current = node; register?.(node); }}
    className={preview ? 'room-piece-preview' : ''} title={detail.title} sandbox="allow-scripts"
    tabIndex={preview || passive ? -1 : 0}
    srcDoc={roomDocument(detail, overlay && pieceKind(detail.version) === '3d', overlay)} />;
  if (!overlay) return iframe;
  return <div className="exhibit-viewer">
    <div className="exhibit-frame" ref={viewer}>{iframe}</div>
    {binding && Object.values(controls).some(Boolean) && instrumentSlot && createPortal(
      <InstrumentControls viewer={viewer} {...(sound ? { sound } : {})} binding={{ ...binding, mic: false, slug: piece.slug, controls }} />, instrumentSlot)}
  </div>;
}
