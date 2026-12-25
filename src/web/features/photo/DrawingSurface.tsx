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

type Props = { piece: PieceDetail; children: ReactNode };

// Clerk is only mounted in configured deployments.
function SignedInSurface({ piece, children }: Props) {
  const { isSignedIn, getToken, userId } = useAuth();
  const [owner, setOwner] = useState(false);
  const setting = readSetting(piece.version.htmlCode, 'drawing');
  useEffect(() => {
    let active = true;
    setOwner(false);
    if (isSignedIn && setting === 'owner') void getToken().then(async token => {
      if (!token) return;
      const response = await apiFetch('/api/editor/pieces/' + encodeURIComponent(piece.slug), token);
      if (active) setOwner(response.ok);
    }).catch(() => {});
    return () => { active = false; };
  }, [isSignedIn, userId, getToken, setting, piece.slug]);
  return <Surface {...{ piece, children }} allowed={canDraw(setting, Boolean(isSignedIn), owner)} />;
}

export default function DrawingSurface(props: Props) {
  const configured = Boolean((import.meta as ImportMeta & { env: Record<string, string | undefined> }).env.VITE_CLERK_PUBLISHABLE_KEY);
  return configured ? <SignedInSurface {...props} /> :
    <Surface {...props} allowed={canDraw(readSetting(props.piece.version.htmlCode, 'drawing'), false, false)} />;
}

function Surface({ piece, children, allowed }: Props & { allowed: boolean }) {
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
    if (allowed && file) {
      const image = new Image();
      image.onload = () => { if (active && image.naturalWidth && image.naturalHeight)
        setPhoto({ width: image.naturalWidth, height: image.naturalHeight }); };
      image.src = file;
    }
    return () => { active = false; };
  }, [file, allowed]);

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
    if (!tool || stroke.current || event.button !== 0) return;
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
      {allowed && pixels && rect && <canvas ref={canvas} width={pixels.width} height={pixels.height}
        className="photo-drawing-canvas" aria-hidden="true"
        style={{ ...rect, pointerEvents: tool ? 'auto' : 'none', touchAction: tool ? 'none' : 'auto' }}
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
      <p>Freehand drawing needs a pointer. Drawings are not saved</p>
    </section>}
  </>;
}
