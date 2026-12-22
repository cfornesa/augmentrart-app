import { useRoomCapture } from './roomPicture.js';
import { LOOK_YAW, LOOK_PITCH } from '../../../core/handGrammar.js';
import { useAuth } from '@clerk/react';
import { isGalleryAtmosphere, roomAtmospherePath, type GalleryAtmosphere } from '../../../core/galleryAtmosphere.js';
import { MIC_EFFECTS } from '../../../core/sonicPresets.js';
import { SettingsLinks, SoundSettings, SettingSwitch } from '../../components/scheme/SettingsPanel.js';
import { useFloatRepeat } from '../../components/scheme/MovementCross.js';
import { HandStatusPill, type HandStatus } from '../../components/scheme/Toast.js';
import { HandGuideDialog } from '../../components/HandGuide.js';
import { roomLook, ROOM_LOOK_DEFAULTS, type RoomLook } from '../../../core/roomLook.js';
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useSearchParams } from 'react-router';
import { moveTo, moveAction } from '../../../core/roomMove.js';
import { roomLayout, SLOT_PITCH, ROOM_MARGIN } from '../../../core/roomLayout.js';
import { exhibitSlots, withinApproach, type ExhibitPosition } from '../../../core/exhibitSlots.js';
import type { InstrumentBinding } from '../../../core/instrumentSignals.js';
import { fetchArtist, fetchGallery, type GalleryPiece } from '../../api.js';
import { RoomPiece } from '../../components/RoomPiece.js';
import { useRoomMicrophone } from './roomMicrophone.js';
import { useGyroscope, gyroIcon } from '../../components/useGyroscope.js';
import RoomCamera from './RoomCamera.js';
import { RoomDownload } from './RoomDownloads.js';
import { InstrumentControls } from '../../components/InstrumentControls.js';
import type { ExhibitControls } from '../../../core/exhibitControls.js';
import WallOverlay, { ViewingEmbed, CollectionMetadata, useLoopingAudio, roomCaptureRoute, useViewFullscreen, OverlayDialogPanel, type OverlayDialog } from '../../components/WallOverlay.js';
import { ButtonGroup, IconButton, MovementCross, ZoomSlider, PanelSection, PanelRow, type Direction } from '../../components/scheme/index.js';
import { createSilentRoomController } from './SilentRoomController.js';
import { orbitRoom, isRoomDirection, moveRoom, roomDirectionStep, type RoomDirection } from './movement.js';
import { createRoomSound, initialRoomSound, roomAtmospherePlayback, type RoomSoundState } from '../../components/roomSound.js';
import { sharedTracking } from '../../sharedTracking.js';

const ROOM_REPEAT_MS = 40;
const start = { x: 0, z: 0 };
const directionKeys: Record<Direction, RoomDirection> = { forward: 'ArrowUp', back: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
const icons = {
  view: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
  video: 'M3 6h12v12H3Zm12 4 6-4v12l-6-4',
  shot: 'M3 7h4l2-3h6l2 3h4v13H3Zm9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
  sound: 'M3 9h4l5-5v16l-5-5H3Zm12-1q5 4 0 8m3-12q9 8 0 16',
  settings: 'M4 7h16M4 12h16M4 17h16M8 4v6m8-1v6m-6-1v6',
  expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  download: 'M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4',
};
function roomIcon(path: string) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg>;
}

const HandReadout = memo(function HandReadout({ readout, controller }: { readout: ReturnType<typeof sharedTracking.createReadout>; controller: ReturnType<typeof createSilentRoomController> }) {
  const [snapshot, setSnapshot] = useState(() => readout.snapshot(0, 0));
  useEffect(() => {
    const timer = window.setInterval(() => {
      const { offset, turn } = controller.readout();
      setSnapshot(readout.snapshot(offset, turn));
    }, 250);
    return () => window.clearInterval(timer);
  }, [readout, controller]);
  return <aside className="room-hand-readout" aria-label="Hand readout" aria-live="off">
    <strong>Hand readout</strong>
    <span>Delegate: {snapshot.delegate ?? 'Starting'}</span>
    <span>Tracker rate: {snapshot.fps ? snapshot.fps.toFixed(1) + ' fps' : 'Measuring'}</span>
    <span>Absent samples: {snapshot.absentPercent.toFixed(1)}%</span>
    <span>Wrist offset: {snapshot.offset.toFixed(3)}</span>
    <span>Implied yaw: {snapshot.turn.toFixed(1)}°</span>
  </aside>;
});

export function OwnerAtmosphereSettings({ slug, onChange }: { slug: string; onChange(value: GalleryAtmosphere | null): void }) {
  const { getToken, isSignedIn } = useAuth();
  const [setting, setSetting] = useState<GalleryAtmosphere | null>(null);
  const [owner, setOwner] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {
    let live = true;
    setOwner(false);
    if (isSignedIn) void (async () => {
      try {
        const token = await getToken();
        if (!token) return;
        const response = await fetch('/api/uploads/atmosphere/' + encodeURIComponent(slug), { headers: { Authorization: 'Bearer ' + token } });
        if (!response.ok) return;
        const data = await response.json() as { atmosphere: GalleryAtmosphere | null };
        if (live) { setSetting(data.atmosphere); setOwner(true); }
      } catch { /* owner controls remain unavailable */ }
    })();
    return () => { live = false; };
  }, [slug, getToken, isSignedIn]);
  async function save(value: GalleryAtmosphere | null) {
    const token = await getToken();
    if (!token) throw new Error('Sign in again.');
    const response = await fetch('/api/uploads/atmosphere/' + encodeURIComponent(slug), {
      method: 'PUT', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ atmosphere: value })
    });
    if (!response.ok) throw new Error('Could not save atmosphere.');
    setSetting(value); onChange(value);
  }
  async function act(action: () => Promise<void>) {
    setBusy(true); setMessage('');
    try { await action(); setMessage('Atmosphere saved.'); }
    catch { setMessage('Could not save atmosphere. Try again.'); }
    finally { setBusy(false); }
  }
  if (!owner) return null;
  const mic = setting?.mic || false;
  return <details className="room-atmosphere-settings"><summary>Room atmosphere</summary>
    <fieldset disabled={busy}><legend>Sound file</legend>
      <label>{setting ? 'Replace sound file' : 'Upload sound file'} <input type="file" accept=".wav,.ogg,.mp3,audio/*" onChange={event => {
        const file = event.currentTarget.files?.[0]; event.currentTarget.value = '';
        if (!file) return;
        void act(async () => {
          const token = await getToken();
          if (!token) throw new Error('Sign in again.');
          const response = await fetch('/api/uploads?' + new URLSearchParams({ role: 'audio', name: file.name }), {
            method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/octet-stream' }, body: file
          });
          if (!response.ok) throw new Error('Upload failed.');
          const result = await response.json() as { file: { id: string } };
          await save({ source: 'file', fileId: result.file.id, mic });
        });
      }} /></label>
      {setting && <>
        <button type="button" onClick={() => void act(() => save(null))}>Remove atmosphere</button>
        <div className="scheme-panel-row"><span>Microphone</span><SettingSwitch name="Microphone" checked={Boolean(mic)} onChange={enabled => {
          void act(() => save({ ...setting, mic: enabled ? { effects: [] } : false }));
        }} /></div>
        {mic && MIC_EFFECTS.map(effect => <div key={effect.key} className="scheme-panel-row"><span>{effect.name}</span><SettingSwitch name={effect.name} checked={mic.effects.includes(effect.key)}
          onChange={enabled => {
            const effects = enabled ? [...mic.effects, effect.key] : mic.effects.filter(key => key !== effect.key);
            void act(() => save({ ...setting, mic: { effects } }));
          }} /></div>)}
      </>}
    </fieldset><p role="status">{message}</p>
  </details>;
}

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
  const [artistInfo, setArtistInfo] = useState<{ name: string; bio: string } | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [position, setPosition] = useState<ExhibitPosition>(start);
  const [angle, setAngle] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(.5);
  const [openDialog, setOpenDialog] = useState<OverlayDialog>(null);
  const directMic = useRef(false);
  const panel = openDialog === 'settings';
  const [height, setHeight] = useState(0);
  const floating = useFloatRepeat(ROOM_REPEAT_MS, (direction, amount) => setHeight(h => Math.max(-160, Math.min(160, h + direction * amount * 8))));
  const panelToggle = useRef<HTMLButtonElement>(null);
  const [cameraControls, setCameraControls] = useState<HTMLDivElement | null>(null);
  const [instrumentHost] = useState(() => document.createElement('div'));
  const [width, setWidth] = useState(window.innerWidth);
  const [overlay, setOverlay] = useState<number | null>(null);
  const [sound, setSound] = useState(initialRoomSound);
  const [audioPath, setAudioPath] = useState('');
  const receiveAudio = useCallback((path: string) => setAudioPath(path), []);
  const [atmosphere, setAtmosphere] = useState<GalleryAtmosphere | null>(null);
  const [atmosphereUrl, setAtmosphereUrl] = useState('');
  const roomEngine = useRef(false);
  const previousOverlay = useRef<number | null>(null);
  const [binding, setBinding] = useState<InstrumentBinding | null>(null);
  const roomMic = overlay === null && atmosphere?.mic ? {
    instrument: 'none', camera: false, hand: false, placement: 'overlay' as const, mic: true, effects: atmosphere.mic.effects
  } : null;
  const { owner: microphone, controls: micControls } = useRoomMicrophone(roomMic ?? binding, sound);
  const audio = useRef<ReturnType<typeof createRoomSound> | null>(null);
  const soundRef = useRef(sound); soundRef.current = sound;
  const frame = useRef<HTMLIFrameElement | null>(null);
  const controller = useMemo(createSilentRoomController, []);
  const readout = useMemo(() => sharedTracking.createReadout(), []);
  const tracking = useRef(false);
  const [handStatus, setHandStatus] = useState<HandStatus>('off');
  const [gesture, setGesture] = useState<string | null>(null);
  const onTrackingChange = useCallback((status: HandStatus) => {
    tracking.current = status === 'ready';
    if (status === 'off') { readout.reset(); controller.reset(); setGesture(null); }
    setHandStatus(status);
  }, [readout, controller]);
  const handActive = handStatus === 'ready';
  const glide = useRef<{ path: ExhibitPosition[]; frame: number } | null>(null);
  const positionRef = useRef(position); positionRef.current = position;
  const orbitTarget = useRef<string | null>(null);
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
  const gyro = useGyroscope(({ yaw, pitch }) => {
    const a = angleRef.current;
    angleRef.current = { x: Math.max(-28, Math.min(28, a.x + pitch)), y: a.y - yaw };
    setAngle(angleRef.current);
  }, overlay === null);
  const scene = useRef<HTMLDivElement>(null);
  const focusedViewer = useRef<HTMLDivElement>(null);
  const { fullscreen, expanded, toggle, exit } = useViewFullscreen(scene);
  const close = useRef<HTMLButtonElement>(null);
  const [cameraWall, setCameraWall] = useState<HTMLDivElement | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const layout = useMemo(() => roomLayout(pieces.length, SLOT_PITCH, ROOM_MARGIN), [pieces.length]);
  const slots = useMemo(() => layout.slots.map((slot, i) => ({ ...slot, id: pieces[i]!.slug })), [layout, pieces]);
  const { extent } = layout;
  const selection = exhibitSlots(slots, position, width);
  const focus = selection.live[0];
  const current = overlay === null ? focus : pieces[overlay]?.slug;
  useLoopingAudio(overlay === null && !atmosphere ? audioPath : '', sound, focus);
  const playback = roomAtmospherePlayback(sound);
  useLoopingAudio(roomAtmospherePath(atmosphere, atmosphereUrl, overlay),
    { ...sound, engineOn: playback.playing, volume: playback.volume }, 'gallery-atmosphere');

  useEffect(() => {
    let live = true;
    setAtmosphere(null); setAtmosphereUrl('');
    setStatus('loading'); setPieces([]); setArtistInfo(null); setPosition(start); setOverlay(null); setBinding(null);
    void (async () => {
      try {
        let offset = 0;
        for (; live;) {
          let batch: GalleryPiece[];
          let more: boolean;
          if (artist) {
            const page = await fetchArtist(artist, offset);
            if (!page) throw new Error('Artist unavailable');
            if (live) {
              setTitle(page.artist.name + ' room'); setArtistInfo(page.artist);
              const data = page.artist as typeof page.artist & { atmosphere?: unknown; atmosphereUrl?: string | null };
              setAtmosphere(isGalleryAtmosphere(data.atmosphere) ? data.atmosphere : null);
              setAtmosphereUrl(data.atmosphereUrl ?? '');
            }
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
  }, [artist]);
  useEffect(() => {
    const resize = () => setWidth(window.innerWidth);
    window.addEventListener('resize', resize);
    audio.current = createRoomSound();
    return () => { window.removeEventListener('resize', resize); audio.current?.dispose(); audio.current = null; };
  }, []);
  useEffect(() => {
    const node = scene.current;
    if (!node) return;
    function wheel(event: WheelEvent) {
      if ((event.target as HTMLElement).closest('.scheme-settings, .scheme-zoom, .scheme-button-group')) return;
      event.preventDefault();
      if (event.deltaY) setZoom(value => Math.max(0, Math.min(1, value - Math.sign(event.deltaY) * .1)));
    }
    node.addEventListener('wheel', wheel, { passive: false });
    return () => node.removeEventListener('wheel', wheel);
  }, [status, pieces.length]);
  useLayoutEffect(() => {
    setBinding(null); setAudioPath(''); audio.current?.stop(); microphone.stop();
    if (overlay !== null && previousOverlay.current === null) roomEngine.current = soundRef.current.engineOn;
    if (overlay === null && previousOverlay.current === null) roomEngine.current = soundRef.current.engineOn;
    previousOverlay.current = overlay;
    const next = { ...soundRef.current, engineOn: overlay === null && atmosphere ? roomEngine.current : false }; soundRef.current = next; setSound(next);
    return () => microphone.stop();
  }, [current, overlay, microphone]);
  const register = useCallback((node: HTMLIFrameElement | null) => { frame.current = node; }, []);
  const onBinding = useCallback((value: InstrumentBinding | null) => { setBinding(value); }, []);
  function changeSound(next: RoomSoundState) {
    soundRef.current = next; setSound(next);
    microphone.volume(next.muted ? 0 : next.volume);
    if (next.muted || !next.engineOn) audio.current?.stop();
  }
  const shot = useRoomCapture(scene, roomCaptureRoute(overlay));
  function advanceMotion(key: Motion) {
    if (key === 'TurnLeft' || key === 'TurnRight') {
      const previous = angleRef.current;
      const y = previous.y + (key === 'TurnLeft' ? -5 : 5);
      if (y === previous.y) return false;
      angleRef.current = { ...previous, y }; setAngle(angleRef.current); return true;
    }
    const previous = positionRef.current;
    const next = roomDirectionStep(previous, angleRef.current.y, key, extent);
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
      if (now - last >= ROOM_REPEAT_MS) {
        last = now - ((now - last) % ROOM_REPEAT_MS);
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
  }, [extent, overlay, expanded]);
  useEffect(() => {
    if (overlay !== null) close.current?.focus();
    else if (opener.current) { opener.current.focus(); opener.current = null; }
  }, [overlay]);
  useEffect(() => {
    let last = 0, animation = 0;
    function tick(now: number) {
      const elapsed = last ? Math.min(3, (now-last)/16.67)*3 : 0; last = now;
      if (overlay === null) {
        setGesture(current => { const next = controller.gesture(now); return current === next ? current : next; });
        const look = controller.look(now);
        if (look.x || look.y) setAngle(a => ({ x: Math.max(-28, Math.min(28, a.x + look.y*LOOK_PITCH)), y: a.y + look.x*LOOK_YAW }));
        const orbit = controller.orbit(now);
        const action = controller.gesture(now);
        if (action !== 'Orbit' && action !== 'Zoom') orbitTarget.current = null;
        if (orbit && !orbitTarget.current) orbitTarget.current = focus ?? null;
        const target = slots.find(slot => slot.id === orbitTarget.current);
        if (orbit && target) {
          const result = orbitRoom(positionRef.current, target, orbit * elapsed * .2, extent);
          if (result.yaw !== null) { angleRef.current = { ...angleRef.current, y: result.yaw }; setAngle(angleRef.current); }
          positionRef.current = result.position; setPosition(result.position);
        } else if (orbit && !target) {
          setAngle(a => ({ ...a, y: a.y + orbit * elapsed * .2 }));
        } else {
          const next = controller.step(positionRef.current, angleRef.current.y, extent, elapsed, now);
          if (next !== positionRef.current) { positionRef.current = next; setPosition(next); }
        }
      }
      animation = requestAnimationFrame(tick);
    }
    animation = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animation);
  }, [controller, extent, overlay, readout, slots, focus]);
  async function open(index: number, button?: HTMLButtonElement) {
    if (document.fullscreenElement === scene.current && !await exit()) return;
    cancelGlide(); stop(); setOpenDialog(null);
    opener.current = button ?? (document.activeElement instanceof HTMLButtonElement ? document.activeElement : null);
    setBinding(null); setOverlay(index);
  }
  const instrumentControls = (binding as (InstrumentBinding & { controls?: ExhibitControls }) | null)?.controls;
  const soundAvailable = Boolean((overlay === null && atmosphereUrl) || audioPath || instrumentControls?.sound || binding?.mic || roomMic);
  function resetView() {
    stop(); cancelGlide();
    const home = { x: -(pieces.length - 1) * SLOT_PITCH / 2, z: 0 };
    positionRef.current = home; setPosition(home);
    angleRef.current = { x: 0, y: 0 }; setAngle(angleRef.current); setZoom(.5); setHeight(0);
  }

  return <main className="room-page">
    <header className="room-toolbar"><Link to={artist ? '/artist/' + encodeURIComponent(artist) : '/'}>Back</Link><h1>{title}</h1></header>
    {artist && Boolean((import.meta as ImportMeta & { env: Record<string, string | undefined> }).env.VITE_CLERK_PUBLISHABLE_KEY) &&
      <OwnerAtmosphereSettings key={artist} slug={artist} onChange={value => {
        setAtmosphere(value);
        // Reload the public URL with its serving token after a saved change.
        if (!value) setAtmosphereUrl('');
        else void fetchArtist(artist).then(page => {
          const data = page?.artist as { atmosphereUrl?: string | null } | undefined;
          setAtmosphereUrl(data?.atmosphereUrl ?? '');
        }).catch(() => setAtmosphereUrl(''));
      }} />}
    {status === 'loading' && <p role="status">Loading room</p>}
    {status === 'error' && <p role="alert">We could not load this room.</p>}
    {status === 'ready' && !pieces.length && <p>This room has no pieces yet.</p>}
    {status === 'ready' && pieces.length > 0 && <>
      <div ref={scene} className={`room-scene${fullscreen ? ' room-view-fullscreen' : ''}${expanded ? ' room-scene--expanded' : ''}`} tabIndex={0} aria-label="Collection room. Drag to look or use arrow keys to walk."
        onPointerDown={e => { if ((e.target as HTMLElement).closest('button, a, iframe, input, select, .scheme-settings, .scheme-zoom')) return;
          cancelGlide(); dragged.current = false; drag.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={e => { const d = drag.current; if (!d) return;
          if (Math.abs(e.clientX-d.x) + Math.abs(e.clientY-d.y) > 2) dragged.current = true;
          setAngle(a => ({ x: Math.max(-28, Math.min(28, a.x + (e.clientY-d.y)*.18)), y: a.y + (e.clientX-d.x)*.18 }));
          drag.current = { x: e.clientX, y: e.clientY }; }}
        onClick={e => {
          if (dragged.current || (e.target as HTMLElement).closest('button, a, iframe, input, select, .scheme-settings, .scheme-zoom')) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const x = (e.clientX - rect.left - rect.width / 2) * 1.6;
          const z = Math.max(-900, Math.min(900, (rect.top + rect.height * .5 - e.clientY) * 4));
          go(moveRoom(positionRef.current, angleRef.current.y, x, z, extent));
        }}
        onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
      <div className="room-camera-wall" ref={setCameraWall} aria-hidden="true" />
        <div className={`room-world room-frame--${look.frame}`} style={{
          '--room-wall': look.wall === ROOM_LOOK_DEFAULTS.wall ? undefined : look.wall,
          '--room-floor': look.floor === ROOM_LOOK_DEFAULTS.floor ? undefined : look.floor,
          '--room-ceiling': look.ceiling === ROOM_LOOK_DEFAULTS.ceiling ? undefined : look.ceiling,
          "--wall-length": `${layout.wallLength}px`, transform: `translateZ(${(zoom - .5) * 400}px) translateZ(850px) rotateX(${angle.x}deg) rotateY(${angle.y}deg) translateZ(-850px) translate3d(${-position.x}px,${height}px,${-position.z}px)` } as React.CSSProperties}>
          <div className="room-back-wall" />
          <div className="room-rear-wall" aria-hidden="true" />
          <div className="room-floor" /><div className="room-ceiling" />
          <div className="room-end room-end--left" /><div className="room-end room-end--right" />
          {pieces.map((piece, i) => <div key={piece.slug} className="room-slot" data-live={overlay === null && selection.live.includes(piece.slug)}
            style={{ transform: `translate3d(calc(-50% + ${slots[i]!.x}px), -50%, -500px)` }}>
            <div className="room-slot__surface" ref={piece.slug === focus && overlay === null ? focusedViewer : undefined}>
              {overlay === null && selection.live.includes(piece.slug)
                ? <RoomPiece piece={piece} approach={withinApproach(slots[i]!, position)} {...(piece.slug === focus ? { register, onBinding, onAudio: receiveAudio } : {})} />
                : piece.thumbnailUrl ? <img src={piece.thumbnailUrl} alt="" /> : <span>No thumbnail</span>}
            </div>
            <button className="room-slot__open" onClick={e => { if (moveAction('piece', piece.slug === focus) === 'open') open(i, e.currentTarget); else go({ x: slots[i]!.x, z: -250 }); }} aria-label={`Open ${piece.title}`}>{piece.title} · {piece.artist.name}</button>
          </div>)}
        </div>

      {gyro.error && <span role="status">Gyroscope permission unavailable.</span>}
      <HandStatusPill status={handStatus} gesture={gesture} />
      <ButtonGroup side="left">
        <IconButton name="Gyroscope" icon={roomIcon(gyroIcon)} pressed={gyro.active}
          onClick={gyro.available ? () => void gyro.toggle() : undefined} />
        <IconButton name="View slideshow" icon={roomIcon(icons.view)} onClick={focus ? () => {
          const index = pieces.findIndex(p => p.slug === focus);
          if (index >= 0) void open(index);
        } : undefined} />
        <IconButton name="Camera controls" icon={roomIcon(icons.video)} onClick={() => setOpenDialog('camera')} />
        <IconButton name="Take screenshot" icon={roomIcon(icons.shot)} onClick={shot.capturing ? undefined : () => void shot.capture()} />
        <span className="overlay-trigger" onClickCapture={e => { e.preventDefault(); e.stopPropagation(); setOpenDialog('download'); }}>
          <RoomDownload icon={roomIcon(icons.download)} />
        </span>
      </ButtonGroup>
      {shot.captureFailed && <span className="room-shot-status" role="status">No picture could be taken.</span>}
      {shot.capturing && <span className="room-shot-status" role="status">Taking picture…</span>}
      <ButtonGroup side="right">
        <IconButton name="Sound" icon={roomIcon(icons.sound)} pressed={sound.engineOn} onClick={soundAvailable ? () => { setOpenDialog(null); changeSound({ ...sound, engineOn: !sound.engineOn }); } : undefined} />
        {micControls && <IconButton name="Microphone" icon={roomIcon('M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0Zm-3 6v1a6 6 0 0 0 12 0v-1m-6 7v4m-4 0h8')} onClick={() => { directMic.current = true; setOpenDialog('microphone'); }} />}
        <IconButton name="Piece controls" icon={roomIcon(icons.settings)} buttonRef={panelToggle}
          pressed={panel} onClick={() => setOpenDialog(panel ? null : 'settings')} />
        <IconButton name="Hand gesture guide" icon={<span>?</span>} onClick={() => setOpenDialog('guide')} />
        <IconButton name="Expand view" icon={roomIcon(icons.expand)} pressed={fullscreen}
          onClick={() => { setOpenDialog(null); void toggle(); }} />
      </ButtonGroup>
      <MovementCross onPressStart={direction => startMove(directionKeys[direction])} onPressEnd={stop}
        turnLeft={() => { cancelGlide(); stop(); advanceMotion('TurnLeft'); }} turnRight={() => { cancelGlide(); stop(); advanceMotion('TurnRight'); }} reset={() => { resetView(); setHeight(0); }}
        floatUp={{ onPressStart: () => floating.start(1), onPressEnd: floating.stop }}
        floatDown={{ onPressStart: () => floating.start(-1), onPressEnd: floating.stop }} />
      <ZoomSlider value={zoom} onChange={setZoom} />
      {panel && <OverlayDialogPanel title="Piece controls" close={() => setOpenDialog(null)}>
        <SettingsLinks open={dialog => { directMic.current = false; setOpenDialog(dialog); }} sound={soundAvailable} piano={Boolean(instrumentControls?.sound && overlay === null)}
          camera microphone={Boolean(micControls)} />
        <PanelSection title="View">
          <button type="button" onClick={resetView}>Default</button>
          <button type="button" onClick={() => {
            try { localStorage.setItem('augmentrart:view:' + (artist ?? 'platform'), JSON.stringify({ position, angle, zoom, height })); } catch { /* storage unavailable */ }
          }}>Save current view</button>
          <button type="button" onClick={() => {
            try {
              const saved = JSON.parse(localStorage.getItem('augmentrart:view:' + (artist ?? 'platform')) ?? 'null');
              if (saved && [saved.position?.x, saved.position?.z, saved.angle?.x, saved.angle?.y, saved.zoom, saved.height].every(Number.isFinite)) {
                stop(); cancelGlide(); positionRef.current = saved.position; setPosition(saved.position);
                angleRef.current = saved.angle; setAngle(saved.angle); setZoom(saved.zoom); setHeight(saved.height); return;
              }
            } catch { /* storage unavailable */ }
            resetView(); setHeight(0);
          }}>Reset view</button>
        </PanelSection>
        {handActive && overlay === null && <HandReadout readout={readout} controller={controller} />}
        <p role="status">{selection.live.length} live slots</p>
      </OverlayDialogPanel>}
      {(openDialog === 'sound' || openDialog === 'piano' || openDialog === 'camera' || openDialog === 'microphone') &&
        <OverlayDialogPanel title={openDialog[0]!.toUpperCase() + openDialog.slice(1)} close={() => setOpenDialog(openDialog === 'microphone' && directMic.current ? null : 'settings')}>
          {openDialog === 'sound' && <SoundSettings sound={sound} change={changeSound} />}
          {openDialog === 'microphone' && micControls}
          {openDialog === 'camera' && <div ref={setCameraControls} />}
          {(openDialog === 'sound' || openDialog === 'piano') && <div className="instrument-dialog" data-active={openDialog}
            ref={node => { if (node) node.append(instrumentHost); }} />}
        </OverlayDialogPanel>}
      {openDialog === 'guide' && <HandGuideDialog close={() => setOpenDialog(null)} />}
      {openDialog === 'download' && <OverlayDialogPanel title="Download" close={() => setOpenDialog(null)}><RoomDownload /></OverlayDialogPanel>}
      {overlay === null && binding && instrumentControls?.sound && createPortal(
        <InstrumentControls viewer={focusedViewer} sound={sound}
          binding={{ ...binding, mic: false, controls: { ...instrumentControls, camera: false, hand: false } }} />,
        instrumentHost
      )}
      <RoomCamera wall={cameraWall} controlsHost={cameraControls} onTrackingChange={onTrackingChange} onSample={(sample, now) => {
        if (tracking.current) readout.sample(sample.present, now);
        if (sample.present) cancelGlide();
        const zoomDelta = controller.sample(sample, now);
        if (zoomDelta) setZoom(z => Math.max(0, Math.min(1, z + zoomDelta)));
        setGesture(controller.gesture());
      }} />
      </div>
      {overlay !== null && <><WallOverlay pieces={pieces} index={overlay} select={i => { setBinding(null); setOverlay(i); }}
        close={() => setOverlay(null)} microphone={<><RoomDownload slug={pieces[overlay]?.slug} />{micControls}</>} sound={sound} change={changeSound} register={register} onBinding={onBinding} />
        <button ref={close} className="room-overlay-close-focus" tabIndex={-1} onClick={() => setOverlay(null)}>Close room overlay</button></>}
      <ViewingEmbed slug={artist ?? 'collection'} immersive
        embedPath={artist ? `/room?artist=${encodeURIComponent(artist)}` : '/room'}
        pagePath={artist ? `/room?artist=${encodeURIComponent(artist)}` : '/room'} />
      <CollectionMetadata title={title} count={pieces.length} room
        {...(artistInfo ? { artist: artistInfo.name, bio: artistInfo.bio } : {})} />
      <p className="room-help">Drag to turn, scroll to zoom, use arrow keys or the cross to walk, or click the floor to move.</p>
    </>}
  </main>;
}
