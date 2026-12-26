import { useAuth } from '@clerk/react';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type PointerEvent, type KeyboardEvent } from 'react';
import { readSetting } from '../../../core/pieceRegistry.js';
import type { PieceDetail } from '../../api.js';
import { apiFetch } from '../../request.js';
import { canDraw, containRect, drawingPoint, drawingSize, type DrawingPoint } from './drawing.js';

const tools = ['Pencil', 'Paint', 'Eraser'] as const;
const colours = { Black: '#000000', White: '#ffffff', Red: '#ff0000', Orange: '#ff8000',
  Yellow: '#ffff00', Green: '#008000', Blue: '#0000ff', Purple: '#800080' };
type Tool = typeof tools[number];
type Colour = keyof typeof colours;

type Props = { piece: PieceDetail; children: ReactNode; readOnly?: boolean };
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

function Surface({ piece, children, readOnly, session }: Props & { session?: Session }) {
  const [drawing, setDrawing] = useState<Drawing | null>(null);
  const skipPaint = useRef(false);
  const [loaded, setLoaded] = useState(false);
  const [message, setMessage] = useState('');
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
  const canvas = useRef<HTMLCanvasElement>(null);
  const stroke = useRef<{ id: number; point: DrawingPoint } | null>(null);
  const [photo, setPhoto] = useState<{ width: number; height: number } | null>(null);
  const [rect, setRect] = useState<ReturnType<typeof containRect> | null>(null);
  const [tool, setTool] = useState<Tool | null>(null);
  const [colour, setColour] = useState<Colour>('Black');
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
      if (response.status === 409) { setMessage('Someone saved a newer drawing. Reload to see it.'); return; }
      if (!response.ok) throw new Error('save');
      const result = await response.json() as { revision: number };
      skipPaint.current = true;
      setDrawing({ ...drawing, revision: result.revision });
      // Keep the current canvas, including any strokes made before the save.
      setMessage('Drawing saved.');
    } catch { setMessage('Could not save the drawing. Try again.'); }
    finally { setBusy(false); }
  }
  async function clear() {
    if (!window.confirm('Clear this drawing?')) return;
    setBusy(true); setMessage('');
    try {
      const token = await getToken?.();
      const response = await apiFetch(endpoint, token ?? undefined, 'DELETE');
      if (!response.ok) throw new Error('clear');
      const refreshed = await apiFetch(endpoint, token ?? undefined);
      if (!refreshed.ok) throw new Error('reload');
      setDrawing(await refreshed.json() as Drawing);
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
    ctx.strokeStyle = colours[colour];
    ctx.fillStyle = colours[colour];
    ctx.lineWidth = (tool === 'Pencil' ? 2 : tool === 'Paint' ? 22 : 28) * unit;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    if (from.x === to.x && from.y === to.y) {
      ctx.arc(from.x, from.y, ctx.lineWidth / 2, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
    }
    ctx.restore();
  }
  function down(event: PointerEvent<HTMLCanvasElement>) {
    if (!allowed || !loaded || busy || !tool || stroke.current || event.button !== 0) return;
    const p = point(event);
    event.currentTarget.setPointerCapture(event.pointerId);
    stroke.current = { id: event.pointerId, point: p }; mark(p, p);
  }
  function move(event: PointerEvent<HTMLCanvasElement>) {
    if (stroke.current?.id !== event.pointerId) return;
    const p = point(event); mark(stroke.current.point, p); stroke.current.point = p;
  }
  function end(event: PointerEvent<HTMLCanvasElement>) {
    if (stroke.current?.id === event.pointerId) stroke.current = null;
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
  return <>
    <div className="photo-drawing-frame" ref={host}>
      {children}
      {pixels && rect && <canvas ref={canvas} width={pixels.width} height={pixels.height}
        className="photo-drawing-canvas" aria-hidden="true"
        style={{ ...rect, pointerEvents: allowed && loaded && tool ? 'auto' : 'none', touchAction: allowed && tool ? 'none' : 'auto' }}
        onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} />}
    </div>
    {allowed && file && <section className="photo-drawing" aria-label="Drawing tools">
      <div role="group" aria-label="Drawing tool" onKeyDown={arrows}>
        {tools.map(t => <button key={t} type="button" aria-pressed={tool === t}
          onClick={() => { stroke.current = null; setTool(tool === t ? null : t); }}>{t}</button>)}
      </div>
      <div role="group" aria-label="Colour" onKeyDown={arrows}>
        {(Object.keys(colours) as Colour[]).map(c => <button key={c} type="button" aria-label={c}
          aria-pressed={colour === c} onClick={() => setColour(c)}>
          <span aria-hidden="true" style={{ backgroundColor: colours[c] }} />{c}</button>)}
      </div>
      <p>Freehand drawing needs a pointer. {signedIn && drawing?.canSave
        ? 'Drawings are not saved unless you press Save' : 'Drawings are not saved'}</p>
      {signedIn && drawing?.canSave && <button type="button" disabled={!loaded || busy} onClick={() => void save()}>Save drawing</button>}
    </section>}
    {!readOnly && drawing?.owner && <button className="button--secondary" type="button" disabled={busy}
      onClick={() => void clear()}>Clear drawing</button>}
    {!readOnly && <p role="status" aria-live="polite">{message}</p>}
  </>;
}
