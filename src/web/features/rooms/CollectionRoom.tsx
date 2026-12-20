import { roomLook, ROOM_LOOK_DEFAULTS, type RoomLook } from '../../../core/roomLook.js';
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { moveTo, moveAction } from '../../../core/roomMove.js';
import { roomLayout, SLOT_PITCH, ROOM_MARGIN } from '../../../core/roomLayout.js';
import { exhibitSlots, type ExhibitPosition } from '../../../core/exhibitSlots.js';
import type { InstrumentBinding } from '../../../core/instrumentSignals.js';
import { fetchArtist, fetchGallery, type GalleryPiece } from '../../api.js';
import { RoomPiece } from '../../components/RoomPiece.js';
import { useRoomMicrophone } from './roomMicrophone.js';
import RoomCamera from './RoomCamera.js';
import { RoomDownload } from './RoomDownloads.js';
import { InstrumentControls } from '../../components/InstrumentControls.js';
import type { ExhibitControls } from '../../../core/exhibitControls.js';
import WallOverlay, { useLoopingAudio, RoomSoundControls, ScreenshotButton, useRoomCapture, roomCaptureRoute, useViewFullscreen, FullscreenExit, FullscreenNotice } from '../../components/WallOverlay.js';
import { createSilentRoomController } from './SilentRoomController.js';
import { directionStep, isRoomDirection, moveRoom, type RoomDirection } from './movement.js';
import { createRoomSound, initialRoomSound, type RoomSoundState } from '../../components/roomSound.js';
import { sharedTracking } from '../../sharedTracking.js';

const start = { x: 0, z: 0 };

const HandReadout = memo(function HandReadout({ readout, controller }: { readout: ReturnType<typeof sharedTracking.createReadout>; controller: ReturnType<typeof createSilentRoomController> }) {
  const [snapshot, setSnapshot] = useState(() => readout.snapshot(0, 0));
  useEffect(() => {
    const timer = window.setInterval(() => {
      const { offset, turnRate } = controller.readout();
      setSnapshot(readout.snapshot(offset, turnRate));
    }, 250);
    return () => window.clearInterval(timer);
  }, [readout, controller]);
  return <aside className="room-hand-readout" aria-label="Hand readout" aria-live="off">
    <strong>Hand readout</strong>
    <span>Delegate: {snapshot.delegate ?? 'Starting'}</span>
    <span>Frame rate: {snapshot.fps ? snapshot.fps.toFixed(1) + ' fps' : 'Measuring'}</span>
    <span>Absent samples: {snapshot.absentPercent.toFixed(1)}%</span>
    <span>Wrist offset: {snapshot.offset.toFixed(3)}</span>
    <span>Implied turn: {snapshot.turnRate.toFixed(1)} deg/s</span>
  </aside>;
});

export default function CollectionRoom() {
  const [query] = useSearchParams();
  const artist = query.get('artist');
  const [look, setLook] = useState<RoomLook>(ROOM_LOOK_DEFAULTS);
  useEffect(() => {
    let live = true;
    setLook(ROOM_LOOK_DEFAULTS);
    if (!artist) void fetch('/api/platform-room-look').then(response => {
      if (!response.ok) throw new Error('Room look unavailable');
      return response.json() as Promise<{ look: unknown }>;
    }).then(result => { if (live) setLook(roomLook(result.look)); }).catch(() => {});
    return () => { live = false; };
  }, [artist]);
  const [pieces, setPieces] = useState<GalleryPiece[]>([]);
  const [title, setTitle] = useState('Collection room');
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [position, setPosition] = useState<ExhibitPosition>(start);
  const [angle, setAngle] = useState({ x: 0, y: 0 });
  const [width, setWidth] = useState(window.innerWidth);
  const [overlay, setOverlay] = useState<number | null>(null);
  const [sound, setSound] = useState(initialRoomSound);
  const [audioPath, setAudioPath] = useState('');
  const receiveAudio = useCallback((path: string) => setAudioPath(path), []);
  const [binding, setBinding] = useState<InstrumentBinding | null>(null);
  const { owner: microphone, controls: micControls } = useRoomMicrophone(binding, sound);
  const audio = useRef<ReturnType<typeof createRoomSound> | null>(null);
  const soundRef = useRef(sound); soundRef.current = sound;
  const frame = useRef<HTMLIFrameElement | null>(null);
  const controller = useMemo(createSilentRoomController, []);
  const readout = useMemo(() => sharedTracking.createReadout(), []);
  const tracking = useRef(false);
  const [handActive, setHandActive] = useState(false);
  const onTrackingChange = useCallback((active: boolean) => {
    tracking.current = active;
    if (!active) readout.reset();
    setHandActive(active);
  }, [readout]);
  const glide = useRef<{ path: ExhibitPosition[]; frame: number } | null>(null);
  const positionRef = useRef(position); positionRef.current = position;
  function cancelGlide() {
    if (glide.current) cancelAnimationFrame(glide.current.frame);
    glide.current = null;
  }
  function go(target: ExhibitPosition) {
    cancelGlide();
    const path = moveTo(positionRef.current, target, extent, window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (path.length === 1) { setPosition(path[0]!); return; }
    let i = 0;
    function advance() {
      if (!glide.current) return;
      setPosition(path[i++]!);
      if (i < path.length) glide.current.frame = requestAnimationFrame(advance);
      else glide.current = null;
    }
    glide.current = { path, frame: requestAnimationFrame(advance) };
  }
  useEffect(() => () => cancelGlide(), []);
  const dragged = useRef(false);
  const drag = useRef<{ x: number; y: number } | null>(null);
  type Motion = RoomDirection | 'TurnLeft' | 'TurnRight';
  const held = useRef<Motion | null>(null);
  const animation = useRef<number | null>(null);
  const pointer = useRef<number | null>(null);
  const angleRef = useRef(angle); angleRef.current = angle;
  const scene = useRef<HTMLDivElement>(null);
  const focusedViewer = useRef<HTMLDivElement>(null);
  const { fullscreen, refused, toggle, exit } = useViewFullscreen(scene);
  const close = useRef<HTMLButtonElement>(null);
  const [cameraWall, setCameraWall] = useState<HTMLDivElement | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const layout = useMemo(() => roomLayout(pieces.length, SLOT_PITCH, ROOM_MARGIN), [pieces.length]);
  const slots = useMemo(() => layout.slots.map((slot, i) => ({ ...slot, id: pieces[i]!.slug })), [layout, pieces]);
  const { extent } = layout;
  const selection = exhibitSlots(slots, position, width);
  const focus = selection.live[0];
  const current = overlay === null ? focus : pieces[overlay]?.slug;
  useLoopingAudio(overlay === null ? audioPath : '', sound, focus);

  useEffect(() => {
    let live = true;
    setStatus('loading'); setPieces([]); setPosition(start); setOverlay(null); setBinding(null);
    void (async () => {
      try {
        let offset = 0;
        for (; live;) {
          let batch: GalleryPiece[];
          let more: boolean;
          if (artist) {
            const page = await fetchArtist(artist, offset);
            if (!page) throw new Error('Artist unavailable');
            if (live) setTitle(page.artist.name + ' room');
            batch = page.pieces; more = Boolean(page.hasMore);
          } else {
            const page = await fetchGallery(100, offset, true);
            batch = page.pieces; more = offset + batch.length < page.total;
          }
          if (!live) return;
          if (batch.length) {
            // Centered layouts shift existing slots when another page arrives.
            const first = offset === 0;
            const shift = offset ? -batch.length * SLOT_PITCH / 2 : -(batch.length - 1) * SLOT_PITCH / 2;
            cancelGlide();
            setPosition(p => ({ ...p, x: first ? shift : p.x + shift }));
            setPieces(p => [...p, ...batch]);
            offset += batch.length;
          }
          setStatus('ready');
          if (!more || !batch.length) break;
        }
        if (live && !artist) setTitle('Collection room');
      } catch { if (live) setStatus('error'); }
    })();
    return () => { live = false; };
  }, [artist, attempt]);
  useEffect(() => {
    const resize = () => setWidth(window.innerWidth);
    window.addEventListener('resize', resize);
    audio.current = createRoomSound();
    return () => { window.removeEventListener('resize', resize); audio.current?.dispose(); audio.current = null; };
  }, []);
  useLayoutEffect(() => {
    setBinding(null); setAudioPath(''); audio.current?.stop(); microphone.stop();
    const next = { ...soundRef.current, engineOn: false }; soundRef.current = next; setSound(next);
    return () => microphone.stop();
  }, [current, overlay, microphone]);
  const register = useCallback((node: HTMLIFrameElement | null) => { frame.current = node; }, []);
  const onBinding = useCallback((value: InstrumentBinding | null) => { setBinding(value); }, []);
  function changeSound(next: RoomSoundState) {
    soundRef.current = next; setSound(next);
    microphone.volume(next.muted || !next.engineOn ? 0 : next.volume);
    if (next.muted || !next.engineOn) audio.current?.stop();
  }
  const shot = useRoomCapture(scene, roomCaptureRoute(overlay));
  function advanceMotion(key: Motion) {
    if (key === 'TurnLeft' || key === 'TurnRight') {
      const previous = angleRef.current;
      const y = Math.max(-55, Math.min(55, previous.y + (key === 'TurnLeft' ? -15 : 15)));
      if (y === previous.y) return false;
      angleRef.current = { ...previous, y }; setAngle(angleRef.current); return true;
    }
    const d = directionStep(key);
    const previous = positionRef.current;
    const next = moveRoom(previous, angleRef.current.y, d.sideways * 32, d.forward * 32, extent);
    if (next.x === previous.x && next.z === previous.z) return false;
    positionRef.current = next; setPosition(next); return true;
  }
  function stop() {
    held.current = null; pointer.current = null;
    if (animation.current !== null) cancelAnimationFrame(animation.current);
    animation.current = null;
  }
  function startMove(key: Motion) {
    cancelGlide(); stop(); held.current = key;
    if (!advanceMotion(key)) { stop(); return; }
    let last = performance.now();
    function tick(now: number) {
      if (!held.current) return;
      // Use the same 32-unit step every 40 ms for keys and pointers.
      if (now - last >= 40) {
        last = now - ((now - last) % 40);
        if (!advanceMotion(key)) { stop(); return; }
      }
      animation.current = requestAnimationFrame(tick);
    }
    animation.current = requestAnimationFrame(tick);
  }
  useEffect(() => {
    function down(e: KeyboardEvent) {
      if (e.key === 'Escape' && overlay !== null) { if (!document.fullscreenElement) setOverlay(null); return; }
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement)?.tagName ?? '') ||
        (e.target as HTMLElement)?.isContentEditable) return;
      if (overlay === null && isRoomDirection(e.key)) {
        e.preventDefault(); if (!e.repeat) startMove(e.key);
      }
    }
    function up(e: KeyboardEvent) {
      if (e.key === held.current && pointer.current === null) stop();
    }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', stop);
    return () => { stop(); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', stop); };
  }, [extent, overlay]);
  useEffect(() => {
    if (overlay !== null) close.current?.focus();
    else if (opener.current) { opener.current.focus(); opener.current = null; }
  }, [overlay]);
  useEffect(() => {
    let last = 0, animation = 0;
    function tick(now: number) {
      if (tracking.current && overlay === null) readout.frame(now);
      const elapsed = last ? Math.min(3, (now-last)/16.67)*3 : 0; last = now;
      if (overlay === null) {
        const look = controller.look();
        if (look.x || look.y) setAngle(a => ({ x: Math.max(-28, Math.min(28, a.x + look.y*elapsed*4)), y: Math.max(-55, Math.min(55, a.y + look.x*elapsed*4)) }));
        setPosition(p => controller.step(p, angleRef.current.y, extent, elapsed));
      }
      animation = requestAnimationFrame(tick);
    }
    animation = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animation);
  }, [controller, extent, overlay, readout]);
  async function open(index: number, button?: HTMLButtonElement) {
    if (document.fullscreenElement === scene.current && !await exit()) return;
    cancelGlide(); stop(); opener.current = button ?? null; setBinding(null); setOverlay(index);
  }
  const soundAvailable = Boolean(audioPath || (binding && (binding.instrument !== 'none' || binding.mic)));
  const instrumentControls = (binding as (InstrumentBinding & { controls?: ExhibitControls }) | null)?.controls;
  return <main className="room-page">
    <header className="room-toolbar"><Link to={artist ? '/artist/' + encodeURIComponent(artist) : '/'}>Back</Link><h1>{title}</h1><RoomDownload /></header>
    {status === 'loading' && <p role="status">Loading room</p>}
    {status === 'error' && <p role="alert">We could not load this room. <button onClick={() => setAttempt(n => n+1)}>Try again</button></p>}
    {status === 'ready' && !pieces.length && <p>This room has no pieces yet.</p>}
    {status === 'ready' && pieces.length > 0 && <>
      <div ref={scene} className={`room-scene${fullscreen ? ' room-view-fullscreen' : ''}`} tabIndex={0} aria-label="Collection room. Drag to look or use arrow keys to walk."
        onPointerDown={e => { if ((e.target as HTMLElement).closest('button, a, iframe, input')) return;
          cancelGlide(); dragged.current = false; drag.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={e => { const d = drag.current; if (!d) return;
          if (Math.abs(e.clientX-d.x) + Math.abs(e.clientY-d.y) > 2) dragged.current = true;
          setAngle(a => ({ x: Math.max(-28, Math.min(28, a.x + (e.clientY-d.y)*.18)), y: Math.max(-55, Math.min(55, a.y + (e.clientX-d.x)*.18)) }));
          drag.current = { x: e.clientX, y: e.clientY }; }}
        onClick={e => {
          if (dragged.current || (e.target as HTMLElement).closest('button, a, iframe, input')) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const x = (e.clientX - rect.left - rect.width / 2) * 1.6;
          const z = Math.max(-900, Math.min(900, (rect.top + rect.height * .5 - e.clientY) * 4));
          const a = angle.y * Math.PI / 180;
          go({ x: position.x + x * Math.cos(a) - z * Math.sin(a), z: position.z + x * Math.sin(a) + z * Math.cos(a) });
        }}
        onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
        <div className={`room-world room-frame--${look.frame}`} style={{
          '--room-wall': look.wall === ROOM_LOOK_DEFAULTS.wall ? undefined : look.wall,
          '--room-floor': look.floor === ROOM_LOOK_DEFAULTS.floor ? undefined : look.floor,
          '--room-ceiling': look.ceiling === ROOM_LOOK_DEFAULTS.ceiling ? undefined : look.ceiling,
          "--wall-length": `${layout.wallLength}px`, transform: `rotateX(${angle.x}deg) rotateY(${angle.y}deg) translate3d(${-position.x}px,0,${-position.z}px)` } as React.CSSProperties}>
          <div className="room-back-wall" ref={setCameraWall} />
          <div className="room-floor" /><div className="room-ceiling" />
          <div className="room-end room-end--left" /><div className="room-end room-end--right" />
          {pieces.map((piece, i) => <div key={piece.slug} className="room-slot" data-live={overlay === null && selection.live.includes(piece.slug)}
            style={{ transform: `translate3d(calc(-50% + ${slots[i]!.x}px), -50%, -500px)` }}>
            <div className="room-slot__surface" ref={piece.slug === focus && overlay === null ? focusedViewer : undefined}>
              {overlay === null && selection.live.includes(piece.slug)
                ? <RoomPiece piece={piece} {...(piece.slug === focus ? { register, onBinding, onAudio: receiveAudio } : {})} />
                : piece.thumbnailUrl ? <img src={piece.thumbnailUrl} alt="" /> : <span>No thumbnail</span>}
            </div>
            <button className="room-slot__open" onClick={e => { if (moveAction('piece', piece.slug === focus) === 'open') open(i, e.currentTarget); else go({ x: slots[i]!.x, z: -250 }); }} aria-label={`Open ${piece.title}`}>{piece.title} · {piece.artist.name}</button>
          </div>)}
        </div>
      {fullscreen && <FullscreenExit exit={toggle} />}
      <div className="exhibit-controls room-control-menus" onPointerDown={e => e.stopPropagation()} onClick={e => e.stopPropagation()}>
        <div className="room-control-side room-control-side--left">
        <div className="room-control-slot room-control-slot--camera">
          <RoomCamera wall={cameraWall} onTrackingChange={onTrackingChange} onSample={(sample, now) => {
            if (tracking.current) readout.sample(sample.present);
            if (sample.present) cancelGlide(); controller.sample(sample, now);
          }} />
          {handActive && overlay === null && <HandReadout readout={readout} controller={controller} />}
        </div>
        <div className="room-control-slot room-control-slot--view">
          <button onClick={toggle}>{fullscreen ? 'Exit fullscreen' : 'Fullscreen'}</button>
          {refused && <FullscreenNotice />}
          <button onClick={() => { stop(); cancelGlide(); const home = { x: -(pieces.length - 1) * SLOT_PITCH / 2, z: 0 };
            positionRef.current = home; setPosition(home);
            angleRef.current = { x: 0, y: 0 }; setAngle(angleRef.current); }}>Reset view</button>
          <ScreenshotButton {...shot} />
        </div>
        </div>
        <div className="room-control-slot room-control-slot--move room-directions" role="group" aria-label="Move around room">
          {([['Turn left', 'TurnLeft'], ['Forward', 'ArrowUp'], ['Back', 'ArrowDown'], ['Turn right', 'TurnRight']] as const).map(([label, key]) =>
            <button key={label} type="button"
              onPointerDown={e => {
                if (e.button !== 0) return;
                e.currentTarget.setPointerCapture(e.pointerId); startMove(key); pointer.current = e.pointerId;
              }}
              onPointerMove={e => {
                if (pointer.current !== e.pointerId) return;
                const r = e.currentTarget.getBoundingClientRect();
                if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) stop();
              }}
              onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop} onPointerLeave={stop}
              onClick={e => { if (e.detail === 0) { startMove(key); stop(); } }}>{label}</button>)}
        </div>
        <div className="room-control-side room-control-side--right">
        <div className="room-control-slot room-control-slot--sound">
          <span role="status">{selection.live.length} live slots</span>
          {focus && pieces.find(p => p.slug === focus)?.thumbnailUrl && <Link className="button--secondary" to={`/room/image/${encodeURIComponent(focus)}`}>View focused image</Link>}
          {soundAvailable && <><RoomSoundControls state={sound} change={changeSound} />
            </>}
        </div>
        <div className="room-control-slot room-control-slot--piece">
          {focus && <button onClick={e => { const index = pieces.findIndex(p => p.slug === focus);
            if (index >= 0) open(index, e.currentTarget); }}>Open focused piece</button>}
        </div>
        </div>
        <div className="room-control-slot room-control-slot--instrument">
          {overlay === null && binding && instrumentControls?.sound && <InstrumentControls viewer={focusedViewer} sound={sound}
            binding={{ ...binding, mic: false, controls: { ...instrumentControls, camera: false, hand: false } }} />}
        </div>
        <div className="room-control-slot room-control-slot--microphone">{overlay === null && micControls}</div>
      </div>
      </div>
      {overlay !== null && <><WallOverlay pieces={pieces} index={overlay} select={i => { setBinding(null); setOverlay(i); }}
        close={() => setOverlay(null)} microphone={<><RoomDownload slug={pieces[overlay]?.slug} />{micControls}</>} sound={sound} change={changeSound} register={register} onBinding={onBinding} />
        <button ref={close} className="room-overlay-close-focus" tabIndex={-1} onClick={() => setOverlay(null)}>Close room overlay</button></>}
    </>}
  </main>;
}
