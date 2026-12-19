import { roomLook, ROOM_LOOK_DEFAULTS, type RoomLook } from '../../../core/roomLook.js';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { moveTo, moveAction } from '../../../core/roomMove.js';
import { roomLayout, SLOT_PITCH, ROOM_MARGIN } from '../../../core/roomLayout.js';
import { exhibitSlots, type ExhibitPosition } from '../../../core/exhibitSlots.js';
import type { InstrumentBinding } from '../../../core/instrumentSignals.js';
import { fetchArtist, fetchGallery, type GalleryPiece } from '../../api.js';
import { RoomPiece } from '../../components/RoomPiece.js';
import { createRoomMicrophone } from './roomMicrophone.js';
import { microphoneMessage, type MicrophoneState } from '../../../core/microphoneState.js';
import RoomCamera from './RoomCamera.js';
import { RoomDownload } from './RoomDownloads.js';
import WallOverlay, { RoomSoundControls } from '../../components/WallOverlay.js';
import { createSilentRoomController } from './SilentRoomController.js';
import { directionStep, isRoomDirection, moveRoom, type RoomDirection } from './movement.js';
import { createRoomSound, initialRoomSound, type RoomSoundState } from '../../components/roomSound.js';

const start = { x: 0, z: 0 };
const notes = 'asdfghjk';
const pitches = [60,62,64,65,67,69,71,72];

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
  const [binding, setBinding] = useState<InstrumentBinding | null>(null);
  const [micState, setMicState] = useState<MicrophoneState>('idle');
  const [micUnmuted, setMicUnmuted] = useState(false);
  const microphone = useMemo(() => createRoomMicrophone(setMicState), []);
  const audio = useRef<ReturnType<typeof createRoomSound> | null>(null);
  const soundRef = useRef(sound); soundRef.current = sound;
  const bindingRef = useRef(binding); bindingRef.current = binding;
  const frame = useRef<HTMLIFrameElement | null>(null);
  const controller = useMemo(createSilentRoomController, []);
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
  const held = useRef<RoomDirection | null>(null);
  const timer = useRef<number | null>(null);
  const close = useRef<HTMLButtonElement>(null);
  const [cameraWall, setCameraWall] = useState<HTMLDivElement | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const layout = useMemo(() => roomLayout(pieces.length, SLOT_PITCH, ROOM_MARGIN), [pieces.length]);
  const slots = useMemo(() => layout.slots.map((slot, i) => ({ ...slot, id: pieces[i]!.slug })), [layout, pieces]);
  const { extent } = layout;
  const selection = exhibitSlots(slots, position, width);
  const focus = selection.live[0];
  const current = overlay === null ? focus : pieces[overlay]?.slug;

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
    setBinding(null); audio.current?.stop(); microphone.stop(); setMicUnmuted(false);
    return () => microphone.stop();
  }, [current, overlay, microphone]);
  const register = useCallback((node: HTMLIFrameElement | null) => { frame.current = node; }, []);
  const onBinding = useCallback((value: InstrumentBinding | null) => { setBinding(value); }, []);
  function changeSound(next: RoomSoundState) {
    soundRef.current = next; setSound(next);
    microphone.volume(next.muted || !next.engineOn ? 0 : next.volume);
    if (next.muted || !next.engineOn) audio.current?.stop();
  }
  function note(midi: number, on: boolean) {
    const state = soundRef.current;
    if (!bindingRef.current || bindingRef.current.instrument === 'none') return;
    audio.current?.note(midi, on, state);
    if (state.engineOn && !state.muted) frame.current?.contentWindow?.postMessage({ type: 'augmentrart:note', midi, on }, '*');
  }
  function step(key: RoomDirection, amount = 32) {
    const d = directionStep(key);
    setPosition(p => moveRoom(p, angle.y, d.sideways*amount, d.forward*amount, extent));
  }
  function stop() {
    held.current = null;
    if (timer.current !== null) clearInterval(timer.current);
    timer.current = null;
  }
  function startMove(key: RoomDirection) {
    cancelGlide(); stop(); held.current = key; step(key);
    timer.current = window.setInterval(() => step(key), 40);
  }
  useEffect(() => {
    function down(e: KeyboardEvent) {
      cancelGlide();
      if (e.key === 'Escape' && overlay !== null) { setOverlay(null); return; }
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement)?.tagName ?? '') && e.target !== document.body) return;
      if (overlay === null && isRoomDirection(e.key)) {
        e.preventDefault(); if (!e.repeat) startMove(e.key);
      }
      const n = notes.indexOf(e.key.toLowerCase());
      if (n >= 0 && !e.repeat) note(pitches[n]!, true);
    }
    function up(e: KeyboardEvent) {
      if (e.key === held.current) stop();
      const n = notes.indexOf(e.key.toLowerCase()); if (n >= 0) note(pitches[n]!, false);
    }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', stop);
    return () => { stop(); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', stop); };
  }, [angle.y, extent, overlay]);
  useEffect(() => {
    if (overlay !== null) close.current?.focus();
    else if (opener.current) { opener.current.focus(); opener.current = null; }
  }, [overlay]);
  useEffect(() => {
    let last = 0, animation = 0;
    function tick(now: number) {
      const elapsed = last ? Math.min(3, (now-last)/16.67)*3 : 0; last = now;
      if (overlay === null) {
        const look = controller.look();
        if (look.x || look.y) setAngle(a => ({ x: Math.max(-28, Math.min(28, a.x + look.y*elapsed*4)), y: Math.max(-55, Math.min(55, a.y + look.x*elapsed*4)) }));
        setPosition(p => controller.step(p, angle.y, extent, elapsed));
      }
      animation = requestAnimationFrame(tick);
    }
    animation = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animation);
  }, [controller, angle.y, extent, overlay]);
  function open(index: number, button?: HTMLButtonElement) {
    cancelGlide(); stop(); opener.current = button ?? null; setBinding(null); setOverlay(index);
  }
  const soundAvailable = binding && (binding.instrument !== 'none' || binding.mic);
  const micControls = binding?.mic && <div className="room-microphone">
    <button onClick={() => {
      if (micState === 'starting' || micState === 'live') {
        microphone.stop(); setMicUnmuted(false);
      } else void microphone.press(binding.effects ?? [], sound.muted || !sound.engineOn ? 0 : sound.volume);
    }}>{micState === 'starting' ? 'Cancel microphone' : micState === 'live' ? 'Stop microphone' : 'Start microphone'}</button>
    {micState === 'live' && <button onClick={() => {
      microphone.unmute(!micUnmuted); setMicUnmuted(!micUnmuted);
    }}>{micUnmuted ? 'Mute microphone' : 'Unmute microphone'}</button>}
    <span role="status">{micState === 'starting' ? 'Waiting for microphone permission.' : microphoneMessage[micState]}</span>
  </div>;
  return <main className="room-page">
    <header className="room-toolbar"><Link to={artist ? '/artist/' + encodeURIComponent(artist) : '/'}>Back</Link><h1>{title}</h1><RoomDownload /></header>
    {status === 'loading' && <p role="status">Loading room</p>}
    {status === 'error' && <p role="alert">We could not load this room. <button onClick={() => setAttempt(n => n+1)}>Try again</button></p>}
    {status === 'ready' && !pieces.length && <p>This room has no pieces yet.</p>}
    {status === 'ready' && pieces.length > 0 && <>
      <div className="room-scene" tabIndex={0} aria-label="Collection room. Drag to look or use arrow keys to walk."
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
            <div className="room-slot__surface">
              {overlay === null && selection.live.includes(piece.slug)
                ? <RoomPiece piece={piece} {...(piece.slug === focus ? { register, onBinding } : {})} />
                : piece.thumbnailUrl ? <img src={piece.thumbnailUrl} alt="" /> : <span>No thumbnail</span>}
            </div>
            <button className="room-slot__open" onClick={e => { if (moveAction('piece', piece.slug === focus) === 'open') open(i, e.currentTarget); else go({ x: slots[i]!.x, z: -250 }); }} aria-label={`Open ${piece.title}`}>{piece.title} · {piece.artist.name}</button>
          </div>)}
        </div>
      </div>
      <div className="room-directions" role="group" aria-label="Move around room" onPointerDown={cancelGlide}>
        {(['Turn left','Forward','Back','Turn right'] as const).map((label, i) =>
          <button key={label} onClick={() => {
            cancelGlide();
            if (i === 0 || i === 3) setAngle(a => ({ ...a, y: Math.max(-55, Math.min(55, a.y + (i === 0 ? -15 : 15))) }));
            else step(i === 1 ? 'ArrowUp' : 'ArrowDown');
          }}>{label}</button>)}
      </div>
      <RoomCamera wall={cameraWall} onSample={(sample, now) => { if (sample.present) cancelGlide(); controller.sample(sample, now); }} />
      <div className="room-toolbar">
        <span role="status">{overlay === null ? selection.live.length : 0} live slots</span>
        {focus && pieces.find(p => p.slug === focus)?.thumbnailUrl && <Link to={`/room/image/${encodeURIComponent(focus)}`}>View focused image</Link>}
        {overlay === null && soundAvailable && <><RoomSoundControls state={sound} change={changeSound} />
          {micControls}
          {sound.engineOn && <div className="room-notes" aria-label="Room instrument">
            {pitches.map((pitch, i) => <button key={pitch} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); note(pitch, true); }}
              onPointerUp={() => note(pitch, false)} onPointerCancel={() => note(pitch, false)}
              onClick={e => { if (e.detail === 0) { note(pitch, true); note(pitch, false); } }}>{notes[i]!.toUpperCase()}</button>)}
          </div>}</>}
      </div>
      {overlay !== null && <><WallOverlay pieces={pieces} index={overlay} select={i => { setBinding(null); setOverlay(i); }}
        close={() => setOverlay(null)} microphone={<><RoomDownload slug={pieces[overlay]?.slug} />{micControls}</>} sound={sound} change={changeSound} register={register} onBinding={onBinding} />
        <button ref={close} className="room-overlay-close-focus" tabIndex={-1} onClick={() => setOverlay(null)}>Close room overlay</button></>}
    </>}
  </main>;
}
