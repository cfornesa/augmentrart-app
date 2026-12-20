import { useFrameCapture, useLoopingAudio, RoomSoundControls, FullscreenExit } from '../../components/WallOverlay.js';
import { initialRoomSound } from '../../components/roomSound.js';
import { readSetting } from '../../../core/pieceRegistry.js';
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { buildPieceDocument } from '../../../core/pieceDocument';
import type { PieceDetail } from '../../api';
import { pieceKind } from '../../../core/pieceKind';
import PieceFrame from '../../components/PieceFrame';
import { InstrumentControls } from '../../components/InstrumentControls';
import { instrumentBinding } from '../../../core/instrumentSignals';
import { exhibitControls } from '../../../core/exhibitControls';
import { overlayKind } from '../../components/roomKinds';

import { MovementCross, ZoomSlider, type Direction as CrossDirection } from '../../components/scheme/index.js';
import type { ViewerProps } from '../../screens/PiecePage';

export default function PieceViewer({ piece, Controls, Love, OwnerAction, standalone }: ViewerProps) {
  const slug = piece.slug;
  const audioPath = readSetting(piece.version.htmlCode, 'recurring-audio');
  const [sound, setSound] = useState(initialRoomSound);
  useLoopingAudio(audioPath, sound, slug);
  useEffect(() => { setSound(initialRoomSound()); }, [slug]);
  const immersive = standalone && new URLSearchParams(window.location.search).get('form') === 'immersive';
  const binding = instrumentBinding(piece.version.htmlCode, immersive);
  const controls = exhibitControls(piece.version.htmlCode, overlayKind(piece.version));
  const kind = immersive ? pieceKind(piece.version) : null;
  const [resetKey, setResetKey] = useState(0);
  const frame = useRef<HTMLIFrameElement>(null);
  const viewer = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const { capture, capturing, captureFailed } = useFrameCapture(frame, slug);
  useEffect(() => {
    function fullscreenChanged() { if (!document.fullscreenElement) setFullscreen(false); }
    function keydown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !document.fullscreenElement) setFullscreen(false);
    }
    document.addEventListener('fullscreenchange', fullscreenChanged);
    window.addEventListener('keydown', keydown);
    return () => {
      document.removeEventListener('fullscreenchange', fullscreenChanged);
      window.removeEventListener('keydown', keydown);
    };
  }, []);

  async function toggleFullscreen() {
    if (fullscreen) {
      if (document.fullscreenElement === viewer.current) await document.exitFullscreen().catch(() => {});
      setFullscreen(false);
    } else {
      setFullscreen(true);
      if (viewer.current?.requestFullscreen) await viewer.current.requestFullscreen().catch(() => {});
    }
  }

  return <div ref={viewer} className={`piece-viewer${standalone ? ' piece-viewer--standalone' : ''}${fullscreen ? ' piece-viewer--fullscreen' : ''}`}>
    {kind === '2d' ? <GalleryForm piece={piece} frame={frame} resetKey={resetKey} />
      : kind === '3d' ? <WorldForm piece={piece} frame={frame} resetKey={resetKey} />
      : <PieceFrame piece={piece} viewerFrame={frame} />}
    {standalone && binding?.hand && <p className="hand-steering-help">Hand steering works in 3D world views with an accessible camera. Module-only Three.js cameras cannot be steered automatically.</p>}
    {standalone && !immersive && audioPath && <RoomSoundControls state={sound} change={setSound} />}
    {!standalone && fullscreen && <FullscreenExit exit={() => void toggleFullscreen()} />}
    <Controls {...(!standalone || immersive ? { scheme: { controls, binding, sound: audioPath || controls.sound ? sound : undefined, changeSound: setSound } } : {})} {...{ instrumentControls: binding && <div className="exhibit-controls" style={{ display: 'contents' }}><InstrumentControls viewer={viewer} {...(audioPath || controls.sound ? { sound } : {})} binding={{ ...binding, slug, controls }} /></div> }} {...(immersive ? { resetView: () => setResetKey(n => n + 1) } : {})} slug={piece.slug} standalone={standalone}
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

function ImmersiveFrame({ piece, frame, world = false, onEscape }: Omit<Props, 'resetKey'> & { world?: boolean; onEscape?: () => void }) {
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    function receive(event: MessageEvent) {
      if (event.source !== frame.current?.contentWindow) return;
      if (event.data?.type === 'augmentrart:piece-error') setFailed(true);
      if (event.data?.type === 'augmentrart:overlay-escape') onEscape?.();
    }
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [frame, onEscape]);
  return <div className="piece-frame-wrap">
    <iframe key={reload} ref={frame} className="piece-frame" title={piece.title}
      sandbox="allow-scripts" srcDoc={buildPieceDocument({ title: piece.title, version: piece.version, thumbnailCapture: true, worldSteering: world, escapeToParent: Boolean(onEscape) })} />
    {failed && <div className="piece-frame-error" role="alert">
      <p>This piece could not run.</p>
      <button className="button" type="button" onClick={() => { setFailed(false); setReload(n => n + 1); }}>Try again</button>
      <a className="button button--secondary" href="/">Back to the universe</a>
    </div>}
  </div>;
}

type Direction = 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown';
type GalleryPosition = { x: number; z: number };
const galleryStart: GalleryPosition = { x: 0, z: 0 };

// The room is drawn in CSS pixels. Keep the viewer in front of the back wall.
export function moveGallery(position: GalleryPosition, yaw: number, key: Direction, step: number): GalleryPosition {
  const radians = yaw * Math.PI / 180;
  const forward = { x: Math.sin(radians), z: -Math.cos(radians) };
  const right = { x: Math.cos(radians), z: Math.sin(radians) };
  const vector = key === 'ArrowUp' || key === 'ArrowDown' ? forward : right;
  const sign = key === 'ArrowDown' || key === 'ArrowLeft' ? -1 : 1;
  return {
    x: Math.max(-240, Math.min(240, position.x + vector.x * step * sign)),
    z: Math.max(-90, Math.min(240, position.z + vector.z * step * sign)),
  };
}
const isDirection = (key: string): key is Direction =>
  ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key);

const crossKeys: Record<CrossDirection, Direction> = {
  forward: 'ArrowUp', back: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight',
};

function GalleryForm({ piece, frame, resetKey }: Props) {
  const [angle, setAngle] = useState({ x: 0, y: 0 });
  const [position, setPosition] = useState(galleryStart);
  const [zoom, setZoom] = useState(.5);
  const [open, setOpen] = useState(false);
  const angleRef = useRef(angle.y);
  angleRef.current = angle.y;
  const drag = useRef<{ x: number; y: number } | null>(null);
  const repeat = useRef<number | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const roomView = useRef<HTMLDivElement>(null);
  const [artBounds, setArtBounds] = useState<{ left: number; top: number; width: number; height: number }>();
  const closeButton = useRef<HTMLButtonElement>(null);
  const overlayFrame = useRef<HTMLIFrameElement>(null);
  const turn = (x: number, y: number) => setAngle(a => ({
    x: Math.max(-28, Math.min(28, a.x + x)),
    y: Math.max(-45, Math.min(45, a.y + y)),
  }));
  function stop() { if (repeat.current !== null) clearInterval(repeat.current); repeat.current = null; }
  function start(key: Direction) {
    stop();
    const step = () => setPosition(p => moveGallery(p, angleRef.current, key, 12));
    step(); repeat.current = window.setInterval(step, 90);
  }
  useLayoutEffect(() => {
    function measure() {
      if (!art.current || !roomView.current) return;
      const a = art.current.getBoundingClientRect(), r = roomView.current.getBoundingClientRect();
      setArtBounds({ left: a.left - r.left, top: a.top - r.top, width: a.width, height: a.height });
    }
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [angle, position]);
  useEffect(() => {
    setAngle({ x: 0, y: 0 });
    setPosition(galleryStart);
    setZoom(.5);
    if (repeat.current !== null) clearInterval(repeat.current);
    repeat.current = null;
  }, [resetKey]);
  useEffect(() => {
    if (open) return;
    let held: Direction | null = null;
    let timer: number | null = null;
    function stopKeys() {
      held = null;
      if (timer !== null) window.clearInterval(timer);
      timer = null;
    }
    function down(e: KeyboardEvent) {
      if (!isDirection(e.key) || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLButtonElement || e.target instanceof HTMLSelectElement) return;
      e.preventDefault();
      if (held) return;
      held = e.key;
      const key = held;
      const step = () => setPosition(p => moveGallery(p, angleRef.current, key, 12));
      step(); timer = window.setInterval(step, 90);
    }
    function up(e: KeyboardEvent) { if (e.key === held) stopKeys(); }
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', stopKeys);
    return () => {
      stopKeys();
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', stopKeys);
    };
  }, [open]);
  useEffect(() => () => { if (repeat.current !== null) clearInterval(repeat.current); }, []);
  useEffect(() => {
    if (!open) return;
    closeButton.current?.focus();
    function keydown(e: KeyboardEvent) { if (e.key === 'Escape') setOpen(false); }
    window.addEventListener('keydown', keydown);
    return () => { window.removeEventListener('keydown', keydown); opener.current?.focus(); };
  }, [open]);
  return <div ref={roomView} className="immersive-gallery" tabIndex={0} aria-label="Gallery. Drag to look around or use arrow keys to move."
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
    >
    <div className="gallery-room" style={{ transform: `scale(${.5 + zoom}) rotateX(${angle.x}deg) rotateY(${angle.y}deg) translate3d(${-position.x}px, 0px, ${-position.z}px)` }}>
      <div className="gallery-wall" /><div className="gallery-floor" /><div className="gallery-ceiling" />
      <div ref={art} className="gallery-art">
        <ImmersiveFrame piece={piece} frame={frame} />
      </div>
    </div>
    <button ref={opener} className="gallery-open" type="button" aria-label="Open artwork full view" style={artBounds}
      onPointerDown={e => e.stopPropagation()} onClick={() => { stop(); setOpen(true); }} />
    <div className="immersive-tools" onPointerDown={e => e.stopPropagation()}>
      <MovementCross onPressStart={d => start(crossKeys[d])} onPressEnd={stop} />
      <ZoomSlider value={zoom} onChange={setZoom} />
    </div>
    {open && <div className="gallery-overlay" role="dialog" aria-modal="true" aria-label="Artwork full view"
      onPointerDown={e => e.stopPropagation()}>
      <ImmersiveFrame piece={piece} frame={overlayFrame} onEscape={() => setOpen(false)} />
      <button ref={closeButton} className="gallery-close" type="button" aria-label="Close artwork" onClick={() => setOpen(false)}>×</button>
    </div>}
  </div>;
}

function WorldForm({ piece, frame, resetKey }: Props) {
  const world = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(.5);
  function send(key: Direction | null) {
    frame.current?.contentWindow?.postMessage({ type: 'augmentrart:steer', key }, '*');
  }
  useEffect(() => {
    if (resetKey) {
      frame.current?.contentWindow?.postMessage({ type: 'augmentrart:reset-view' }, '*');
      setZoom(.5);
    }
  }, [frame, resetKey]);
  useEffect(() => {
    world.current?.focus();
    return () => { frame.current?.contentWindow?.postMessage({ type: 'augmentrart:steer', key: null }, '*'); };
  }, [frame]);
  const held = useRef<string | null>(null);
  function keyDirection(key: string): Direction | null {
    const mapped: Record<string, Direction> = { w: 'ArrowUp', s: 'ArrowDown', a: 'ArrowLeft', d: 'ArrowRight' };
    return isDirection(key) ? key : mapped[key.toLowerCase()] ?? null;
  }
  return <div className="immersive-world" ref={world} tabIndex={0} aria-label="World view"
    onClick={e => { if (e.target === e.currentTarget) world.current?.focus(); }}
    onKeyDown={e => {
      if (e.target !== e.currentTarget) return;
      const key = keyDirection(e.key);
      if (!key) return;
      e.preventDefault();
      if (!held.current) { held.current = e.key; send(key); }
    }}
    onKeyUp={e => { if (held.current === e.key) { held.current = null; send(null); } }}
    onBlur={() => { if (held.current) { held.current = null; send(null); } }}>
    <div className="immersive-world__scale" style={{ transform: `scale(${.5 + zoom})` }}>
      <ImmersiveFrame piece={piece} frame={frame} world />
    </div>
    <div className="immersive-tools">
      <MovementCross onPressStart={d => send(crossKeys[d])} onPressEnd={() => send(null)} />
      <ZoomSlider value={zoom} onChange={setZoom} />
    </div>
  </div>;
}
