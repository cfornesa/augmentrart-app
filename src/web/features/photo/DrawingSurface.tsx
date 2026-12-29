import { useAuth } from '@clerk/react';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type PointerEvent, type KeyboardEvent } from 'react';
import { readSetting } from '../../../core/pieceRegistry.js';
import type { PieceDetail } from '../../api.js';
import { apiFetch } from '../../request.js';
import { addMark, appendPoint, clampMove, clearMarks, createSession, defaultBackground, deleteMarks, hideBase, hideMark, reorderMark, eraseDrawing, hitMark, markBounds, moveGroup, redo, undo, validDrawingData, validPngSize, useLocalDrawing, type DrawingData, type DrawingSession, type MarkInput, type MarkKind, type Erase } from '../../../core/photoDrawingSession.js';
import { paintLayers } from './paintDrawing.js';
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
type Drawing = DrawingData & { owner: boolean; canSave: boolean; revision: number; png: string | null; base: string | null };
type LocalDrawing = DrawingData & { version: 1; base: string | null };
type Draft = MarkInput | (Erase & { kind: 'eraser'; colour: string });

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
  const [selected, setSelected] = useState<number[]>([]);
  const [panel, setPanel] = useState(false);
  const [multiple, setMultiple] = useState(false);
  const [step, setStep] = useState<1 | 10>(1);
  const announced = useRef(false);
  const indices = history.marks.flatMap((m, i) => selected.includes(m.id) && !m.hidden ? [i] : []);
  const [selectionOffset, setSelectionOffset] = useState({ x: 0, y: 0 });
  function update(next: DrawingSession) { drawingSession.current = next; setHistory(next); }
  function resetSession() { update(createSession()); setSelected([]); setSelectionOffset({ x: 0, y: 0 }); }
  const [loaded, setLoaded] = useState(false);
  const [message, setMessageState] = useState('');
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  function setMessage(text: string) {
    clearTimeout(noticeTimer.current);
    setMessageState(text);
    if (text) noticeTimer.current = setTimeout(() => setMessageState(''), 4000);
  }
  useEffect(() => () => clearTimeout(noticeTimer.current), []);
  const noticeVersion = useRef(0);
  const [busy, setBusy] = useState(false);
  const signedIn = Boolean(session?.signedIn);
  const tokenReader = useRef(session?.getToken); tokenReader.current = session?.getToken;
  const getToken = () => tokenReader.current?.();
  const userId = session?.userId;
  const setting = readSetting(piece.version.htmlCode, 'drawing');
  const allowed = !readOnly && canDraw(setting, signedIn, Boolean(drawing?.owner));
  const endpoint = '/api/photo/pieces/' + encodeURIComponent(piece.slug) + '/drawing';
  useEffect(() => {
    let live = true;
    setDrawing(null); setLoaded(false); setMessage(''); announced.current = false;
    void (async () => {
      const token = signedIn ? await getToken?.() : null;
      const response = await apiFetch(endpoint, token ?? undefined);
      if (!response.ok) throw new Error('load');
      const value = await response.json() as Drawing;
      if (live) setDrawing(value);
    })().catch(() => { if (live) setMessage('Could not load the saved drawing. Reload to try again.'); });
    return () => { live = false; };
  }, [endpoint, piece.version.htmlCode, signedIn, userId]);

  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const surface = host.current;
    function captureNotice() { noticeVersion.current++; setMessage(''); }
    surface?.addEventListener('photo:capture-notice', captureNotice);
    return () => surface?.removeEventListener('photo:capture-notice', captureNotice);
  }, []);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stroke = useRef<{ id: number; start: DrawingPoint; mark?: Draft; indices?: number[]; hit?: number } | null>(null);
  const [photo, setPhoto] = useState<{ width: number; height: number } | null>(null);
  const [rect, setRect] = useState<ReturnType<typeof containRect> | null>(null);
  const [tool, setTool] = useState<Tool | null>(null);
  const [colour, setColour] = useState('#000000');
  const hasStrokes = history.marks.length > 0;
  const [picker, setPicker] = useState<'colour' | 'background' | null>(null);
  const [background, setBackground] = useState(defaultBackground.colour);
  const [opacity, setOpacity] = useState(100);
  const scratch = useRef<HTMLCanvasElement | null>(null);
  const dragCache = useRef<{ index: number; below: HTMLCanvasElement; above: HTMLCanvasElement } | null>(null);
  const serverBase = useRef(false);
  const promoted = useRef(false);
  const [local, setLocal] = useState(false);
  const [dirty, setDirty] = useState(false);
  const baseline = useRef('');

  const file = piece.version.htmlCode.match(/<img\b(?=[^>]*\bid="photo-piece")[^>]*\bsrc="(\/files\/[a-f0-9]{32})"/)?.[1];

  const localKey = 'augmentrart:photo-drawing:' + piece.slug + ':' + (file ?? '');
  const canSave = signedIn && Boolean(drawing?.canSave);
  useEffect(() => {
    setBackground('#ffffff'); setOpacity(100); setLocal(false); setDirty(false); baseline.current = '';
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
  function data(s = drawingSession.current): DrawingData {
    return { marks: s.marks, baseErase: s.baseErase, baseHidden: s.baseHidden, background: { colour: background, opacity } };
  }
  function signature(s = drawingSession.current) {
    return JSON.stringify({ ...data(s), basePresent: s.basePresent });
  }
  function render(session = drawingSession.current, draft?: Draft) {
    const target = canvas.current, ctx = target?.getContext('2d');
    if (!target || !ctx || !session) return;
    const layer = scratch.current ??= document.createElement('canvas');
    if (layer.width !== target.width || layer.height !== target.height) {
      layer.width = target.width; layer.height = target.height;
    }
    if (draft) session = draft.kind === 'eraser' ? eraseDrawing(session, draft) : addMark(session, draft);
    ctx.clearRect(0, 0, target.width, target.height);
    const cache = dragCache.current;
    if (cache) {
      ctx.drawImage(cache.below, 0, 0);
      const moving = session.marks[cache.index];
      if (moving) paintLayers(ctx, [moving], null, [], false, layer);
      ctx.drawImage(cache.above, 0, 0);
    } else paintLayers(ctx, session.marks, session.basePresent ? base.current : null, session.baseErase, session.baseHidden, layer);
  }
  useEffect(() => {
    if (skipLoad.current) { skipLoad.current = false; return; }
    if (!drawing || !canvas.current || !pixels || !rect) return;
    let live = true;
    const target = canvas.current;
    setLoaded(false); setSelected([]); base.current = null;
    let stored: LocalDrawing | null = null;
    try {
      const value = localStorage.getItem(localKey);
      if (value && useLocalDrawing(signedIn, drawing.revision)) {
        if (value.startsWith('data:image/png;base64,')) stored = { version: 1, marks: [], base: value.split(',')[1]!,
          baseErase: [], baseHidden: false, background: defaultBackground };
        else {
          const parsed = JSON.parse(value) as LocalDrawing;
          if (parsed.version === 1 && validDrawingData(parsed) && (!parsed.base || validPngSize(parsed.base))) stored = parsed;
        }
      }
    } catch { /* Storage can be unavailable. */ }
    setLocal(Boolean(stored));
    const record = stored ?? drawing;
    const baseImage = stored ? stored.base : drawing.base === undefined ? (drawing.revision && drawing.png && !drawing.marks?.length ? drawing.png : null) : drawing.base;
    if ((baseImage && !validPngSize(baseImage)) || (drawing.png && !validPngSize(drawing.png)) ||
        !validDrawingData(record)) {
      setMessage('Could not load the saved drawing. Reload to try again.');
      return () => { live = false; };
    }
    serverBase.current = !stored && Boolean(baseImage);
    promoted.current = Boolean(stored && canSave);
    const session = createSession(record.marks ?? [], Boolean(baseImage), record.baseErase ?? [], record.baseHidden ?? false);
    update(session); setBackground(record.background?.colour ?? '#ffffff'); setOpacity(record.background?.opacity ?? 100);
    const ready = () => {
      if (!live) return;
      render(session);
      if (stored) setMessage('Saved on this device only.');
      baseline.current = JSON.stringify({ marks: session.marks, baseErase: session.baseErase, baseHidden: session.baseHidden,
        background: record.background ?? defaultBackground, basePresent: session.basePresent });
      setDirty(Boolean(stored && canSave)); setLoaded(true);
    };
    if (!baseImage) { ready(); return () => { live = false; }; }
    const image = new Image();
    image.onload = () => {
      if (!live) return;
      const layer = document.createElement('canvas');
      layer.width = target.width; layer.height = target.height;
      layer.getContext('2d')!.drawImage(image, 0, 0, layer.width, layer.height);
      base.current = layer; ready();
    };
    image.onerror = () => { if (live) setMessage('Could not load the saved drawing. Reload to try again.'); };
    image.src = 'data:image/png;base64,' + baseImage;
    return () => { live = false; };
  }, [drawing, Boolean(pixels), Boolean(rect), localKey, canSave]);
  useLayoutEffect(() => {
    render();
    if (loaded) setDirty(promoted.current || signature(history) !== baseline.current);
  }, [history, loaded, background, opacity]);
  async function save() {
    if (!canvas.current || !drawing || !loaded || busy) return;
    const notice = ++noticeVersion.current;
    host.current?.dispatchEvent(new Event('photo:drawing-notice', { bubbles: true }));
    const report = (text: string) => { if (notice === noticeVersion.current) setMessage(text); };
    setBusy(true); setMessage('');
    try {
      const record = data();
      if (!validDrawingData(record)) { report('Drawing limit reached.'); return; }
      const flat = canvas.current.toDataURL('image/png').split(',')[1]!;
      if (!validPngSize(flat)) { report('Drawing limit reached.'); return; }
      const baseImage = drawingSession.current.basePresent && base.current ? base.current.toDataURL('image/png').split(',')[1]! : null;
      if (baseImage && !validPngSize(baseImage)) { report('Drawing limit reached.'); return; }
      if (!canSave) {
        localStorage.setItem(localKey, JSON.stringify({ version: 1, ...record, base: baseImage }));
        baseline.current = signature(); setLocal(true); setDirty(false);
        report('Saved on this device only.'); return;
      }
      const token = await getToken();
      const response = await fetch(endpoint, { method: 'POST', headers: {
        'Content-Type': 'application/json', 'X-Drawing-Revision': String(drawing.revision),
        'X-Photo-File-Id': file?.split('/').pop() ?? '',
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      }, body: JSON.stringify({ ...record, png: flat, base: baseImage ? (serverBase.current ? 'keep' : baseImage) : 'none' }) });
      if (response.status === 409) { report('Someone saved a newer drawing. Reload to see it.'); return; }
      if (!response.ok) throw new Error('save');
      const result = await response.json() as { revision: number };
      if (local) { try { localStorage.removeItem(localKey); } catch { /* Storage can be unavailable. */ } }
      promoted.current = false;
      serverBase.current = Boolean(baseImage);
      baseline.current = signature(); setDirty(false); setLocal(false);
      skipLoad.current = true;
      setDrawing({ ...drawing, ...record, revision: result.revision, png: flat, base: baseImage });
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
    if (allowed && (drawingSession.current.marks.length || drawingSession.current.basePresent || drawingSession.current.past.length)) {
      update(clearMarks(drawingSession.current)); setSelected([]);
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
      event.currentTarget.focus();
      const index = hitMark(drawingSession.current.marks, p, 6 * event.currentTarget.width / box.width,
        indices.length === 1 ? indices[0] : undefined);
      setSelectionOffset({ x: 0, y: 0 });
      if (index === null) { setSelected([]); return; }
      const id = drawingSession.current.marks[index]!.id;
      if (event.shiftKey || multiple) {
        setSelected(old => old.includes(id) ? old.filter(v => v !== id) : [...old, id]);
        return;
      }
      const group = selected.includes(id) ? indices : [index];
      if (!selected.includes(id)) setSelected([id]);
      stroke.current = { id: event.pointerId, start: p, indices: group, hit: index };
      if (group.length === 1) {
        const target = event.currentTarget;
        const below = document.createElement('canvas'), above = document.createElement('canvas');
        below.width = above.width = target.width; below.height = above.height = target.height;
        const s = drawingSession.current, layer = scratch.current ??= document.createElement('canvas');
        if (layer.width !== target.width || layer.height !== target.height) { layer.width = target.width; layer.height = target.height; }
        paintLayers(below.getContext('2d')!, s.marks.slice(0, index), s.basePresent ? base.current : null, s.baseErase, s.baseHidden, layer);
        paintLayers(above.getContext('2d')!, s.marks.slice(index + 1), null, [], false, layer);
        dragCache.current = { index, below, above };
      }
    } else {
      setSelected([]);
      const unit = Math.max(event.currentTarget.width, event.currentTarget.height) / 800;
      const kind = tool.toLowerCase() as MarkKind | 'eraser';
      const mark: Draft = { kind, points: [p], colour, width: (kind === 'eraser' ? 28 : kind === 'paint' ? 22 : 2) * unit };
      stroke.current = { id: event.pointerId, start: p, mark };
      render(drawingSession.current, mark);
    }
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function advance(event: PointerEvent<HTMLCanvasElement>) {
    const active = stroke.current;
    if (!active || active.id !== event.pointerId) return;
    const p = point(event);
    if (active.indices !== undefined) {
      const dx = p.x - active.start.x, dy = p.y - active.start.y;
      const size = event.currentTarget;
      const delta = clampMove(drawingSession.current.marks, active.indices, dx, dy, size);
      const moved = moveGroup(drawingSession.current, active.indices, dx, dy, size);
      render(moved); setSelectionOffset(delta);
    } else if (active.mark) {
      const m = active.mark;
      if (m.kind === 'line' || m.kind === 'rectangle' || m.kind === 'circle') m.points = [active.start, p];
      else appendPoint(m.points, p);
      render(drawingSession.current, m);
    }
  }
  function end(event: PointerEvent<HTMLCanvasElement>) {
    const active = stroke.current;
    if (!active || active.id !== event.pointerId) return;
    if (event.type === 'pointerup') {
      advance(event);
      if (active.indices !== undefined) {
        const p = point(event);
        const dx = p.x - active.start.x, dy = p.y - active.start.y;
        if (Math.hypot(dx, dy) < 0.5) setSelected([drawingSession.current.marks[active.hit!]!.id]);
        else update(moveGroup(drawingSession.current, active.indices, dx, dy, event.currentTarget));
      } else if (active.mark) {
        const next = active.mark.kind === 'eraser' ? eraseDrawing(drawingSession.current, active.mark) : addMark(drawingSession.current, active.mark);
        if (validDrawingData(data(next))) {
          update(next);
          if (!announced.current && next !== history && active.mark.kind !== 'eraser') {
            announced.current = true;
            setMessage(canSave ? 'Drawings are not saved unless you press Save' : 'Drawings are not saved');
          }
        }
        else setMessage('Drawing limit reached.');
      }
    }
    stroke.current = null; dragCache.current = null; setSelectionOffset({ x: 0, y: 0 }); render();
  }
  function historyStep(direction: 'undo' | 'redo') {
    update(direction === 'undo' ? undo(drawingSession.current) : redo(drawingSession.current));
    setSelected([]); setSelectionOffset({ x: 0, y: 0 });
  }
  function nudge(dx: number, dy: number) {
    const target = canvas.current;
    if (!target || !indices.length) return;
    const next = moveGroup(drawingSession.current, indices, dx, dy, target);
    if (next !== drawingSession.current) update(next);
  }
  function nudgeKeys(event: KeyboardEvent<HTMLElement>) {
    if ((event.target as HTMLElement).matches('input, textarea, select, [contenteditable="true"]')) return;
    if (event.key === 'Delete' && indices.length) {
      event.preventDefault(); event.stopPropagation();
      update(deleteMarks(drawingSession.current, indices)); setSelected([]);
      return;
    }
    const direction: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const d = direction[event.key];
    if (!d || !indices.length) return;
    event.preventDefault(); event.stopPropagation();
    const amount = event.shiftKey ? 10 : 1;
    nudge(d[0] * amount, d[1] * amount);
  }
  function choose(id: number) {
    setTool('Cursor');
    setSelected(old => multiple ? old.includes(id) ? old.filter(v => v !== id) : [...old, id] : [id]);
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
    <div className="photo-background" data-photo-background={background} data-photo-opacity={opacity} aria-hidden="true">
      {rect && <div style={{ ...rect, boxShadow: '0 0 0 100vmax ' + background + Math.round(opacity * 2.55).toString(16).padStart(2, '0') }} />}
    </div>
    {pixels && rect && <canvas ref={canvas} width={pixels.width} height={pixels.height}
      className="photo-drawing-canvas" tabIndex={allowed && loaded ? 0 : -1} aria-label="Photo drawing"
      onKeyDown={nudgeKeys}
      style={{ ...rect, pointerEvents: allowed && loaded && tool ? 'auto' : 'none', touchAction: allowed && tool ? 'none' : 'auto' }}
      onPointerDown={down} onPointerMove={advance} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} />}
    {pixels && rect && indices.length > 0 && tool === 'Cursor' && <svg className="photo-drawing-selection"
      aria-hidden="true" style={{ ...rect }} viewBox={`0 0 ${pixels.width} ${pixels.height}`} preserveAspectRatio="none">
      {indices.map(i => { const b = markBounds(history.marks[i]!); return <rect key={history.marks[i]!.id}
        x={b.x + selectionOffset.x} y={b.y + selectionOffset.y} width={b.width} height={b.height} />; })}
    </svg>}
    {!readOnly && file && (allowed || (drawing?.owner && drawing.png)) && <div className="photo-drawing" aria-label="Drawing tools">
      <div className="photo-drawing-tools">
      {allowed && <>
      <div role="group" aria-label="Drawing tool" onKeyDown={arrows}>
        {tools.map(t => <button key={t} type="button" aria-label={t} title={t} aria-pressed={tool === t}
          onClick={() => { stroke.current = null; dragCache.current = null; setSelected([]); setTool(tool === t ? null : t); }}><ToolIcon name={t} /></button>)}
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
          {kind === 'background' && <label>Opacity
            <input type="range" aria-label="Background opacity" min="0" max="100" value={opacity}
              onChange={e => setOpacity(Number(e.target.value))} />
          </label>}
          <button type="button" aria-label="Close colour picker" onClick={() => setPicker(null)}>×</button>
        </div>}
      </div>)}
      </>}
      </div>
      <div className="photo-drawing-actions">
      {allowed && <>
      <button type="button" aria-label="Layers" title="Layers" aria-expanded={panel} onClick={() => setPanel(!panel)}>
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"><path d="m3 8 9-5 9 5-9 5-9-5Zm0 5 9 5 9-5M3 18l9 5 9-5" /></svg>
      </button>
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
    {allowed && panel && <section className="photo-layers" aria-label="Layers" onKeyDown={nudgeKeys}>
      <div className="photo-layer-controls">
        <button type="button" aria-pressed={multiple} onClick={() => setMultiple(!multiple)}>Select multiple</button>
        <button type="button" aria-label="Nudge step" aria-pressed={step === 10} onClick={() => setStep(step === 1 ? 10 : 1)}>{step} px</button>
        {([['Left', -1, 0], ['Right', 1, 0], ['Up', 0, -1], ['Down', 0, 1]] as const).map(([name, x, y]) =>
          <button key={name} type="button" aria-label={'Nudge ' + name} disabled={!indices.length}
            onClick={() => nudge(x * step, y * step)}>{({ Left: '←', Right: '→', Up: '↑', Down: '↓' })[name]}</button>)}
      </div>
      <div className="photo-layer-list">
      {[...history.marks].reverse().map(m => {
        const i = history.marks.indexOf(m), name = m.kind[0]!.toUpperCase() + m.kind.slice(1) + ' ' + m.id;
        return <div className="photo-layer-row" key={m.id}>
          <button type="button" className="photo-layer-select" aria-pressed={selected.includes(m.id)}
            onClick={e => { if (e.shiftKey) { setTool('Cursor'); setSelected(old => old.includes(m.id) ? old.filter(v => v !== m.id) : [...old, m.id]); } else choose(m.id); }}>
            <span className="photo-layer-chip" style={{ background: m.colour }} />{name}
          </button>
          <button type="button" aria-label={(m.hidden ? 'Show ' : 'Hide ') + name} onClick={() => {
            update(hideMark(drawingSession.current, i)); setSelected(old => old.filter(id => id !== m.id));
          }}>{m.hidden ? 'Show' : 'Hide'}</button>
          <button type="button" aria-label={'Move ' + name + ' up'} disabled={i === history.marks.length - 1}
            onClick={() => update(reorderMark(drawingSession.current, i, i + 1))}>↑</button>
          <button type="button" aria-label={'Move ' + name + ' down'} disabled={i === 0}
            onClick={() => update(reorderMark(drawingSession.current, i, i - 1))}>↓</button>
          <button type="button" aria-label={'Delete ' + name} onClick={() => {
            update(deleteMarks(drawingSession.current, [i])); setSelected(old => old.filter(id => id !== m.id));
          }}>×</button>
        </div>;
      })}
      {history.basePresent && <div className="photo-layer-row">
        <span className="photo-layer-select">Earlier drawing</span>
        <button type="button" aria-label={(history.baseHidden ? 'Show' : 'Hide') + ' Earlier drawing'}
          onClick={() => update(hideBase(drawingSession.current))}>{history.baseHidden ? 'Show' : 'Hide'}</button>
        <button type="button" aria-label="Delete Earlier drawing" onClick={() => update(deleteMarks(drawingSession.current, [], true))}>×</button>
      </div>}
      </div>
    </section>}
    {!readOnly && fullscreen && <button className="photo-fullscreen-exit" type="button" aria-label="Exit fullscreen"
      onClick={exitFullscreen}><ToolIcon name="Exit fullscreen" /></button>}
    {!readOnly && <div className="photo-drawing-status">
      {allowed && tool && <p className="photo-drawing-banner">{tool}</p>}
      <p role="status" aria-live="polite">{message}</p>
    </div>}
  </div>;
}
