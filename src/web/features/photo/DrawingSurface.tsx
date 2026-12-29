import { useAuth } from '@clerk/react';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type PointerEvent, type KeyboardEvent } from 'react';
import { readSetting } from '../../../core/pieceRegistry.js';
import type { PieceDetail } from '../../api.js';
import { apiFetch } from '../../request.js';
import { addMark, clearMarks, createSession, hitMark, markBounds, moveMark, redo, undo, type DrawingSession, type Mark, type MarkKind } from '../../../core/photoDrawingSession.js';
import { paintMark } from './paintDrawing.js';
import { canDraw, containRect, drawingPoint, drawingSize, type DrawingPoint } from './drawing.js';

const tools = ['Cursor', 'Pencil', 'Paint', 'Eraser', 'Line', 'Rectangle', 'Circle'] as const;
type Tool = typeof tools[number];
const paths: Record<Tool | 'Undo' | 'Redo' | 'Save drawing' | 'Clear drawing' | 'Exit fullscreen' | 'Background colour', string> = {
  'Background colour': 'M3 4h18v16H3z M3 16l6-6 5 5 3-3 4 4 M16 8h1',
  Cursor: 'M5 3l14 12-7 1-3 6L5 3Z',
  Undo: 'M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6',
  Redo: 'm15 5 6 6-6 6m6-6H10a6 6 0 0 0-6 6',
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
  const skipLoad = useRef(false);
  const base = useRef<HTMLCanvasElement | null>(null);
  const drawingSession = useRef<DrawingSession>(createSession());
  const [history, setHistory] = useState(drawingSession.current);
  const [selected, setSelected] = useState<number | null>(null);
  const [selectionOffset, setSelectionOffset] = useState({ x: 0, y: 0 });
  function update(next: DrawingSession) { drawingSession.current = next; setHistory(next); }
  function resetSession() { update(createSession()); setSelected(null); setSelectionOffset({ x: 0, y: 0 }); }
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
  const stroke = useRef<{ id: number; start: DrawingPoint; mark?: Mark; index?: number } | null>(null);
  const [photo, setPhoto] = useState<{ width: number; height: number } | null>(null);
  const [rect, setRect] = useState<ReturnType<typeof containRect> | null>(null);
  const [tool, setTool] = useState<Tool | null>(null);
  const [colour, setColour] = useState('#000000');
  const hasStrokes = history.marks.length > 0;
  const [picker, setPicker] = useState<'colour' | 'background' | null>(null);
  const [background, setBackground] = useState('#ffffff');
  const [local, setLocal] = useState(false);
  const [dirty, setDirty] = useState(false);
  const baseline = useRef('');

  const file = piece.version.htmlCode.match(/<img\b(?=[^>]*\bid="photo-piece")[^>]*\bsrc="(\/files\/[a-f0-9]{32})"/)?.[1];

  const localKey = 'augmentrart:photo-drawing:' + piece.slug + ':' + (file ?? '');
  const canSave = signedIn && Boolean(drawing?.canSave);
  useEffect(() => {
    setBackground('#ffffff'); setLocal(false); setDirty(false); baseline.current = '';
  }, [localKey]);
  useEffect(() => {
    if (!canSave || !dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [canSave, dirty]);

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
  function render(marks = drawingSession.current.marks, draft?: Mark) {
    const target = canvas.current, ctx = target?.getContext('2d');
    if (!target || !ctx) return;
    ctx.clearRect(0, 0, target.width, target.height);
    if (base.current) ctx.drawImage(base.current, 0, 0);
    for (const m of marks) paintMark(ctx, m);
    if (draft) paintMark(ctx, draft);
  }
  useEffect(() => {
    if (skipLoad.current) { skipLoad.current = false; return; }
    if (!drawing || !canvas.current || !pixels || !rect) return;
    let live = true;
    const target = canvas.current;
    setLoaded(false); resetSession(); base.current = null;
    let stored: string | null = null;
    if (!canSave) {
      try {
        const value = localStorage.getItem(localKey);
        if (value?.startsWith('data:image/png;base64,')) stored = value;
      } catch { /* Storage can be unavailable. */ }
    }
    setLocal(Boolean(stored));
    const ready = () => {
      if (!live) return;
      render(); baseline.current = target.toDataURL('image/png'); setDirty(false); setLoaded(true);
    };
    if (!stored && !drawing.png) { ready(); return () => { live = false; }; }
    const image = new Image();
    image.onload = () => {
      if (!live) return;
      const layer = document.createElement('canvas');
      layer.width = target.width; layer.height = target.height;
      layer.getContext('2d')!.drawImage(image, 0, 0, layer.width, layer.height);
      base.current = layer; ready();
    };
    image.onerror = () => { if (live) setMessage('Could not load the saved drawing. Reload to try again.'); };
    image.src = stored ?? 'data:image/png;base64,' + drawing.png;
    return () => { live = false; };
  }, [drawing, Boolean(pixels), Boolean(rect), localKey, canSave]);
  useLayoutEffect(() => {
    render();
    if (loaded && canvas.current) setDirty(canvas.current.toDataURL('image/png') !== baseline.current);
  }, [history, loaded]);
  async function save() {
    if (!canvas.current || !drawing || !loaded || busy) return;
    const notice = ++noticeVersion.current;
    host.current?.dispatchEvent(new Event('photo:drawing-notice', { bubbles: true }));
    const report = (text: string) => { if (notice === noticeVersion.current) setMessage(text); };
    setBusy(true); setMessage('');
    try {
      if (!canSave) {
        const png = canvas.current.toDataURL('image/png');
        localStorage.setItem(localKey, png);
        baseline.current = png; setLocal(true); setDirty(false);
        report('Drawing saved on this device only.'); return;
      }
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
      baseline.current = canvas.current.toDataURL('image/png'); setDirty(false);
      skipLoad.current = true;
      setDrawing({ ...drawing, revision: result.revision, png: canvas.current.toDataURL('image/png').split(',')[1]! });
      // Keep the current canvas, including any strokes made before the save.
      report('Drawing saved.');
    } catch { report(canSave ? 'Could not save the drawing. Try again.' : 'Could not save the drawing on this device.'); }
    finally { setBusy(false); }
  }
  async function clear() {
    if (local) {
      try { localStorage.removeItem(localKey); }
      catch { setMessage('Could not remove the drawing from this device.'); return; }
      setLocal(false);
      setDrawing(d => d ? { ...d } : d);
      setMessage('Drawing cleared.'); return;
    }
    if (drawingSession.current.marks.length || drawingSession.current.past.length) {
      update(clearMarks(drawingSession.current)); setSelected(null);
      setMessage('Drawing cleared.'); return;
    }
    if (!drawing?.owner || !drawing.png) return;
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
  function down(event: PointerEvent<HTMLCanvasElement>) {
    if (!allowed || !loaded || busy || !tool || stroke.current || event.button !== 0) return;
    const p = point(event);
    if (tool === 'Cursor') {
      const box = event.currentTarget.getBoundingClientRect();
      const index = hitMark(drawingSession.current.marks, p, 6 * event.currentTarget.width / box.width);
      setSelected(index); setSelectionOffset({ x: 0, y: 0 });
      if (index === null) return;
      stroke.current = { id: event.pointerId, start: p, index };
    } else {
      setSelected(null);
      const unit = Math.max(event.currentTarget.width, event.currentTarget.height) / 800;
      const kind = tool.toLowerCase() as MarkKind;
      const mark: Mark = { kind, points: [p], colour, width: (kind === 'eraser' ? 28 : kind === 'paint' ? 22 : 2) * unit };
      stroke.current = { id: event.pointerId, start: p, mark };
      render(drawingSession.current.marks, mark);
    }
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function advance(event: PointerEvent<HTMLCanvasElement>) {
    const active = stroke.current;
    if (!active || active.id !== event.pointerId) return;
    const p = point(event);
    if (active.index !== undefined) {
      const dx = p.x - active.start.x, dy = p.y - active.start.y;
      const moved = moveMark(drawingSession.current, active.index, dx, dy);
      render(moved.marks); setSelectionOffset({ x: dx, y: dy });
    } else if (active.mark) {
      const m = active.mark;
      if (m.kind === 'line' || m.kind === 'rectangle' || m.kind === 'circle') m.points = [active.start, p];
      else m.points.push(p);
      render(drawingSession.current.marks, m);
    }
  }
  function end(event: PointerEvent<HTMLCanvasElement>) {
    const active = stroke.current;
    if (!active || active.id !== event.pointerId) return;
    if (event.type === 'pointerup') {
      advance(event);
      if (active.index !== undefined) {
        const p = point(event);
        update(moveMark(drawingSession.current, active.index, p.x - active.start.x, p.y - active.start.y));
      } else if (active.mark) update(addMark(drawingSession.current, active.mark));
    }
    stroke.current = null; setSelectionOffset({ x: 0, y: 0 }); render();
  }
  function historyStep(direction: 'undo' | 'redo') {
    update(direction === 'undo' ? undo(drawingSession.current) : redo(drawingSession.current));
    setSelected(null); setSelectionOffset({ x: 0, y: 0 });
  }
  const selectedMark = selected === null ? undefined : history.marks[selected];
  const bounds = selectedMark && markBounds(selectedMark);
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
    <div className="photo-background" data-photo-background={background} aria-hidden="true">
      {rect && <div style={{ ...rect, boxShadow: '0 0 0 100vmax ' + background }} />}
    </div>
    {pixels && rect && <canvas ref={canvas} width={pixels.width} height={pixels.height}
      className="photo-drawing-canvas" aria-hidden="true"
      style={{ ...rect, pointerEvents: allowed && loaded && tool ? 'auto' : 'none', touchAction: allowed && tool ? 'none' : 'auto' }}
      onPointerDown={down} onPointerMove={advance} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} />}
    {pixels && rect && bounds && tool === 'Cursor' && <svg className="photo-drawing-selection"
      aria-hidden="true" style={{ ...rect }} viewBox={`0 0 ${pixels.width} ${pixels.height}`} preserveAspectRatio="none">
      <rect x={bounds.x + selectionOffset.x} y={bounds.y + selectionOffset.y} width={bounds.width} height={bounds.height} />
    </svg>}
    {!readOnly && file && (allowed || (drawing?.owner && drawing.png)) && <div className="photo-drawing" aria-label="Drawing tools">
      <div className="photo-drawing-tools">
      {allowed && <>
      <div role="group" aria-label="Drawing tool" onKeyDown={arrows}>
        {tools.map(t => <button key={t} type="button" aria-label={t} title={t} aria-pressed={tool === t}
          onClick={() => { stroke.current = null; setSelected(null); setTool(tool === t ? null : t); }}><ToolIcon name={t} /></button>)}
      </div>
      {(['colour', 'background'] as const).map(kind => <div className="photo-colour" key={kind}>
        <button type="button" aria-label={kind === 'colour' ? 'Colour' : 'Background colour'}
          title={kind === 'colour' ? 'Colour' : 'Background colour'} aria-expanded={picker === kind}
          onClick={() => setPicker(picker === kind ? null : kind)}>
          {kind === 'colour' ? <span className="photo-colour-swatch" style={{ backgroundColor: colour }} /> : <ToolIcon name="Background colour" />}
        </button>
        {picker === kind && <div className="photo-colour-picker">
          <input type="color" aria-label={kind === 'colour' ? 'Drawing colour' : 'Background colour value'}
            value={kind === 'colour' ? colour : background} onChange={e => (kind === 'colour' ? setColour : setBackground)(e.target.value)} />
          <input type="text" aria-label="Hex colour" key={kind === 'colour' ? colour : background}
            defaultValue={kind === 'colour' ? colour : background}
            onBlur={e => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) (kind === 'colour' ? setColour : setBackground)(e.target.value); }} />
          <button type="button" aria-label="Close colour picker" onClick={() => setPicker(null)}>×</button>
        </div>}
      </div>)}
      </>}
      </div>
      <div className="photo-drawing-actions">
      {allowed && <>
      <button type="button" aria-label="Undo" title="Undo" disabled={!loaded || busy || !history.past.length}
        onClick={() => historyStep('undo')}><ToolIcon name="Undo" /></button>
      <button type="button" aria-label="Redo" title="Redo" disabled={!loaded || busy || !history.future.length}
        onClick={() => historyStep('redo')}><ToolIcon name="Redo" /></button>
      <button type="button" aria-label="Save drawing" title="Save drawing"
        disabled={!loaded || busy} onClick={() => void save()}><ToolIcon name="Save drawing" /></button></>}
      {((drawing?.png && drawing.owner) || hasStrokes || local) && <button type="button" aria-label="Clear drawing" title="Clear drawing"
        disabled={busy} onClick={() => void clear()}><ToolIcon name="Clear drawing" /></button>}
      </div>
    </div>}
    {!readOnly && fullscreen && <button className="photo-fullscreen-exit" type="button" aria-label="Exit fullscreen"
      onClick={exitFullscreen}><ToolIcon name="Exit fullscreen" /></button>}
    {!readOnly && (allowed || message) && <div className="photo-drawing-status">
      {allowed && <p className="photo-drawing-banner"><span>{tool ?? 'Cursor'}</span><span>{local
        ? 'Saved on this device only.' : canSave ? 'Drawings are not saved unless you press Save' : 'Drawings are not saved'}</span></p>}
      <p role="status" aria-live="polite">{message}</p>
    </div>}
  </div>;
}
