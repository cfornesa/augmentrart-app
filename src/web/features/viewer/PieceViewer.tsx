import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { buildPieceDocument } from '../../../core/pieceDocument';
import type { PieceDetail } from '../../api';
import { pieceKind } from '../../../core/pieceKind';
import PieceFrame from '../../components/PieceFrame';
import { instrumentBinding } from '../../../core/instrumentSignals';

import type { ViewerProps } from '../../screens/PiecePage';

export default function PieceViewer({ piece, Controls, Love, OwnerAction, standalone }: ViewerProps) {
  const slug = piece.slug;
  const immersive = standalone && new URLSearchParams(window.location.search).get('form') === 'immersive';
  const binding = instrumentBinding(piece.version.htmlCode, immersive);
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
    {binding?.hand && <p className="hand-steering-help">Hand steering works in 3D world views with an accessible camera. Module-only Three.js cameras cannot be steered automatically.</p>}
    <Controls {...{ instrumentControls: binding && <InstrumentControls viewer={viewer} binding={{ ...binding, slug }} /> }} {...(immersive ? { resetView: () => setResetKey(n => n + 1) } : {})} slug={piece.slug} standalone={standalone}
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

function DirectionButtons({ start, stop }: { start: (key: Direction) => void; stop: () => void }) {
  return <div className="direction-buttons" role="group" aria-label="Direction controls">
    {([['ArrowUp', 'Up', '↑'], ['ArrowLeft', 'Left', '←'], ['ArrowDown', 'Down', '↓'], ['ArrowRight', 'Right', '→']] as const).map(([key, label, icon]) =>
      <button key={key} type="button" aria-label={'Move ' + label} className={'direction-' + label.toLowerCase()}
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); start(key); }}
        onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop}
        onClick={e => { if (e.detail === 0) { start(key); stop(); } }}>
        {icon}
      </button>)}
  </div>;
}

function GalleryForm({ piece, frame, resetKey }: Props) {
  const [angle, setAngle] = useState({ x: 0, y: 0 });
  const [position, setPosition] = useState(galleryStart);
  const [open, setOpen] = useState(false);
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
    const step = () => setPosition(p => moveGallery(p, angle.y, key, 12));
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
    if (repeat.current !== null) clearInterval(repeat.current);
    repeat.current = null;
  }, [resetKey]);
  useEffect(() => {
    if (open) return;
    let held: Direction | null = null;
    let animation = 0;
    let last = 0;
    function tick(time: number) {
      if (!held) return;
      if (last && time - last >= 1000 / 60) {
        const key = held;
        const frames = Math.min((time - last) / (1000 / 60), 3);
        setPosition(p => moveGallery(p, angle.y, key, 2 * frames));
        last = time;
      } else if (!last) last = time;
      animation = requestAnimationFrame(tick);
    }
    function down(e: KeyboardEvent) {
      if (!isDirection(e.key) || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      e.preventDefault();
      if (e.repeat || held) return;
      held = e.key;
      const key = held;
      setPosition(p => moveGallery(p, angle.y, key, 2));
      animation = requestAnimationFrame(tick);
    }
    function stopKeys() { held = null; last = 0; cancelAnimationFrame(animation); }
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
  }, [angle.y, open]);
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
    <div className="gallery-room" style={{ transform: `rotateX(${angle.x}deg) rotateY(${angle.y}deg) translate3d(${-position.x}px, 0px, ${-position.z}px)` }}>
      <div className="gallery-wall" /><div className="gallery-floor" /><div className="gallery-ceiling" />
      <div ref={art} className="gallery-art">
        <ImmersiveFrame piece={piece} frame={frame} />
      </div>
    </div>
    <button ref={opener} className="gallery-open" type="button" aria-label="Open artwork full view" style={artBounds}
      onPointerDown={e => e.stopPropagation()} onClick={() => { stop(); setOpen(true); }} />
    <div onPointerDown={e => e.stopPropagation()}><DirectionButtons start={start} stop={stop} /></div>
    {open && <div className="gallery-overlay" role="dialog" aria-modal="true" aria-label="Artwork full view"
      onPointerDown={e => e.stopPropagation()}>
      <ImmersiveFrame piece={piece} frame={overlayFrame} onEscape={() => setOpen(false)} />
      <button ref={closeButton} className="gallery-close" type="button" aria-label="Close artwork" onClick={() => setOpen(false)}>×</button>
    </div>}
  </div>;
}

function WorldForm({ piece, frame, resetKey }: Props) {
  useEffect(() => {
    if (resetKey) frame.current?.contentWindow?.postMessage({ type: 'augmentrart:reset-view' }, '*');
  }, [frame, resetKey]);
  function send(key: Direction | null) {
    frame.current?.contentWindow?.postMessage({ type: 'augmentrart:steer', key }, '*');
  }
  useEffect(() => () => { frame.current?.contentWindow?.postMessage({ type: 'augmentrart:steer', key: null }, '*'); }, [frame]);
  return <div className="immersive-world"><ImmersiveFrame piece={piece} frame={frame} world />
    <DirectionButtons start={send} stop={() => send(null)} />
  </div>;
}

import type { InstrumentBinding, InstrumentAssets as Assets } from '../../../core/instrumentSignals';




declare global {
  interface Window {
    AugmentrInstruments?: { mountInstrument(host: HTMLElement, viewer: HTMLElement, binding: InstrumentBinding, assets: Assets): () => void };
  }
}
let engine: Promise<NonNullable<Window['AugmentrInstruments']>> | undefined;
function loadEngine() {
  return engine ??= new Promise((resolve, reject) => {
    if (window.AugmentrInstruments) return resolve(window.AugmentrInstruments);
    const script = document.createElement('script'); script.src = '/vendor/instruments/engine.js';
    script.onload = () => window.AugmentrInstruments ? resolve(window.AugmentrInstruments) : reject(new Error('Engine unavailable'));
    script.onerror = () => reject(new Error('Engine unavailable')); document.head.append(script);
  });
}
function InstrumentControls({ viewer, binding }: { viewer: RefObject<HTMLDivElement | null>; binding: InstrumentBinding }) {
  const host = useRef<HTMLDivElement>(null);
  const key = JSON.stringify(binding);
  useEffect(() => {
    let cancelled = false, cleanup: (() => void) | undefined;
    void loadEngine().then(engine => {
      if (!cancelled && host.current && viewer.current) cleanup = engine.mountInstrument(host.current, viewer.current, JSON.parse(key), {
        wasm: '/vendor/instruments/wasm', model: '/vendor/instruments/model.task'
      });
    }).catch(() => { if (!cancelled && host.current) host.current.textContent = 'Instruments could not load.'; });
    return () => { cancelled = true; cleanup?.(); };
  }, [viewer, key]);
  return <div ref={host} style={{ display: 'contents' }} />;
}
