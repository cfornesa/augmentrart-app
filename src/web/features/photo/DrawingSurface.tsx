import { useAuth } from '@clerk/react';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type PointerEvent, type KeyboardEvent } from 'react';
import { readSetting } from '../../../core/pieceRegistry.js';
import type { PieceDetail } from '../../api.js';
import { apiFetch } from '../../request.js';
import { canDraw, containRect, drawingPoint, drawingSize, type DrawingPoint } from './drawing.js';

const tools = ['Pencil', 'Paint', 'Eraser', 'Line', 'Rectangle', 'Circle'] as const;
type Tool = typeof tools[number];
const paths: Record<Tool | 'Save drawing' | 'Clear drawing' | 'Exit fullscreen', string> = {
  Pencil: 'M3 17l1 4 4-1L21 7l-4-4L3 17Zm12-12 4 4',
  Paint: 'M14 4l6 6-8 8-6-6 8-8ZM6 14c-3 1-2 5-4 7 5 0 8-2 8-5',
  Eraser: 'M3 15 14 4l7 7-9 9H8l-5-5Zm5-5 7 7M12 20h9',
  Line: 'M4 20 20 4', Rectangle: 'M4 6h16v12H4Z', Circle: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z',
  'Save drawing': 'M4 3h14l3 3v15H3V3h1Zm3 0v7h10V3M7 21v-8h10v8',
  'Clear drawing': 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 10v8m4-8v8',
  'Exit fullscreen': 'M9 3v6H3m12-6v6h6M3 15h6v6m12-6h-6v6',
};
function ToolIcon({ name }: { name: keyof typeof paths }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}

type SurfaceControls = { surfaceRef?: import('react').Ref<HTMLDivElement>; fullscreen?: boolean; exitFullscreen?: () => void };
type Props = { piece: PieceDetail; children: ReactNode; readOnly?: boolean } & SurfaceControls;
type Session = { signedIn: boolean; userId: string | null | undefined; getToken: () => Promise<string | null> };
type Drawing = { owner: boolean; canSave: boolean; revision: number; png: string | null };

function SignedInSurface(props: Props) {
  const { isSignedIn, getToken, userId } = useAuth();
  return <Surface {...props} session={{ signedIn: Boolean(isSignedIn), userId, getToken }} />;
}

export default function DrawingSurface(props: Props) {
  const configured = Boolean((import.meta as ImportMeta & { env: Record<string, string | undefined> }).env.VITE_CLERK_PUBLISHABLE_KEY);
  return configured && !props.readOnly ? <SignedInSurface {...props} /> : <Surface {...props} />;
}

function Surface({ piece, children, readOnly, session, surfaceRef, fullscreen, exitFullscreen }: Props & { session?: Session }) {
  const [drawing, setDrawing] = useState<Drawing | null>(null);
  const skipPaint = useRef(false);
  const [loaded, setLoaded] = useState(false);
  const [message, setMessage] = useState('');
  const noticeVersion = useRef(0);
  const [busy, setBusy] = useState(false);
  const signedIn = Boolean(session?.signedIn);
  const getToken = session?.getToken;
  const userId = session?.userId;
  const setting = readSetting(piece.version.htmlCode, 'drawing');
  const allowed = !readOnly && canDraw(setting, signedIn, Boolean(drawing?.owner));
  const endpoint = '/api/photo/pieces/' + encodeURIComponent(piece.slug) + '/drawing';
  useEffect(() => {
    let live = true;
    setDrawing(null); setLoaded(false); setMessage('');
    void (async () => {
      const token = signedIn ? await getToken?.() : null;
      const response = await apiFetch(endpoint, token ?? undefined);
      if (!response.ok) throw new Error('load');
      const value = await response.json() as Drawing;
      if (live) setDrawing(value);
    })().catch(() => { if (live) setMessage('Could not load the saved drawing. Reload to try again.'); });
    return () => { live = false; };
  }, [endpoint, piece.version.htmlCode, signedIn, userId, getToken]);

  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const surface = host.current;
    function captureNotice() { noticeVersion.current++; setMessage(''); }
    surface?.addEventListener('photo:capture-notice', captureNotice);
    return () => surface?.removeEventListener('photo:capture-notice', captureNotice);
  }, []);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stroke = useRef<{ id: number; point: DrawingPoint; start: DrawingPoint; snapshot?: ImageData } | null>(null);
  const [photo, setPhoto] = useState<{ width: number; height: number } | null>(null);
  const [rect, setRect] = useState<ReturnType<typeof containRect> | null>(null);
  const [tool, setTool] = useState<Tool | null>(null);
  const [colour, setColour] = useState('#000000');
  const [hasStrokes, setHasStrokes] = useState(false);
  const [picker, setPicker] = useState(false);
  const file = piece.version.htmlCode.match(/<img\b(?=[^>]*\bid="photo-piece")[^>]*\bsrc="(\/files\/[a-f0-9]{32})"/)?.[1];

  useEffect(() => {
    let active = true;
    setPhoto(null);
    if (file) {
      const image = new Image();
      image.onload = () => { if (active && image.naturalWidth && image.naturalHeight)
        setPhoto({ width: image.naturalWidth, height: image.naturalHeight }); };
      image.src = file;
    }
    return () => { active = false; };
  }, [file]);

  useLayoutEffect(() => {
    if (!photo || !host.current) return;
    const element = host.current;
    const frame = element.querySelector('iframe');
    if (!frame) return;
    const measure = () => {
      const a = element.getBoundingClientRect(), b = frame.getBoundingClientRect();
      if (!b.width || !b.height) return;
      const fit = containRect(b.width, b.height, photo.width, photo.height);
      setRect({ ...fit, left: b.left - a.left + fit.left, top: b.top - a.top + fit.top });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element); observer.observe(frame);
    window.addEventListener('resize', measure);
    return () => { observer.disconnect(); window.removeEventListener('resize', measure); };
  }, [photo]);

  const pixels = photo && drawingSize(photo.width, photo.height);
  useEffect(() => {
    if (skipPaint.current) { skipPaint.current = false; return; }
    if (!drawing || !canvas.current || !pixels || !rect) return;
    let live = true;
    const target = canvas.current;
    const ctx = target.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, target.width, target.height);
    if (!drawing.png) { setLoaded(true); return; }
    const image = new Image();
    image.onload = () => { if (live) { ctx.drawImage(image, 0, 0, target.width, target.height); setLoaded(true); } };
    image.onerror = () => { if (live) setMessage('Could not load the saved drawing. Reload to try again.'); };
    image.src = 'data:image/png;base64,' + drawing.png;
    return () => { live = false; };
  }, [drawing, Boolean(pixels), Boolean(rect)]);
  async function save() {
    if (!canvas.current || !drawing || !loaded || busy) return;
    const notice = ++noticeVersion.current;
    host.current?.dispatchEvent(new Event('photo:drawing-notice', { bubbles: true }));
    const report = (text: string) => { if (notice === noticeVersion.current) setMessage(text); };
    setBusy(true); setMessage('');
    try {
      const blob = await new Promise<Blob>((resolve, reject) => canvas.current!.toBlob(
        value => value ? resolve(value) : reject(new Error('png')), 'image/png'));
      const token = await getToken?.();
      const response = await fetch(endpoint, { method: 'POST', headers: {
        'Content-Type': 'image/png', 'X-Drawing-Revision': String(drawing.revision),
        'X-Photo-File-Id': file?.split('/').pop() ?? '',
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      }, body: blob });
      if (response.status === 409) { report('Someone saved a newer drawing. Reload to see it.'); return; }
      if (!response.ok) throw new Error('save');
      const result = await response.json() as { revision: number };
      skipPaint.current = true;
      setDrawing({ ...drawing, revision: result.revision, png: canvas.current.toDataURL('image/png').split(',')[1]! });
      setHasStrokes(false);
      // Keep the current canvas, including any strokes made before the save.
      report('Drawing saved.');
    } catch { report('Could not save the drawing. Try again.'); }
    finally { setBusy(false); }
  }
  async function clear() {
    if (!drawing?.owner || !drawing.png) {
      if (drawing) setDrawing({ ...drawing });
      else canvas.current?.getContext('2d')?.clearRect(0, 0, canvas.current.width, canvas.current.height);
      setHasStrokes(false);
      setMessage('Drawing cleared.');
      return;
    }
    if (!window.confirm('Clear this drawing?')) return;
    setBusy(true); setMessage('');
    try {
      const token = await getToken?.();
      const response = await apiFetch(endpoint, token ?? undefined, 'DELETE');
      if (!response.ok) throw new Error('clear');
      const refreshed = await apiFetch(endpoint, token ?? undefined);
      if (!refreshed.ok) throw new Error('reload');
      setDrawing(await refreshed.json() as Drawing);
      setHasStrokes(false);
      setMessage('Drawing cleared.');
    } catch { setMessage('Could not clear the drawing. Try again.'); }
    finally { setBusy(false); }
  }
  function point(event: PointerEvent<HTMLCanvasElement>) {
    const b = event.currentTarget.getBoundingClientRect();
    return drawingPoint(event.clientX - b.left, event.clientY - b.top, b.width, b.height, event.currentTarget);
  }
  function mark(from: DrawingPoint, to: DrawingPoint) {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx || !tool) return;
    const unit = Math.max(canvas.current!.width, canvas.current!.height) / 800;
    ctx.save();
    ctx.globalCompositeOperation = tool === 'Eraser' ? 'destination-out' : 'source-over';
    ctx.globalAlpha = tool === 'Paint' ? .35 : 1;
    ctx.strokeStyle = colour;
    ctx.fillStyle = colour;
    ctx.lineWidth = (tool === 'Eraser' ? 28 : tool === 'Paint' ? 22 : 2) * unit;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    if (from.x === to.x && from.y === to.y) {
      ctx.arc(from.x, from.y, ctx.lineWidth / 2, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
    }
    ctx.restore();
  }
  function shape(from: DrawingPoint, to: DrawingPoint) {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx || !tool) return;
    ctx.save(); ctx.strokeStyle = colour;
    ctx.lineWidth = Math.max(canvas.current!.width, canvas.current!.height) / 400;
    ctx.beginPath();
    if (tool === 'Rectangle') ctx.rect(from.x, from.y, to.x - from.x, to.y - from.y);
    else if (tool === 'Circle') {
      const radius = Math.hypot(to.x - from.x, to.y - from.y);
      if (radius > 0) ctx.arc(from.x, from.y, radius, 0, Math.PI * 2);
    } else { ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); }
    ctx.stroke(); ctx.restore();
  }
  function down(event: PointerEvent<HTMLCanvasElement>) {
    if (!allowed || !loaded || busy || !tool || stroke.current || event.button !== 0) return;
    const p = point(event);
    event.currentTarget.setPointerCapture(event.pointerId);
    const shaped = tool === 'Line' || tool === 'Rectangle' || tool === 'Circle';
    const ctx = canvas.current!.getContext('2d')!;
    stroke.current = { id: event.pointerId, point: p, start: p,
      ...(shaped ? { snapshot: ctx.getImageData(0, 0, canvas.current!.width, canvas.current!.height) } : {}) };
    if (!shaped) { mark(p, p); if (tool !== 'Eraser') setHasStrokes(true); }
  }
  function move(event: PointerEvent<HTMLCanvasElement>) {
    if (stroke.current?.id !== event.pointerId) return;
    const p = point(event);
    if (stroke.current.snapshot) {
      canvas.current!.getContext('2d')!.putImageData(stroke.current.snapshot, 0, 0);
      shape(stroke.current.start, p);
    } else mark(stroke.current.point, p);
    stroke.current.point = p;
  }
  function end(event: PointerEvent<HTMLCanvasElement>) {
    if (stroke.current?.id === event.pointerId) {
      if (stroke.current.snapshot) {
        const p = point(event);
        canvas.current!.getContext('2d')!.putImageData(stroke.current.snapshot, 0, 0);
        shape(stroke.current.start, p);
        setHasStrokes(true);
      }
      stroke.current = null;
    }
  }
  function arrows(event: KeyboardEvent<HTMLDivElement>) {
    const delta = ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 :
      ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 0;
    if (!delta) return;
    const buttons = Array.from(event.currentTarget.querySelectorAll('button'));
    const index = buttons.indexOf(event.target as HTMLButtonElement);
    if (index < 0) return;
    event.preventDefault(); buttons[(index + delta + buttons.length) % buttons.length]?.focus();
  }
  return <div className={`photo-drawing-frame${fullscreen ? ' photo-drawing-frame--fullscreen' : ''}`} ref={node => {
    host.current = node;
    if (typeof surfaceRef === 'function') surfaceRef(node);
    else if (surfaceRef) surfaceRef.current = node;
  }}>
    {children}
    {pixels && rect && <canvas ref={canvas} width={pixels.width} height={pixels.height}
      className="photo-drawing-canvas" aria-hidden="true"
      style={{ ...rect, pointerEvents: allowed && loaded && tool ? 'auto' : 'none', touchAction: allowed && tool ? 'none' : 'auto' }}
      onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} />}
    {!readOnly && file && (allowed || (drawing?.owner && drawing.png)) && <div className="photo-drawing" aria-label="Drawing tools">
      {allowed && <><div role="group" aria-label="Drawing tool" onKeyDown={arrows}>
        {tools.map(t => <button key={t} type="button" aria-label={t} title={t} aria-pressed={tool === t}
          onClick={() => { stroke.current = null; setTool(tool === t ? null : t); }}><ToolIcon name={t} /></button>)}
      </div>
      <div className="photo-colour">
        <button type="button" aria-label="Colour" title="Colour" aria-expanded={picker}
          onClick={() => setPicker(!picker)}><span className="photo-colour-swatch" style={{ backgroundColor: colour }} /></button>
        {picker && <div className="photo-colour-picker">
          <input type="color" aria-label="Drawing colour" value={colour} onChange={e => setColour(e.target.value)} />
          <input type="text" aria-label="Hex colour" key={colour} defaultValue={colour}
            onBlur={e => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) setColour(e.target.value); }} />
          <button type="button" aria-label="Close colour picker" onClick={() => setPicker(false)}>×</button>
        </div>}
      </div>
      {signedIn && drawing?.canSave && <button type="button" aria-label="Save drawing" title="Save drawing"
        disabled={!loaded || busy} onClick={() => void save()}><ToolIcon name="Save drawing" /></button>}</>}
      {((drawing?.png && drawing.owner) || hasStrokes) && <button type="button" aria-label="Clear drawing" title="Clear drawing"
        disabled={busy} onClick={() => void clear()}><ToolIcon name="Clear drawing" /></button>}
    </div>}
    {!readOnly && fullscreen && <button className="photo-fullscreen-exit" type="button" aria-label="Exit fullscreen"
      onClick={exitFullscreen}><ToolIcon name="Exit fullscreen" /></button>}
    {!readOnly && (allowed || message) && <div className="photo-drawing-status">
      {allowed && <p>Freehand drawing needs a pointer. {signedIn && drawing?.canSave
        ? 'Drawings are not saved unless you press Save' : 'Drawings are not saved'}</p>}
      <p role="status" aria-live="polite">{message}</p>
    </div>}
  </div>;
}
