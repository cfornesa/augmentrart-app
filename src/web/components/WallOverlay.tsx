import { SettingsLinks, SoundSettings } from './scheme/SettingsPanel.js';
import { IconButton } from './scheme/IconButton.js';
import { createContext, Children, Fragment, isValidElement, useCallback, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Link } from 'react-router';
import { createPortal } from 'react-dom';
import { HandGuideDialog, useDialogFocus } from './HandGuide.js';
import { fetchPiece, type GalleryPiece, type PieceDetail } from '../api.js';
import { RoomPiece } from './RoomPiece.js';
import type { RoomSoundState } from './roomSound.js';

// Paint the displayed, mirrored cover crop into a rectangle in canvas coordinates.
export async function drawCamera(context: CanvasRenderingContext2D, video: HTMLVideoElement,
  rect: { x: number; y: number; width: number; height: number }, opacity: number) {
  if (!video.videoWidth || !video.videoHeight || !rect.width || !rect.height) return;
  const scale = Math.max(rect.width / video.videoWidth, rect.height / video.videoHeight);
  const width = video.videoWidth * scale, height = video.videoHeight * scale;
  let bitmap: ImageBitmap | undefined;
  if (typeof createImageBitmap === 'function') {
    try {
      const frame = await createImageBitmap(video);
      if (frame.width && frame.height) bitmap = frame;
      else frame.close();
    } catch { /* Use the video element when a bitmap cannot be read. */ }
  }
  context.save();
  try {
    context.globalAlpha = opacity;
    context.beginPath(); context.rect(rect.x, rect.y, rect.width, rect.height); context.clip();
    context.translate(rect.x * 2 + rect.width, 0); context.scale(-1, 1);
    const args = [rect.x + (rect.width - width) / 2, rect.y + (rect.height - height) / 2, width, height] as const;
    if (bitmap) {
      try { context.drawImage(bitmap, ...args); return; }
      catch { /* Some engines cannot draw the returned bitmap. */ }
    }
    context.drawImage(video, ...args);
  } finally { context.restore(); bitmap?.close(); }
}

export async function paintPieceLayers(background: boolean, paintPiece: () => void, paintCamera: () => void | Promise<void>) {
  if (background) { await paintCamera(); paintPiece(); }
  else { paintPiece(); await paintCamera(); }
}

export async function composePieceCamera(image: string, frame: HTMLIFrameElement | null) {
  const video = frame?.parentElement?.querySelector('video');
  if (!frame || !video) return new Blob([Uint8Array.from(atob(image.slice(22)), char => char.charCodeAt(0))], { type: 'image/png' });
  const piece = new Image();
  await new Promise<void>((resolve, reject) => { piece.onload = () => resolve(); piece.onerror = reject; piece.src = image; });
  const canvas = document.createElement('canvas');
  canvas.width = piece.width; canvas.height = piece.height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No canvas');
  const bounds = frame.getBoundingClientRect(), feed = video.getBoundingClientRect();
  const sx = canvas.width / bounds.width, sy = canvas.height / bounds.height;
  const paint = () => drawCamera(context, video, { x: (feed.left - bounds.left) * sx, y: (feed.top - bounds.top) * sy,
    width: feed.width * sx, height: feed.height * sy }, Number(getComputedStyle(video).opacity));
  await paintPieceLayers(video.style.zIndex === '0', () => context.drawImage(piece, 0, 0), paint);
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('No picture')), 'image/png'));
}

// Capture the displayed sandbox frame. Replies are accepted only from that frame
// and for the outstanding request.
export function useFrameCapture(frame: RefObject<HTMLIFrameElement | null>, slug: string | undefined) {
  const [capturing, setCapturing] = useState(false);
  const [captureFailed, setCaptureFailed] = useState(false);
  const pending = useRef<{ request: string; timer: number; source: Window } | null>(null);
  useEffect(() => {
    setCapturing(false); setCaptureFailed(false);
    async function receive(event: MessageEvent) {
      const current = pending.current;
      if (!current || event.source !== current.source || event.source !== frame.current?.contentWindow ||
        event.data?.type !== 'augmentrart:thumbnail' || event.data.request !== current.request) return;
      const image = event.data.image;
      if (image !== null && (typeof image !== 'string' || !image.startsWith('data:image/png;base64,') || image.length > 2_800_000)) return;
      clearTimeout(current.timer); pending.current = null; setCapturing(false);
      if (image === null) { setCaptureFailed(true); return; }
      try {
        const blob = await composePieceCamera(image, frame.current);
        const url = URL.createObjectURL(blob);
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
    source.postMessage({ type: 'augmentrart:capture', request, view: true }, '*');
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

export function replaceRoomCameraVideo(copy: HTMLElement, cameraImage: string) {
  const clonedVideo = copy.querySelector<HTMLElement>('.room-camera-wall video');
  if (!clonedVideo) return;
  const image = copy.ownerDocument.createElement('img');
  image.style.cssText = clonedVideo.style.cssText;
  image.style.transform = 'none'; image.style.objectFit = 'fill';
  image.src = cameraImage; image.alt = '';
  // Replacing in place retains the wall's stacking order and clipping.
  clonedVideo.replaceWith(image);
}

async function renderRoomScene(scene: HTMLElement): Promise<Blob | null> {
  const bounds = scene.getBoundingClientRect();
  const width = Math.round(bounds.width), height = Math.round(bounds.height);
  if (!width || !height) return null;
  const frames = Array.from(scene.querySelectorAll('iframe'));
  const copy = cloneRoomScene(scene);
  const video = scene.querySelector<HTMLVideoElement>('.room-camera-wall video');
  let cameraImage: string | null = null;
  if (video?.videoWidth && video.videoHeight) {
    const feed = video.getBoundingClientRect();
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(feed.width); canvas.height = Math.round(feed.height);
    const context = canvas.getContext('2d');
    if (context && canvas.width && canvas.height) {
      await drawCamera(context, video, { x: 0, y: 0, width: canvas.width, height: canvas.height }, 1);
      cameraImage = canvas.toDataURL('image/png');
    }
  }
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
  // Foreign-object rendering can omit descendants of the room's 3D transforms.
  // Record their projected positions from the live scene for the raster pass.
  const frameBounds = frames.map(frame => frame.getBoundingClientRect());
  const titles = Array.from(scene.querySelectorAll<HTMLElement>('.room-slot__open')).map(element => ({
    bounds: element.getBoundingClientRect(), text: element.textContent ?? '', style: getComputedStyle(element)
  }));
  // Resting images must inline. Unreadable live frames are left empty.
  if (inlined.includes(false)) return null;
  if (cameraImage) replaceRoomCameraVideo(copy, cameraImage);
  replaceSceneFrames(copy, images);
  copy.querySelectorAll('script,link,style').forEach(node => node.remove());
  copy.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height +
    '"><foreignObject width="' + width + '" height="' + height + '">' +
    new XMLSerializer().serializeToString(copy) + '</foreignObject></svg>';
  return new Promise(resolve => {
    const image = new Image();
    image.onerror = () => resolve(null);
    image.onload = async () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = width; canvas.height = height;
        const context = canvas.getContext('2d');
        if (!context) { resolve(null); return; }
        context.drawImage(image, 0, 0);
        for (let i = 0; i < images.length; i++) {
          const src = images[i], rect = frameBounds[i];
          if (!src || !rect || !rect.width || !rect.height) continue;
          const frameImage = new Image(); frameImage.src = src;
          await frameImage.decode();
          context.drawImage(frameImage, rect.x - bounds.x, rect.y - bounds.y, rect.width, rect.height);
        }
        for (const title of titles) {
          const { bounds: rect, style, text } = title;
          if (!rect.width || !rect.height) continue;
          const x = rect.x - bounds.x, y = rect.y - bounds.y;
          context.save();
          context.fillStyle = style.backgroundColor;
          context.fillRect(x, y, rect.width, rect.height);
          context.font = style.font || `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
          context.fillStyle = style.color; context.textAlign = 'center'; context.textBaseline = 'middle';
          context.fillText(text, x + rect.width / 2, y + rect.height / 2, rect.width);
          context.restore();
        }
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

export type OverlayDialog = 'settings' | 'sound' | 'piano' | 'microphone' | 'camera' | 'download' | 'guide' | 'slideshow' | null;
export const OverlayDialogContext = createContext<{
  openDialog: OverlayDialog; setOpenDialog(dialog: OverlayDialog): void
} | null>(null);

export function OverlayDialogPanel({ title, close, children }: {
  title: string; close(): void; children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useDialogFocus(ref, close);
  return <div ref={ref} className="overlay-dialog scheme-settings" role="dialog" aria-label={title} tabIndex={-1}>
    <span data-focus-start tabIndex={0} aria-hidden="true" />
    <button type="button" data-dialog-initial aria-label={'Close ' + title} onClick={close}>×</button>
    <h2>{title}</h2>{children}
    <span data-focus-end tabIndex={0} aria-hidden="true" />
  </div>;
}

export function isViewFullscreen(element: Element | null, view: Element | null) {
  return view !== null && element === view;
}

export async function requestViewFullscreen(view: Pick<Element, 'requestFullscreen'> | null) {
  try {
    if (!view?.requestFullscreen) return false;
    await view.requestFullscreen();
    return true;
  } catch { return false; }
}

export function useViewFullscreen(view: RefObject<HTMLElement | null>) {
  const [fullscreen, setFullscreen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const refused = false;
  useEffect(() => {
    const change = () => {
      const active = isViewFullscreen(document.fullscreenElement, view.current);
      setFullscreen(active);
      if (active) setExpanded(false);
    };
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') setExpanded(false); };
    document.addEventListener('fullscreenchange', change);
    window.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('fullscreenchange', change);
      window.removeEventListener('keydown', key);
    };
  }, [view]);
  async function exit() {
    setExpanded(false);
    if (!isViewFullscreen(document.fullscreenElement, view.current)) return true;
    try { await document.exitFullscreen(); return true; } catch { return false; }
  }
  async function toggle() {
    if (expanded || isViewFullscreen(document.fullscreenElement, view.current)) { await exit(); return; }
    if (!await requestViewFullscreen(view.current)) setExpanded(true);
  }
  return { fullscreen: fullscreen || expanded, expanded, refused, toggle, exit };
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
  const viewing = useContext(ViewingContext);
  const [detail, setDetail] = useState<PieceDetail | null>(null);
  useEffect(() => {
    let active = true;
    setDetail(null);
    if (piece && viewing.Info && !renderFrame) void fetchPiece(piece.slug).then(value => {
      if (active) setDetail(value);
    }).catch(() => {});
    return () => { active = false; };
  }, [piece?.slug, viewing.Info, renderFrame]);
  const view = useRef<HTMLDivElement>(null);
  const [portalTarget] = useState(() => document.fullscreenElement ?? document.body);
  const frame = useRef<HTMLIFrameElement | null>(null);
  const [reset, setReset] = useState(0);
  const poseRequest = useRef<string | null>(null);
  const poseKey = 'augmentrart:view:' + (piece?.slug ?? '');
  useEffect(() => {
    function receive(event: MessageEvent) {
      if (event.source !== frame.current?.contentWindow || event.data?.type !== 'augmentrart:view' ||
          !poseRequest.current || event.data.request !== poseRequest.current) return;
      poseRequest.current = null;
      try { localStorage.setItem(poseKey, JSON.stringify(event.data.pose)); } catch { /* storage unavailable */ }
    }
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [poseKey]);
  function savePose() {
    const request = String(Date.now()); poseRequest.current = request;
    frame.current?.contentWindow?.postMessage({ type: 'augmentrart:get-view', request }, '*');
  }
  function restorePose() {
    try {
      const pose = JSON.parse(localStorage.getItem(poseKey) ?? 'null');
      if (pose) { frame.current?.contentWindow?.postMessage({ type: 'augmentrart:set-view', pose }, '*'); return; }
    } catch { /* storage unavailable */ }
    setReset(n => n + 1);
  }

  const [openDialog, setOpenDialog] = useState<OverlayDialog>(null);
  const directMic = useRef(false);
  const [slot] = useState(() => document.createElement('div'));
  const [slotSections, setSlotSections] = useState({ piano: false, camera: false });
  useEffect(() => {
    const update = () => setSlotSections({
      piano: Boolean(slot.querySelector('[data-instrument-section="piano"]')),
      camera: Boolean(slot.querySelector('[data-instrument-section="camera"]'))
    });
    const observer = new MutationObserver(update); observer.observe(slot, { childList: true, subtree: true });
    update(); return () => observer.disconnect();
  }, [slot]);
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
  const { fullscreen, toggle } = useViewFullscreen(view);
  useDialogFocus(view, () => {
    if (fullscreen) { void toggle(); return; }
    closeOverlay();
  });
  const parts = isValidElement<{ children: ReactNode }>(microphone) && microphone.type === Fragment
    ? Children.toArray(microphone.props.children) : [];
  const headerDownload = download ?? (parts.length ? parts[0] : null);
  const mic = parts.length ? (parts.length > 1 ? parts.slice(1) : null) : microphone;
  if (!piece) return null;
  const icon = (path: string) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d={path} /></svg>;
  return createPortal(<OverlayDialogContext.Provider value={{ openDialog, setOpenDialog }}><div ref={view} className={`room-overlay full-art-overlay${fullscreen ? " full-art-overlay--fullscreen" : ""}`} role="dialog" aria-modal="true" aria-label="Artwork full view" tabIndex={-1} onPointerDown={event => event.stopPropagation()}>
    <span data-focus-start tabIndex={0} aria-hidden="true" />
    {!fullscreen && window.self === window.top && viewing.Header && <viewing.Header onNavigate={closeOverlay} />}
    <header className="full-art-header">
      <strong>{piece.title}</strong>
      <IconButton name="Sound" icon={icon('M3 9h4l5-5v16l-5-5H3Zm12-1q5 4 0 8')} pressed={activeSound.engineOn}
        onClick={() => { setOpenDialog(null); changeSound({ ...activeSound, engineOn: !activeSound.engineOn }); }} />
      {renderFrame ? headerDownload : headerDownload && <span className="overlay-trigger"
        onClickCapture={event => { event.preventDefault(); event.stopPropagation(); setOpenDialog('download'); }}>{headerDownload}</span>}
      <IconButton name="Expand view" icon={icon('M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5')} pressed={fullscreen}
        onClick={() => { setOpenDialog(null); void toggle(); }} />
      {!renderFrame && <>
        <IconButton name="Take screenshot" icon={icon('M3 7h4l2-3h6l2 3h4v13H3Zm9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z')}
          onClick={() => { setOpenDialog(null); shot.capture(); }} />
        {mic && <IconButton name="Microphone" icon={icon('M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0Zm-3 6v1a6 6 0 0 0 12 0v-1m-6 7v4m-4 0h8')} onClick={() => { directMic.current = true; setOpenDialog('microphone'); }} />}
        <IconButton name="Piece controls" icon={icon('M4 7h16M4 12h16M4 17h16')} onClick={() => setOpenDialog('settings')} />
        <IconButton name="Hand gesture guide" icon={<span>?</span>} onClick={() => setOpenDialog('guide')} />
      </>}
      <button type="button" aria-label="Close artwork" data-dialog-initial onClick={closeOverlay}>×</button>
    </header>
    <div className="room-overlay__frame">
      {renderFrame ? renderFrame(closeOverlay) :
        <RoomPiece key={`${piece.slug}:${reset}`} piece={piece} overlay sound={activeSound} instrumentSlot={slot} onAudio={receiveAudio} register={setFrame} {...(onBinding ? { onBinding } : {})} onEscape={closeOverlay} />}
    </div>
    {!renderFrame && <div className="full-art-details">
      <ViewingEmbed slug={piece.slug} immersive />
      {detail?.slug === piece.slug && viewing.Info && <viewing.Info piece={detail} />}
    </div>}
    <div hidden><div ref={node => { if (node && !slot.parentElement) node.append(slot); }} /></div>
    {openDialog === 'settings' && <OverlayDialogPanel title="Piece controls" close={() => setOpenDialog(null)}>
      <SettingsLinks open={dialog => { directMic.current = false; setOpenDialog(dialog); }} sound piano={slotSections.piano} camera={slotSections.camera} microphone={Boolean(mic)} />
      <button type="button" onClick={() => { setReset(n => n + 1); setOpenDialog(null); }}>Default</button>
      <button type="button" onClick={savePose}>Save current view</button>
      <button type="button" onClick={() => { restorePose(); setOpenDialog(null); }}>Reset view</button>
    </OverlayDialogPanel>}
    {(openDialog === 'sound' || openDialog === 'piano' || openDialog === 'camera' || openDialog === 'microphone') &&
      <OverlayDialogPanel title={openDialog[0]!.toUpperCase() + openDialog.slice(1)} close={() => setOpenDialog(openDialog === 'microphone' && directMic.current ? null : 'settings')}>
        {openDialog === 'sound' && <SoundSettings sound={activeSound} change={changeSound} />}
        {openDialog === 'microphone' && mic}
        {openDialog !== 'microphone' && <div className="instrument-dialog" data-active={openDialog}
          ref={node => { if (node) node.append(slot); }} />}
      </OverlayDialogPanel>}
    {openDialog === 'guide' && <HandGuideDialog close={() => setOpenDialog(null)} />}
    {openDialog === 'download' && <OverlayDialogPanel title="Download" close={() => setOpenDialog(null)}>{headerDownload}</OverlayDialogPanel>}
    {pieces.length > 1 && <nav className="full-art-nav" aria-label="Exhibit navigation">
      <button disabled={index === 0} onClick={() => selectPiece(adjacentPiece(index, -1, pieces.length))}>Previous</button>
      <button disabled={index === pieces.length - 1} onClick={() => selectPiece(adjacentPiece(index, 1, pieces.length))}>Next</button>
    </nav>}
    <span data-focus-end tabIndex={0} aria-hidden="true" />
  </div></OverlayDialogContext.Provider>, portalTarget);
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

// Shared by piece and collection information cards. Empty values have no label.
export function Metadata({ fields }: { fields: readonly (readonly [string, string | number | null | undefined])[] }) {
  const present = fields.filter(([, value]) => value !== null && value !== undefined && String(value).trim() !== '');
  if (!present.length) return null;
  return <dl className="metadata-fields">{present.map(([label, value]) =>
    <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}

export type EmbedControl = import('react').ComponentType<{
  slug: string; immersive?: boolean; embedPath?: string; pagePath?: string;
}>;

export const ViewingContext = createContext<{
  Embed?: EmbedControl;
  Info?: import('react').ComponentType<{ piece: PieceDetail }>;
  Header?: import('react').ComponentType<{ onNavigate?(): void }>;
}>({});

export function ViewingEmbed(props: { slug: string; immersive?: boolean; embedPath?: string; pagePath?: string }) {
  const { Embed } = useContext(ViewingContext);
  return Embed ? <Embed {...props} /> : null;
}

// The collection has no stored metadata beyond its heading and artist.
export function CollectionMetadata({ title, count, artist, bio, room = false }: {
  title: string; count: number; artist?: string; bio?: string; room?: boolean;
}) {
  const [width, setWidth] = useState(window.innerWidth);
  useEffect(() => {
    const resize = () => setWidth(window.innerWidth);
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  const columns = room ? Math.max(1, count) : width <= 760 ? 1 : width > 1201 ? 4 : 3;
  const size = count ? `${Math.min(count, columns)} × ${Math.ceil(count / columns)}` : null;
  return <section className="piece-info-card collection-info" aria-label="Collection details">
    <Metadata fields={[['Title', title], ['Grid size', size], ['Works count', count],
      ['Owner', artist], ['Biography', bio]]} />
  </section>;
}
