import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Link } from 'react-router';
import type { GalleryPiece } from '../api.js';
import { RoomPiece } from './RoomPiece.js';
import type { RoomSoundState } from './roomSound.js';

// Capture the displayed sandbox frame. Replies are accepted only from that frame
// and for the outstanding request.
export function useFrameCapture(frame: RefObject<HTMLIFrameElement | null>, slug: string | undefined) {
  const [capturing, setCapturing] = useState(false);
  const [captureFailed, setCaptureFailed] = useState(false);
  const pending = useRef<{ request: string; timer: number; source: Window } | null>(null);
  useEffect(() => {
    setCapturing(false); setCaptureFailed(false);
    function receive(event: MessageEvent) {
      const current = pending.current;
      if (!current || event.source !== current.source || event.source !== frame.current?.contentWindow ||
        event.data?.type !== 'augmentrart:thumbnail' || event.data.request !== current.request) return;
      const image = event.data.image;
      if (image !== null && (typeof image !== 'string' || !image.startsWith('data:image/png;base64,') || image.length > 2_800_000)) return;
      clearTimeout(current.timer); pending.current = null; setCapturing(false);
      if (image === null) { setCaptureFailed(true); return; }
      try {
        const bytes = Uint8Array.from(atob(image.slice(22)), char => char.charCodeAt(0));
        const url = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }));
        const link = document.createElement('a');
        link.href = url; link.download = `${slug}.png`;
        document.body.append(link); link.click(); link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      } catch { setCaptureFailed(true); }
    }
    window.addEventListener('message', receive);
    return () => {
      window.removeEventListener('message', receive);
      if (pending.current) clearTimeout(pending.current.timer);
      pending.current = null;
    };
  }, [frame, slug]);
  function capture() {
    if (pending.current) return;
    const source = frame.current?.contentWindow;
    if (!slug || !source || !frame.current?.isConnected) { setCaptureFailed(true); return; }
    const request = crypto.randomUUID();
    setCaptureFailed(false); setCapturing(true);
    const timer = window.setTimeout(() => {
      pending.current = null; setCapturing(false); setCaptureFailed(true);
    }, 12_000);
    pending.current = { request, timer, source };
    source.postMessage({ type: 'augmentrart:capture', request }, '*');
  }
  return { capture, capturing, captureFailed };
}

export function ScreenshotButton({ capture, capturing, captureFailed }: ReturnType<typeof useFrameCapture>) {
  return <><button className="button--secondary" type="button" disabled={capturing} onClick={capture}>
    {capturing ? 'Taking picture…' : 'Take screenshot'}</button>
    {captureFailed && <span role="status">No picture could be taken.</span>}</>;
}

export function isViewFullscreen(element: Element | null, view: Element | null) {
  return view !== null && element === view;
}

// A missing method and a rejected request have the same visible result.
export async function requestViewFullscreen(view: Pick<Element, 'requestFullscreen'> | null) {
  try {
    if (!view?.requestFullscreen) return false;
    await view.requestFullscreen();
    return true;
  } catch { return false; }
}

export function useViewFullscreen(view: RefObject<HTMLDivElement | null>) {
  const [fullscreen, setFullscreen] = useState(false);
  const [refused, setRefused] = useState(false);
  useEffect(() => {
    const change = () => {
      const active = isViewFullscreen(document.fullscreenElement, view.current);
      setFullscreen(active);
      if (active) setRefused(false);
    };
    const error = (event: Event) => {
      if (event.target === view.current) setRefused(true);
    };
    change();
    document.addEventListener('fullscreenchange', change);
    document.addEventListener('fullscreenerror', error);
    return () => {
      document.removeEventListener('fullscreenchange', change);
      document.removeEventListener('fullscreenerror', error);
    };
  }, [view]);
  async function exit() {
    if (!isViewFullscreen(document.fullscreenElement, view.current)) return true;
    try { await document.exitFullscreen(); return !isViewFullscreen(document.fullscreenElement, view.current); }
    catch { return false; }
  }
  async function toggle() {
    setRefused(false);
    if (isViewFullscreen(document.fullscreenElement, view.current)) { await exit(); return; }
    if (!await requestViewFullscreen(view.current)) setRefused(true);
  }
  return { fullscreen, refused, toggle, exit };
}

export function FullscreenExit({ exit }: { exit(): void }) {
  return <button type="button" className="view-fullscreen-exit" aria-label="Exit fullscreen" onClick={exit}>×</button>;
}

export function FullscreenNotice() {
  return <span role="status">Fullscreen was refused or is unavailable here.</span>;
}

export function RoomSoundControls({ state, change }: { state: RoomSoundState; change(next: RoomSoundState): void }) {
  return <div className="room-sound" role="group" aria-label="Room sound">
    <button onClick={() => change({ ...state, muted: !state.muted })}>{state.muted ? 'Unmute' : 'Mute'}</button>
    <label>Volume <input type="range" min="0" max="1" step=".01" value={state.volume}
      onChange={e => change({ ...state, volume: Number(e.target.value) })} /></label>
    <button aria-pressed={state.engineOn} onClick={() => change({ ...state, engineOn: !state.engineOn })}>{state.engineOn ? 'Sound engine on' : 'Sound engine off'}</button>
  </div>;
}

export default function WallOverlay({ pieces, index, select, close, sound, change, register, onBinding, microphone }: {
  microphone?: ReactNode; pieces: GalleryPiece[]; index: number; select(index: number): void; close(): void;
  sound: RoomSoundState; change(state: RoomSoundState): void;
  register(frame: HTMLIFrameElement | null): void; onBinding: (binding: import('../../core/instrumentSignals.js').InstrumentBinding | null) => void;
}) {
  const piece = pieces[index];
  const view = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement | null>(null);
  const [reset, setReset] = useState(0);
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  const [audio, setAudio] = useState('');
  const receiveAudio = useCallback((path: string) => setAudio(path), []);
  const [armed, setArmed] = useState(false);
  const activeSound = { ...sound, engineOn: armed && sound.engineOn };
  function changeSound(next: RoomSoundState) { setArmed(next.engineOn); change(next); }
  useLoopingAudio(audio, activeSound, piece?.slug);
  const setFrame = useCallback((node: HTMLIFrameElement | null) => { frame.current = node; register(node); }, [register]);
  const shot = useFrameCapture(frame, piece?.slug);
  function stopSound() { setArmed(false); change({ ...sound, engineOn: false }); setAudio(''); }
  function selectPiece(next: number) { if (next !== index) { stopSound(); select(next); } }
  function closeOverlay() { stopSound(); close(); }
  const { fullscreen, refused, toggle } = useViewFullscreen(view);
  if (!piece) return null;
  return <div ref={view} className={`room-overlay${fullscreen ? ' room-view-fullscreen' : ''}`} role="dialog" aria-modal="true" aria-label="Artwork full view">
    {fullscreen && <FullscreenExit exit={toggle} />}
    <div className="room-overlay__frame">
      <RoomPiece key={`${piece.slug}:${reset}`} piece={piece} overlay sound={activeSound} instrumentSlot={slot} onAudio={receiveAudio} register={setFrame} onBinding={onBinding} onEscape={() => { if (!document.fullscreenElement) closeOverlay(); }} />
    </div>
    <div className="exhibit-controls room-control-menus" aria-label="Artwork controls">
      <div className="room-control-slot room-control-slot--view">
        <button onClick={toggle}>{fullscreen ? 'Exit fullscreen' : 'Fullscreen'}</button>
        {refused && <FullscreenNotice />}
        <button onClick={() => setReset(n => n + 1)}>Reset view</button>
        <ScreenshotButton {...shot} />
      </div>
      <div className="room-control-slot room-control-slot--sound"><RoomSoundControls state={activeSound} change={changeSound} /></div>
      <div className="room-control-slot room-control-slot--microphone">{microphone}</div>
      <div className="room-control-slot room-control-slot--piece">
        <button onClick={() => selectPiece((index + pieces.length - 1) % pieces.length)}>Previous</button>
        <strong>{piece.title}</strong>
        <button onClick={() => selectPiece((index + 1) % pieces.length)}>Next</button>
        {piece.thumbnailUrl && <Link className="button--secondary" to={`/room/image/${encodeURIComponent(piece.slug)}`}>View image</Link>}
        <button onClick={closeOverlay}>Close</button>
      </div>
      <div className="room-control-slot room-control-slot--instrument" ref={setSlot} />
    </div>
  </div>;
}

// The owner changes with the displayed piece. A sound press enables playback.
export function useLoopingAudio(path: string, sound: RoomSoundState, owner?: string) {
  const audio = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    if (!path || !owner) return;
    const element = new Audio(path);
    element.loop = true;
    element.preload = 'none';
    audio.current = element;
    return () => { element.pause(); element.removeAttribute('src'); element.load(); audio.current = null; };
  }, [path, owner]);
  useEffect(() => {
    const element = audio.current;
    if (!element) return;
    element.volume = sound.volume;
    element.muted = sound.muted;
    if (sound.engineOn && !sound.muted) void element.play().catch(() => {});
    else element.pause();
  }, [path, owner, sound.engineOn, sound.muted, sound.volume]);
}
