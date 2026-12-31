import { useFloatRepeat } from '../../components/scheme/MovementCross.js';
import WallOverlay from '../../components/WallOverlay.js';
import type { RoomSoundState } from '../../components/roomSound.js';
import type { ReactNode } from 'react';
import { useFrameCapture, useLoopingAudio, RoomSoundControls, useViewFullscreen, FullscreenExit } from '../../components/WallOverlay.js';
import { initialRoomSound } from '../../components/roomSound.js';
import { readSetting } from '../../../core/pieceRegistry.js';
import { createPortal } from 'react-dom';
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { SurfaceCanvas } from '../../components/SurfaceCanvas.js';
import { buildPieceDocument } from '../../../core/pieceDocument';
import type { PieceDetail } from '../../api';
import { pieceKind } from '../../../core/pieceKind';
import PieceFrame from '../../components/PieceFrame';
import { InstrumentControls } from '../../components/InstrumentControls';
import { capabilities, modeOf } from '../../../core/pieceCapabilities';
import { overlayKind } from '../../components/roomKinds';

import { MovementCross, ZoomSlider, type Direction as CrossDirection } from '../../components/scheme/index.js';
import { useGyroscope } from '../../components/useGyroscope.js';
import type { ViewerProps } from '../../screens/PiecePage';

export default function PieceViewer({ piece, Controls, Love, OwnerAction, standalone, DrawingSurface, mayEdit = false, ThreeEditor, getToken, captureAdditions, VisitorDownload, viewOptions, hasLocalThree = () => false, signedIn = false, ForkAction }: ViewerProps & { mayEdit?: boolean; signedIn?: boolean; ForkAction?: import('react').ComponentType<{slug:string; html:string; getToken:()=>Promise<string|null>}>; VisitorDownload?: import('react').ComponentType<{ slug: string; frame: RefObject<HTMLIFrameElement | null>; record: RefObject<import('../../../core/pieceAdditions.js').AdditionRecord | null>; capture: () => void }>; hasLocalThree?: (slug:string) => boolean; ThreeEditor?: import('react').ComponentType<import('../../components/threeEditorProps.js').ThreeEditorProps>; getToken?: () => Promise<string | null>; captureAdditions?: import('../../components/threeEditorProps.js').ThreeEditorProps['capture']; DrawingSurface?: import('react').ComponentType<{ piece: PieceDetail; artist?: boolean; children: ReactNode; surfaceRef?: RefObject<HTMLDivElement | null>; fullscreen?: boolean; exitFullscreen?: () => void; editing?: boolean; onEditPermission?: (allowed: boolean) => void }> }) {
  const slug = piece.slug;
  const audioPath = readSetting(piece.version.htmlCode, 'recurring-audio');
  const [sound, setSound] = useState(initialRoomSound);
  useLoopingAudio(audioPath, sound, slug);
  useEffect(() => { setSound(initialRoomSound()); }, [slug]);
  const immersive = standalone && new URLSearchParams(window.location.search).get('form') === 'immersive';
  const capability = capabilities(piece.version, overlayKind(piece.version), immersive, 'DeviceOrientationEvent' in window);
  const binding = capability.binding;
  const controls = capability.controls;
  const [resetKey, setResetKey] = useState(0);
  const frame = useRef<HTMLIFrameElement>(null);
  const downloadRecord = useRef<import('../../../core/pieceAdditions.js').AdditionRecord | null>(null);
  const viewer = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const photo = readSetting(piece.version.htmlCode, 'piece-type') === 'photo';
  const [localControls, setLocalControls] = useState(true);
  const [localEditor, setLocalEditor] = useState(true);
  const { controlsOn, editorOn, setControlsOn, setEditorOn } = viewOptions ?? {
    controlsOn: localControls, editorOn: localEditor, setControlsOn: setLocalControls, setEditorOn: setLocalEditor,
  };
  const [photoPermission, setPhotoPermission] = useState(false);
  const three = !photo && pieceKind(piece.version) === '3d';
  const localThree = three && !mayEdit && hasLocalThree(slug);
  const visitorAllowed = readSetting(piece.version.htmlCode, 'visitor-editing') === 'on';
  const canEdit = photo || (!three && !immersive) ? photoPermission : three ? mayEdit || visitorAllowed : mayEdit;
  const { fullscreen, toggle: toggleFullscreen } = useViewFullscreen(photo ? surface : viewer);
  const { capture, capturing, captureFailed } = useFrameCapture(frame, slug);
  const Mount = mountFor(piece, immersive);
  const download = !mayEdit && VisitorDownload && readSetting(piece.version.htmlCode, 'visitor-download') === 'on'
    ? <VisitorDownload slug={slug} frame={frame} record={downloadRecord} capture={capture} />
    : OwnerAction && <OwnerAction slug={piece.slug} />;
  const chrome = <>
    <div className="piece-view-chrome"><Controls {...{ viewPiece: piece }} {...(!standalone || immersive ? { scheme: { controls, binding, sound: audioPath || controls.sound ? sound : undefined, changeSound: setSound } } : {})} {...{ instrumentControls: binding && <div className="exhibit-controls" style={{ display: 'contents' }}><InstrumentControls viewer={viewer} {...(audioPath || controls.sound ? { sound } : {})} binding={{ ...binding, slug, controls }} /></div> }} {...(immersive ? { resetView: () => setResetKey(n => n + 1) } : {})} slug={piece.slug} standalone={standalone}
      fullscreen={fullscreen} hideFullscreen={photo && fullscreen} toggleFullscreen={() => void toggleFullscreen()} capture={capture}
      capturing={capturing} captureFailed={captureFailed}
      love={Love && <Love slug={piece.slug} />} download={download} /></div>
    <div className="piece-view-toggles" role="group" aria-label="View options">
    {signedIn && !mayEdit && getToken && ForkAction && readSetting(piece.version.htmlCode, 'forking') === 'on' &&
      <ForkAction slug={slug} html={piece.version.htmlCode} getToken={getToken} />}
      <button type="button" aria-pressed={controlsOn} onClick={() => setControlsOn(on => !on)}>Controls</button>
      {controlsOn && canEdit && <button type="button" aria-pressed={editorOn} onClick={() => setEditorOn(on => !on)}>Editor</button>}
    </div>
  </>;
  return <div ref={viewer} data-controls={controlsOn ? 'on' : 'off'} className={`piece-viewer${standalone ? ' piece-viewer--standalone' : ''}${fullscreen ? ' piece-viewer--fullscreen' : ''}`}>
    {three && (mayEdit || visitorAllowed || localThree) && ThreeEditor && getToken && captureAdditions
      ? <ThreeEditor key={slug + (mayEdit ? ":artist" : ":visitor")} downloadRecord={downloadRecord} artist={mayEdit} visitorAllowed={visitorAllowed} piece={piece} frame={frame} editing={controlsOn && editorOn && (mayEdit || visitorAllowed)} controls={controlsOn} resetKey={resetKey} getToken={getToken} capture={captureAdditions} />
      : <Mount artist={mayEdit} drawingSurface={DrawingSurface} surfaceRef={surface} editing={controlsOn && editorOn} onEditPermission={setPhotoPermission} fullscreen={photo && fullscreen}
      exitFullscreen={() => void toggleFullscreen()} piece={piece} frame={frame} resetKey={resetKey} sound={sound} changeSound={setSound}
      {...(download ? { download } : {})} />}
    {standalone && binding?.hand && <p className="hand-steering-help">Hand steering works in 3D world views with an accessible camera. Module-only Three.js cameras cannot be steered automatically.</p>}
    {standalone && !immersive && audioPath && <div className="piece-view-chrome"><RoomSoundControls state={sound} change={setSound} /></div>}

    {photo && fullscreen && surface.current ? createPortal(chrome, surface.current) : chrome}
    {!photo && fullscreen && !controlsOn && <FullscreenExit exit={() => void toggleFullscreen()} />}
  </div>;
}

type Props = {
  piece: PieceDetail;
  frame: RefObject<HTMLIFrameElement | null>;
  resetKey: number;
};

type MountProps = Props & { artist?: boolean; editing: boolean; onEditPermission: (allowed: boolean) => void; surfaceRef: RefObject<HTMLDivElement | null>; fullscreen: boolean; exitFullscreen: () => void; drawingSurface?: import('react').ComponentType<{ piece: PieceDetail; artist?: boolean; children: ReactNode; surfaceRef?: RefObject<HTMLDivElement | null>; fullscreen?: boolean; exitFullscreen?: () => void; editing?: boolean; onEditPermission?: (allowed: boolean) => void }>; sound: RoomSoundState; changeSound(sound: RoomSoundState): void; download?: ReactNode };

function RegularForm({ artist, piece, frame, drawingSurface: Surface, surfaceRef, fullscreen, exitFullscreen, editing, onEditPermission }: MountProps) {
  const code = readSetting(piece.version.htmlCode, 'piece-type') !== 'photo' && pieceKind(piece.version) === '2d';
  const content = <PieceFrame piece={piece} viewerFrame={frame} hideSurface={code && Boolean(Surface)} />;
  return Surface && (code || readSetting(piece.version.htmlCode, 'piece-type') === 'photo')
    ? <Surface piece={piece} artist={artist} editing={editing} onEditPermission={onEditPermission} surfaceRef={surfaceRef} fullscreen={fullscreen} exitFullscreen={exitFullscreen}>{content}</Surface> : content;
}

export function mountFor(piece: PieceDetail, immersive: boolean) {
  if (!immersive || readSetting(piece.version.htmlCode, 'piece-type') === 'photo') return RegularForm;
  switch (modeOf(piece.version)) {
    case 'three': return ThreeForm;
    case 'aframe': return AFrameForm;
    default: return pieceKind(piece.version) === '2d' ? GalleryForm : WorldForm;
  }
}

function ThreeForm(props: MountProps) { return <WorldForm {...props} />; }
function AFrameForm(props: MountProps) { return <WorldForm {...props} />; }

function ImmersiveFrame({ piece, frame, world = false, onEscape }: Omit<Props, 'resetKey'> & { world?: boolean; onEscape?: () => void }) {
  const [failed, setFailed] = useState(false);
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
    <iframe ref={frame} className="piece-frame" title={piece.title}
      sandbox="allow-scripts" srcDoc={buildPieceDocument({ title: piece.title, version: piece.version, additions: piece.additions, surface: piece.surface, pageSurface: true, thumbnailCapture: true, worldSteering: world, escapeToParent: Boolean(onEscape) })} />
    <SurfaceCanvas surface={piece.surface} />
    {failed && <div className="piece-frame-error" role="alert">
      <p>This piece could not run.</p>
      <a className="button button--secondary" href={'/workspace/piece/' + encodeURIComponent(piece.slug)}>Open editor to restore a version</a>
      <a className="button button--secondary" href="/">Back to the universe</a>
    </div>}
  </div>;
}

const PIECE_REPEAT_MS = 90;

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

function GalleryForm({ piece, frame, resetKey, sound, changeSound, download }: Props & { sound: RoomSoundState; changeSound(sound: RoomSoundState): void; download?: ReactNode }) {
  const [angle, setAngle] = useState({ x: 0, y: 0 });
  const [position, setPosition] = useState(galleryStart);
  const [zoom, setZoom] = useState(.5);
  const [height, setHeight] = useState(0);
  const floating = useFloatRepeat(PIECE_REPEAT_MS, (direction, amount) => setHeight(h => Math.max(-120, Math.min(120, h + direction * amount * 3))));
  const [open, setOpen] = useState(false);
  const gyro = useGyroscope(({ yaw, pitch }) => setAngle(a => ({
    x: Math.max(-28, Math.min(28, a.x + pitch)),
    y: Math.max(-45, Math.min(45, a.y - yaw)),
  })), !open);
  const angleRef = useRef(angle.y);
  angleRef.current = angle.y;
  const drag = useRef<{ x: number; y: number } | null>(null);
  const repeat = useRef<number | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const overlayFrame = useRef<HTMLIFrameElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const roomView = useRef<HTMLDivElement>(null);
  const [artBounds, setArtBounds] = useState<{ left: number; top: number; width: number; height: number }>();
  const turn = (x: number, y: number) => setAngle(a => ({
    x: Math.max(-28, Math.min(28, a.x + x)),
    y: Math.max(-45, Math.min(45, a.y + y)),
  }));
  function stop() { if (repeat.current !== null) clearInterval(repeat.current); repeat.current = null; }
  function start(key: Direction) {
    stop();
    const step = () => setPosition(p => moveGallery(p, angleRef.current, key, 12));
    step(); repeat.current = window.setInterval(step, PIECE_REPEAT_MS);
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
    setZoom(.5); setHeight(0);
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
      step(); timer = window.setInterval(step, PIECE_REPEAT_MS);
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
    <div className="gallery-room" style={{ transform: `scale(${.5 + zoom}) rotateX(${angle.x}deg) rotateY(${angle.y}deg) translate3d(${-position.x}px, ${height}px, ${-position.z}px)` }}>
      <div className="gallery-wall" /><div className="gallery-floor" /><div className="gallery-ceiling" />
      <div ref={art} className="gallery-art">
        <ImmersiveFrame piece={piece} frame={frame} />
      </div>
    </div>
    <button ref={opener} className="gallery-open" type="button" aria-label={modeOf(piece.version) === 'c2_interactive' ? 'Open interactive view' : 'Open artwork full view'} style={artBounds}
      onPointerDown={e => e.stopPropagation()} onClick={() => { stop(); setOpen(true); }} />
    {gyro.available && <div className="world-gyro" onPointerDown={e => e.stopPropagation()}>
      <button type="button" aria-pressed={gyro.active} onClick={() => void gyro.toggle()}>Gyroscope</button>
      {gyro.error && <span role="status">Gyroscope permission unavailable.</span>}
    </div>}
    <div className="immersive-tools" onPointerDown={e => e.stopPropagation()}>
      <MovementCross onPressStart={d => start(crossKeys[d])} onPressEnd={stop}
        turnLeft={() => turn(0, -5)} turnRight={() => turn(0, 5)}
        reset={() => { stop(); setAngle({ x: 0, y: 0 }); setPosition(galleryStart); setZoom(.5); setHeight(0); }}
        floatUp={{ onPressStart: () => floating.start(1), onPressEnd: floating.stop }}
        floatDown={{ onPressStart: () => floating.start(-1), onPressEnd: floating.stop }} />
      <ZoomSlider value={zoom} onChange={setZoom} />
    </div>
    {open && <WallOverlay pieces={[{ ...piece, updatedAt: '', thumbnailUrl: null }]} index={0}
      select={() => {}} close={() => setOpen(false)} sound={sound} change={changeSound} download={download}
      renderFrame={escape => <ImmersiveFrame piece={piece} frame={overlayFrame} onEscape={escape} />} />}
  </div>;
}

function WorldForm({ piece, frame, resetKey }: MountProps) {
  const [cameraReady, setCameraReady] = useState(false);
  const gyro = useGyroscope(change => {
    frame.current?.contentWindow?.postMessage({ type: 'augmentrart:orientation', ...change }, '*');
  }, cameraReady);
  useEffect(() => {
    function receive(event: MessageEvent) {
      if (event.source === frame.current?.contentWindow && event.data?.type === 'augmentrart:camera-ready') setCameraReady(true);
    }
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [frame]);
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
  function motion(motion: string, amount = 0) {
    frame.current?.contentWindow?.postMessage({ type: 'augmentrart:view-motion', motion, amount }, '*');
  }
  const floating = useFloatRepeat(PIECE_REPEAT_MS, (direction, amount) => motion('float', direction * amount * .045));
  const held = useRef<string | null>(null);
  function keyDirection(key: string): Direction | null {
    return isDirection(key) ? key : null;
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
    {gyro.available && <div className="world-gyro"><button type="button" aria-pressed={gyro.active} onClick={() => void gyro.toggle()}>Gyroscope</button>
      {gyro.error && <span role="status">Gyroscope permission unavailable.</span>}</div>}
    <div className="immersive-world__scale" style={{ transform: `scale(${.5 + zoom})` }}>
      <ImmersiveFrame piece={piece} frame={frame} world />
    </div>
    <div className="immersive-tools">
      <MovementCross onPressStart={d => send(crossKeys[d])} onPressEnd={() => send(null)}
        turnLeft={() => motion('turn-left')} turnRight={() => motion('turn-right')}
        reset={() => { frame.current?.contentWindow?.postMessage({ type: 'augmentrart:reset-view' }, '*'); setZoom(.5); }}
        floatUp={{ onPressStart: () => floating.start(1), onPressEnd: floating.stop }}
        floatDown={{ onPressStart: () => floating.start(-1), onPressEnd: floating.stop }} />
      <ZoomSlider value={zoom} onChange={setZoom} />
    </div>
  </div>;
}
