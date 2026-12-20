import { Children, Fragment, isValidElement, useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Link } from 'react-router';
import { createPortal } from 'react-dom';
import { useDialogFocus } from './HandGuide.js';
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

// Each reply belongs to one live frame and one request. A missing reply leaves
// that frame's visible fallback in the scene.
export function captureSceneFrame(frame: HTMLIFrameElement): Promise<string | null> {
  return new Promise(resolve => {
    const source = frame.contentWindow;
    if (!source) { resolve(null); return; }
    const request = crypto.randomUUID();
    function finish(image: string | null) {
      clearTimeout(timer); window.removeEventListener('message', receive); resolve(image);
    }
    function receive(event: MessageEvent) {
      if (event.source !== source || event.data?.type !== 'augmentrart:thumbnail' || event.data.request !== request) return;
      const image = event.data.image;
      if (image === null) { finish(null); return; }
      if (typeof image === 'string' && image.startsWith('data:image/png;base64,') && image.length <= 2_800_000) finish(image);
    }
    const timer = window.setTimeout(() => finish(null), 12_000);
    window.addEventListener('message', receive);
    source.postMessage({ type: 'augmentrart:capture', request, room: true }, '*');
  });
}

export function replaceSceneFrames(copy: HTMLElement, images: (string | null)[]) {
  copy.querySelectorAll('iframe').forEach((frame, index) => {
    const image = images[index];
    const replacement = document.createElement(image ? 'img' : 'div');
    replacement.style.cssText = frame.style.cssText;
    if (image) { replacement.setAttribute('src', image); replacement.setAttribute('alt', ''); }
    frame.replaceWith(replacement);
  });
}

export function cloneRoomScene(scene: HTMLElement): HTMLElement {
  const copy = scene.cloneNode(true) as HTMLElement;
  const originals = [scene, ...scene.querySelectorAll('*')];
  const copies = [copy, ...copy.querySelectorAll('*')];
  originals.forEach((element, index) => {
    const target = copies[index] as HTMLElement | SVGElement;
    if (!target.style) return;
    const style = getComputedStyle(element);
    for (let i = 0; i < style.length; i++) {
      const key = style[i]!;
      target.style.setProperty(key, style.getPropertyValue(key));
    }
    target.style.setProperty('animation', 'none');
    target.style.setProperty('transition', 'none');
  });
  copy.querySelectorAll('.room-hand-readout').forEach(node => node.remove());
  return copy;
}

async function renderRoomScene(scene: HTMLElement): Promise<Blob | null> {
  const bounds = scene.getBoundingClientRect();
  const width = Math.round(bounds.width), height = Math.round(bounds.height);
  if (!width || !height) return null;
  const frames = Array.from(scene.querySelectorAll('iframe'));
  const copy = cloneRoomScene(scene);
  // The live controls use overlay scrollbars. SVG rendering otherwise reserves
  // scrollbar space and wraps or clips the strip at phone widths.
  const controls = copy.querySelector<HTMLElement>('.room-control-menus');
  if (controls) { controls.style.overflow = 'visible'; controls.style.maxHeight = 'none'; }
  const captures = Promise.all(frames.map(captureSceneFrame));
  const originalImages = Array.from(scene.querySelectorAll('img'));
  const inlined = await Promise.all(Array.from(copy.querySelectorAll('img')).map(async (image, index) => {
    const original = originalImages[index];
    if (!original) return false;
    try {
      const response = await fetch(original.currentSrc || original.src);
      if (!response.ok) return false;
      const blob = await response.blob();
      image.src = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result)); reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      image.removeAttribute('srcset');
      return true;
    } catch { return false; }
  }));
  const images = await captures;
  // SVG images cannot load external resources. Never download empty slots.
  if (inlined.includes(false) || images.includes(null)) return null;
  replaceSceneFrames(copy, images);
  copy.querySelectorAll('script,link,style').forEach(node => node.remove());
  copy.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height +
    '"><foreignObject width="' + width + '" height="' + height + '">' +
    new XMLSerializer().serializeToString(copy) + '</foreignObject></svg>';
  return new Promise(resolve => {
    const image = new Image();
    image.onerror = () => resolve(null);
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = width; canvas.height = height;
        const context = canvas.getContext('2d');
        if (!context) { resolve(null); return; }
        context.drawImage(image, 0, 0);
        const pixels = context.getImageData(0, 0, width, height).data;
        if (!pixels.some((value, index) => index % 4 === 3 && value !== 0)) { resolve(null); return; }
        canvas.toBlob(resolve, 'image/png');
      } catch { resolve(null); }
    };
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}

export function roomCaptureRoute(overlay: number | null): 'room' | 'exhibit' {
  return overlay === null ? 'room' : 'exhibit';
}

export function useRoomCapture(scene: RefObject<HTMLDivElement | null>, route: 'room' | 'exhibit') {
  const [capturing, setCapturing] = useState(false);
  const [captureFailed, setCaptureFailed] = useState(false);
  const pending = useRef(false);
  async function capture() {
    if (pending.current) return;
    if (route !== 'room' || !scene.current) { setCaptureFailed(true); return; }
    pending.current = true; setCapturing(true); setCaptureFailed(false);
    try {
      const blob = await renderRoomScene(scene.current);
      if (!blob) { setCaptureFailed(true); return; }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = 'room-view.png';
      document.body.append(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch { setCaptureFailed(true); }
    finally { pending.current = false; setCapturing(false); }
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

export function adjacentPiece(index: number, delta: number, count: number) {
  return Math.max(0, Math.min(count - 1, index + delta));
}

export default function WallOverlay({ pieces, index, select, close, sound, change, register, onBinding, microphone, renderFrame, download }: {
  microphone?: ReactNode; download?: ReactNode; pieces: GalleryPiece[]; index: number; select(index: number): void; close(): void;
  sound: RoomSoundState; change(state: RoomSoundState): void;
  register?(frame: HTMLIFrameElement | null): void; onBinding?: (binding: import('../../core/instrumentSignals.js').InstrumentBinding | null) => void;
  renderFrame?: (escape: () => void) => ReactNode;
}) {
  const piece = pieces[index];
  const view = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement | null>(null);
  const [reset, setReset] = useState(0);
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  const [audio, setAudio] = useState('');
  const receiveAudio = useCallback((path: string) => setAudio(path), []);
  const [armed, setArmed] = useState(false);
  const activeSound = renderFrame ? sound : { ...sound, engineOn: armed && sound.engineOn };
  function changeSound(next: RoomSoundState) { setArmed(next.engineOn); change(next); }
  useLoopingAudio(audio, renderFrame ? { ...activeSound, engineOn: false } : activeSound, piece?.slug);
  const setFrame = useCallback((node: HTMLIFrameElement | null) => { frame.current = node; register?.(node); }, [register]);
  const shot = useFrameCapture(frame, piece?.slug);
  function stopSound() { setArmed(false); change({ ...sound, engineOn: false }); setAudio(''); }
  function selectPiece(next: number) { if (next !== index) { stopSound(); select(next); } }
  function closeOverlay() { if (!renderFrame) stopSound(); close(); }
  const { fullscreen, refused, toggle } = useViewFullscreen(view);
  useDialogFocus(view, closeOverlay);
  const parts = isValidElement<{ children: ReactNode }>(microphone) && microphone.type === Fragment
    ? Children.toArray(microphone.props.children) : [];
  const headerDownload = download ?? (parts.length ? parts[0] : null);
  const mic = parts.length ? parts.slice(1) : microphone;
  if (!piece) return null;
  return createPortal(<div ref={view} className="room-overlay full-art-overlay" role="dialog" aria-modal="true" aria-label="Artwork full view" tabIndex={-1} onPointerDown={event => event.stopPropagation()}>
    <span data-focus-start tabIndex={0} aria-hidden="true" />
    <header className="full-art-header">
      <strong>{piece.title}</strong>
      <button type="button" aria-pressed={activeSound.engineOn} onClick={() => changeSound({ ...activeSound, engineOn: !activeSound.engineOn })}>{activeSound.engineOn ? 'Sound on' : 'Sound off'}</button>
      {headerDownload}
    {!renderFrame && <div className="full-art-tools">
      {activeSound.engineOn && <div className="room-sound">
        <button onClick={() => changeSound({ ...activeSound, muted: !activeSound.muted })}>{activeSound.muted ? 'Unmute' : 'Mute'}</button>
        <label>Volume <input type="range" min="0" max="1" step=".01" value={activeSound.volume}
          onChange={event => changeSound({ ...activeSound, volume: Number(event.target.value) })} /></label>
      </div>}
      <button onClick={toggle}>{fullscreen ? 'Exit fullscreen' : 'Fullscreen'}</button>
      {refused && <FullscreenNotice />}
      <button onClick={() => setReset(n => n + 1)}>Reset view</button>
      <ScreenshotButton {...shot} />
      {piece.thumbnailUrl && <Link className="button--secondary" to={`/room/image/${encodeURIComponent(piece.slug)}`}>View image</Link>}
    </div>}
      <button type="button" aria-label="Close artwork" data-dialog-initial onClick={closeOverlay}>Close</button>
    </header>
    <div className="room-overlay__frame">
      {renderFrame ? renderFrame(closeOverlay) :
        <RoomPiece key={`${piece.slug}:${reset}`} piece={piece} overlay sound={activeSound} instrumentSlot={slot} onAudio={receiveAudio} register={setFrame} {...(onBinding ? { onBinding } : {})} onEscape={closeOverlay} />}
    </div>
    <div className="room-control-slot room-control-slot--microphone">{mic}</div>
    <div className="room-control-slot room-control-slot--instrument" ref={setSlot} />
    {pieces.length > 1 && <nav className="full-art-nav" aria-label="Exhibit navigation">
      <button disabled={index === 0} onClick={() => selectPiece(adjacentPiece(index, -1, pieces.length))}>Previous</button>
      <button disabled={index === pieces.length - 1} onClick={() => selectPiece(adjacentPiece(index, 1, pieces.length))}>Next</button>
    </nav>}
    <span data-focus-end tabIndex={0} aria-hidden="true" />
  </div>, document.fullscreenElement ?? document.body);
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
