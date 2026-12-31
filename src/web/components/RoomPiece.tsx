import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { readSetting } from '../../core/pieceRegistry.js';
import { buildPieceDocument } from '../../core/pieceDocument.js';
import { pieceKind } from '../../core/pieceKind.js';
import { instrumentBinding } from '../../core/instrumentSignals.js';
import { fetchPiece, type PieceDetail, type GalleryPiece } from '../api.js';
import { InstrumentControls } from './InstrumentControls.js';
import { capabilities } from '../../core/pieceCapabilities.js';
import { useGyroscope, gyroIcon } from './useGyroscope.js';
import { IconButton } from './scheme/IconButton.js';
import { overlayKind } from './roomKinds.js';

// Piece HTML can run scripts before the standard document's error listener.
function roomDocument(piece: PieceDetail, steering: boolean, overlay: boolean, approach: boolean) {
  return buildPieceDocument({ title: piece.title, version: piece.version, additions: piece.additions, surface: piece.surface, worldSteering: steering, escapeToParent: overlay, thumbnailCapture: true, approachAnimation: approach })
    .replace('<head>', '<head><script>window.addEventListener("error",function(){parent.postMessage({type:"augmentrart:piece-error"},"*")});window.addEventListener("unhandledrejection",function(){parent.postMessage({type:"augmentrart:piece-error"},"*")});</script>');
}

export function RoomPiece({ piece, overlay = false, passive = false, approach, register, onBinding, onEscape, sound, instrumentSlot, onAudio }: {
  instrumentSlot?: HTMLElement | null;
  onAudio?(path: string): void;
  sound?: import('./roomSound.js').RoomSoundState;
  piece: GalleryPiece; overlay?: boolean; passive?: boolean; approach?: boolean;
  register?(frame: HTMLIFrameElement | null): void;
  onEscape?(): void;
  onBinding?(binding: ReturnType<typeof instrumentBinding>): void;
}) {
  const viewer = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement | null>(null);
  const [detail, setDetail] = useState<PieceDetail | null>(null);
  const [failed, setFailed] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const gyro = useGyroscope(change => {
    frame.current?.contentWindow?.postMessage({ type: 'augmentrart:orientation', ...change }, '*');
  }, Boolean(overlay && detail && pieceKind(detail.version) === '3d' && cameraReady));
  useEffect(() => {
    let current = true;
    setDetail(null); setFailed(false); setCameraReady(false);
    void fetchPiece(piece.slug).then(value => {
      if (!current) return;
      if (!value) { setFailed(true); return; }
      setDetail(value);
    }).catch(() => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [piece.slug]);
  useEffect(() => {
    if (detail) { const cap = capabilities(detail.version, overlayKind(detail.version)); const binding = cap.binding; onBinding?.(binding && { ...binding, slug: piece.slug, controls: cap.controls } as typeof binding); onAudio?.(readSetting(detail.version.htmlCode, 'recurring-audio')); }
  }, [detail, onBinding, onAudio, piece.slug]);
  useEffect(() => {
    if (approach !== undefined) frame.current?.contentWindow?.postMessage({ type: 'augmentrart:approach', play: approach }, '*');
  }, [approach, detail]);
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow) return;
      if (event.data?.type === 'augmentrart:camera-ready') setCameraReady(true);
      if (event.data?.type === 'augmentrart:piece-error') setFailed(true);
      if (event.data?.type === 'augmentrart:overlay-escape') onEscape?.();
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [onEscape]);
  if (failed) return <div className="room-piece-error" role="alert">This piece could not run. <a href={'/piece/' + encodeURIComponent(piece.slug)}>Back to piece</a></div>;
  if (!detail) return <div className="room-piece-loading">Loading</div>;
  const preview = overlay && overlayKind(detail.version) === 'preview';
  const cap = capabilities(detail.version, overlayKind(detail.version));
  const binding = overlay ? cap.binding : null;
  const controls = cap.controls;
  const iframe = <iframe ref={node => { frame.current = node; register?.(node); }}
    className={preview ? 'room-piece-preview' : ''} title={detail.title} sandbox="allow-scripts"
    onLoad={() => { if (approach !== undefined) frame.current?.contentWindow?.postMessage({ type: 'augmentrart:approach', play: approach }, '*'); }}
    tabIndex={preview || passive ? -1 : 0}
    srcDoc={roomDocument(detail, overlay && pieceKind(detail.version) === '3d', overlay, approach !== undefined)} />;
  if (!overlay) return iframe;
  return <div className="exhibit-viewer">
    <div className="exhibit-frame" ref={viewer}>{iframe}</div>
    {gyro.available && <div className="exhibit-gyro">
      <IconButton name="Gyroscope" icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d={gyroIcon} /></svg>}
        pressed={gyro.active} onClick={() => void gyro.toggle()} />
      {gyro.error && <span role="status">Gyroscope permission unavailable.</span>}
    </div>}
    {binding && Object.values(controls).some(Boolean) && instrumentSlot && createPortal(
      <InstrumentControls viewer={viewer} {...(sound ? { sound } : {})} binding={{ ...binding, mic: false, slug: piece.slug, controls }} />, instrumentSlot)}
  </div>;
}
