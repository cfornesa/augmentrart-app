import { useAuth } from '@clerk/react';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type PointerEvent, type KeyboardEvent } from 'react';
import { emptySurface, SURFACE_CANVAS, validSurface } from '../../../core/pieceSurface.js';
import { pieceKind } from '../../../core/pieceKind.js';
import { captureSurfaceThumbnail } from '../../components/surfaceCapture.js';
import { readSetting } from '../../../core/pieceRegistry.js';
import type { PieceDetail } from '../../api.js';
import { apiFetch } from '../../request.js';
import { renameLayer, copyLayers, pasteLayers, type LayerClipboard, rootRows, moveRoot, layerOpacity, setLayerOpacity, addFolder, deleteFolder, folderOf, layerOrder, placeLayer, stepLayer, addMark, appendPoint, colourSelection, moveSelection, selectionBounds, transformSelection, type BaseTransform, clearMarks, createSession, defaultBackground, deleteMarks, hideBase, hideMark, reorderMark, eraseDrawing, hitMark, markBounds, redo, undo, validDrawingData, validPngSize, useLocalDrawing, type DrawingData, type DrawingSession, type MarkInput, type MarkKind, type Erase } from '../../../core/photoDrawingSession.js';
import { paintLayers, paintStack } from './paintDrawing.js';
import { canDraw, containRect, drawingPoint, drawingSize, type DrawingPoint } from './drawing.js';

const tools = ['Cursor', 'Pencil', 'Paint', 'Eraser', 'Line', 'Rectangle', 'Circle'] as const;
type Tool = typeof tools[number];
const paths: Record<Tool | 'Undo' | 'Redo' | 'Save drawing' | 'Clear drawing' | 'Exit fullscreen' | 'Background colour' | 'Opacity' | 'Trash' | 'Folder', string> = {
  Opacity: 'M12 3 5 13a7 7 0 0 0 14 0L12 3Z M5 14h14',
  Trash: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 10v8m4-8v8',
  Folder: 'M3 6h7l2 3h9v11H3Z',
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
    strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} />{name === 'Opacity' && <path d="M5 13h14a7 7 0 0 1-14 0Z" fill="currentColor" stroke="none" />}</svg>;
}

type SurfaceControls = { surfaceRef?: import('react').Ref<HTMLDivElement>; fullscreen?: boolean; exitFullscreen?: () => void };
type Props = { artist?: boolean; piece: PieceDetail; children: ReactNode; readOnly?: boolean; editing?: boolean; onEditPermission?: (allowed: boolean) => void } & SurfaceControls;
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

function Surface({ artist = false, piece, children, readOnly, editing = true, onEditPermission, session, surfaceRef, fullscreen, exitFullscreen }: Props & { session?: Session }) {
  const artistRef = useRef(artist); artistRef.current = artist;
  const [drawing, setDrawing] = useState<Drawing | null>(null);
  const skipLoad = useRef(false);
  const base = useRef<HTMLCanvasElement | null>(null);
  const drawingSession = useRef<DrawingSession>(createSession());
  const [history, setHistory] = useState(drawingSession.current);
  const [selected, setSelected] = useState<number[]>([]);
  const [panel, setPanel] = useState(false);
  const [renaming, setRenaming] = useState<number | string | null>(null);
  const [renameText, setRenameText] = useState('');
  const clipboard = useRef<LayerClipboard | null>(null);
  const lastRow = useRef<number | string | null>(null);
  const draggedRow = useRef<number | string | null>(null);
  const suppressRowClick = useRef(false);
  const rowPointer = useRef<{ id: number | string; x: number; y: number; moved: boolean } | null>(null);
  const [swatch, setSwatch] = useState<number | null>(null);
  const [opacityKey, setOpacityKey] = useState<number | string | null>(null);
  const opacityStart = useRef<DrawingSession | null>(null);
  function finishOpacity() {
    const start = opacityStart.current;
    if (start && opacityKey !== null) update(setLayerOpacity(start, opacityKey, layerOpacity(drawingSession.current, opacityKey)));
    opacityStart.current = null;
  }
  const announced = useRef(false);
  const indices = history.marks.flatMap((m, i) => selected.includes(m.id) && !m.hidden ? [i] : []);
  const [previewBox, setPreviewBox] = useState<BaseTransform | null>(null);
  function update(next: DrawingSession) { drawingSession.current = next; setHistory(next); }
  function resetSession() { update(createSession()); setSelected([]); setPreviewBox(null); }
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
  const code = readSetting(piece.version.htmlCode, 'piece-type') !== 'photo' && pieceKind(piece.version) === '2d';
  const setting = readSetting(piece.version.htmlCode, 'drawing');
  const permitted = !readOnly && canDraw(setting, signedIn, Boolean(drawing?.owner));
  const allowed = permitted && editing;
  useEffect(() => {
    onEditPermission?.(permitted || (!readOnly && Boolean(drawing?.owner && drawing.png)));
  }, [permitted, readOnly, drawing?.owner, drawing?.png, onEditPermission]);
  useEffect(() => {
    if (!editing) {
      stroke.current = null; dragCache.current = null;
      setTool(null); setPanel(false); setPicker(null); setSwatch(null); setRenaming(null);
      setOpacityKey(null); setPreviewBox(null); setSelected([]);
    }
  }, [editing]);
  const endpoint = code ? '/api/pieces/' + encodeURIComponent(piece.slug) + '/surface' : '/api/photo/pieces/' + encodeURIComponent(piece.slug) + '/drawing';
  useEffect(() => {
    let live = true;
    setDrawing(null); setLoaded(false); setMessage(''); announced.current = false;
    void (async () => {
      const token = signedIn ? await getToken?.() : null;
      const response = await apiFetch(endpoint, token ?? undefined);
      if (!response.ok) throw new Error('load');
      const value = await response.json() as Drawing;
      if (live) {
        if (code) {
          const result = value as unknown as {surface: import('../../../core/pieceSurface.js').PublicSurface | null; revision: number};
          const record = result.surface?.record ?? emptySurface();
          setDrawing({ ...record, owner: artistRef.current, canSave: artistRef.current, revision: result.revision, png: result.surface?.png ?? null, base: null });
        } else setDrawing(value);
      }
    })().catch(() => { if (live) setMessage('Could not load the saved drawing. Reload to try again.'); });
    return () => { live = false; };
  }, [endpoint, piece.version.htmlCode, signedIn, userId]);

  useEffect(() => {
    if (code) setDrawing(d => d && d.owner !== artist ? { ...d, owner: artist, canSave: artist } : d);
  }, [code, artist]);

  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const surface = host.current;
    function captureNotice() { noticeVersion.current++; setMessage(''); }
    surface?.addEventListener('photo:capture-notice', captureNotice);
    return () => surface?.removeEventListener('photo:capture-notice', captureNotice);
  }, []);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stroke = useRef<{ id: number; start: DrawingPoint; mark?: Draft; ids?: number[]; hit?: number; box?: BaseTransform; corner?: number; centre?: boolean } | null>(null);
  const [photo, setPhoto] = useState<{ width: number; height: number } | null>(null);
  const [rect, setRect] = useState<ReturnType<typeof containRect> | null>(null);
  const [tool, setTool] = useState<Tool | null>(null);
  const [colour, setColour] = useState('#000000');
  const [sizes, setSizes] = useState({ Pencil: 2, Paint: 22, Line: 2, Rectangle: 2, Circle: 2 });
  const hasStrokes = history.marks.length > 0;
  const [picker, setPicker] = useState<'colour' | 'background' | null>(null);
  const colourStart = useRef<DrawingSession | null>(null);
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

  const localKey = code ? 'augmentrart:surface:visitor:' + piece.slug : 'augmentrart:photo-drawing:' + piece.slug + ':' + (file ?? '');
  const canSave = signedIn && Boolean(drawing?.owner && drawing.canSave);
  useEffect(() => {
    setBackground('#ffffff'); setOpacity(code ? 0 : 100); setLocal(false); setDirty(false); baseline.current = '';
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
    if (code) setPhoto(SURFACE_CANVAS);
    else if (file) {
      const image = new Image();
      image.onload = () => { if (active && image.naturalWidth && image.naturalHeight)
        setPhoto({ width: image.naturalWidth, height: image.naturalHeight }); };
      image.src = file;
    }
    return () => { active = false; };
  }, [file, code]);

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
    return { baseRemoved: Boolean(!s.basePresent && s.marks.some(m => m.kind === 'picture')), folders: s.folders, layerOrder: s.layerOrder, baseFolderId: s.baseFolderId, baseOpacity: s.baseOpacity, rootOrder: s.rootOrder, baseTransform: s.baseTransform, marks: s.marks, baseErase: s.baseErase, baseHidden: s.baseHidden, background: { colour: background, opacity } };
  }
  function signature(s = drawingSession.current, bg = { colour: background, opacity }) {
    return JSON.stringify({ ...data(s), background: bg, basePresent: s.basePresent });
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
      if (moving) paintLayers(ctx, [moving], null, [], false, layer, undefined, base.current);
      ctx.drawImage(cache.above, 0, 0);
    } else paintStack(ctx, session, base.current, layer);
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
      if (value && (!drawing.owner || useLocalDrawing(signedIn, drawing.revision))) {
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
    const baseImage = code ? null : stored ? stored.base : drawing.base === undefined ? (drawing.revision && drawing.png && !drawing.marks?.length ? drawing.png : null) : drawing.base;
    if ((baseImage && !validPngSize(baseImage)) || (drawing.png && !validPngSize(drawing.png)) ||
        !validDrawingData(record)) {
      setMessage('Could not load the saved drawing. Reload to try again.');
      return () => { live = false; };
    }
    serverBase.current = !stored && Boolean(baseImage);
    promoted.current = Boolean(stored && canSave);
    const session = { ...createSession(record.marks ?? [], Boolean(baseImage) && !record.baseRemoved, record.baseErase ?? [], record.baseHidden ?? false), baseTransform: record.baseTransform, folders: record.folders, layerOrder: record.layerOrder, baseFolderId: record.baseFolderId, baseOpacity: record.baseOpacity, rootOrder: record.rootOrder };
    update(session); setBackground(record.background?.colour ?? '#ffffff'); setOpacity(record.background?.opacity ?? (code ? 0 : 100));
    const ready = () => {
      if (!live) return;
      render(session);
      if (stored) setMessage('Saved on this device only.');
      baseline.current = signature(session, record.background ?? defaultBackground);
      setDirty(Boolean(stored && canSave)); setLoaded(true);
    };
    if (!baseImage) { ready(); return () => { live = false; }; }
    const image = new Image();
    image.onload = () => {
      if (!live) return;
      const layer = document.createElement('canvas');
      layer.width = target.width; layer.height = target.height;
      layer.getContext('2d')!.drawImage(image, 0, 0, layer.width, layer.height);
      base.current = layer;
      const rgba = layer.getContext('2d')!.getImageData(0, 0, layer.width, layer.height).data;
      let left = layer.width, top = layer.height, right = -1, bottom = -1;
      for (let y = 0; y < layer.height; y++) for (let x = 0; x < layer.width; x++) {
        if (rgba[(y * layer.width + x) * 4 + 3]) {
          left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x); bottom = Math.max(bottom, y);
        }
      }
      if (right >= left) {
        const withInk = { ...session, baseInk: { x: left, y: top, width: right - left + 1, height: bottom - top + 1 } };
        update(withInk); render(withInk);
      }
      ready();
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
    if (!editing || !allowed || !canvas.current || !drawing || !loaded || busy) return;
    const notice = ++noticeVersion.current;
    host.current?.dispatchEvent(new Event('photo:drawing-notice', { bubbles: true }));
    const report = (text: string) => { if (notice === noticeVersion.current) setMessage(text); };
    setBusy(true); setMessage('');
    try {
      const record = data();
      if (!validDrawingData(record)) { report('Drawing limit reached.'); return; }
      const flat = canvas.current.toDataURL('image/png').split(',')[1]!;
      if (!validPngSize(flat)) { report('Drawing limit reached.'); return; }
      const baseImage = (drawingSession.current.basePresent || record.marks.some(m => m.kind === 'picture')) && base.current ? base.current.toDataURL('image/png').split(',')[1]! : null;
      if (baseImage && !validPngSize(baseImage)) { report('Drawing limit reached.'); return; }
      if (!canSave) {
        localStorage.setItem(localKey, JSON.stringify({ version: 1, ...record, base: baseImage, png: flat }));
        baseline.current = signature(); setLocal(true); setDirty(false);
        report('Saved on this device only.'); return;
      }
      const token = await getToken();
      let body: unknown = { ...record, png: flat, base: baseImage ? (serverBase.current ? 'keep' : baseImage) : 'none' };
      if (code) {
        const frame = host.current?.querySelector('iframe');
        if (!frame) throw new Error('frame');
        const thumbnail = await captureSurfaceThumbnail(frame, canvas.current, { colour: background, opacity });
        const surface = { version: 1 as const, canvas: SURFACE_CANVAS, marks: record.marks, folders: record.folders,
          layerOrder: record.layerOrder, rootOrder: record.rootOrder, background: record.background, baseErase: [], baseHidden: false };
        if (!validSurface(surface)) { report('Drawing limit reached.'); return; }
        body = { revision: drawing.revision, record: surface, png: flat, thumbnail };
      }
      const response = await fetch(endpoint, { method: 'POST', headers: {
        'Content-Type': 'application/json', 'X-Drawing-Revision': String(drawing.revision),
        'X-Photo-File-Id': file?.split('/').pop() ?? '',
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      }, body: JSON.stringify(body) });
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
    if (!editing) return;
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
    colourStart.current = null;
    const p = point(event);
    if (tool === 'Cursor') {
      const box = event.currentTarget.getBoundingClientRect();
      event.currentTarget.focus();
      const current = drawingSession.current;
      const tolerance = 6 * event.currentTarget.width / box.width;
      const bounds = selectionBounds(current, selected, event.currentTarget);
      const corners = bounds ? [{ x: bounds.x, y: bounds.y }, { x: bounds.x + bounds.width, y: bounds.y },
        { x: bounds.x + bounds.width, y: bounds.y + bounds.height }, { x: bounds.x, y: bounds.y + bounds.height }] : [];
      const corner = corners.findIndex(c => Math.hypot((c.x - p.x) * box.width / event.currentTarget.width,
        (c.y - p.y) * box.height / event.currentTarget.height) <= 9);
      if (bounds && corner >= 0) {
        stroke.current = { id: event.pointerId, start: p, ids: selected, box: bounds, corner };
        event.currentTarget.setPointerCapture(event.pointerId); return;
      }
      const index = hitMark(current.marks, p, tolerance, indices.length === 1 ? indices[0] : undefined);
      let id = index === null ? null : current.marks[index]!.id;
      if (id === null && current.basePresent && !current.baseHidden && base.current) {
        const b = current.baseTransform ?? { x: 0, y: 0, width: event.currentTarget.width, height: event.currentTarget.height };
        const bx = Math.floor((p.x - b.x) / b.width * base.current.width);
        const by = Math.floor((p.y - b.y) / b.height * base.current.height);
        if (bx >= 0 && by >= 0 && bx < base.current.width && by < base.current.height &&
          base.current.getContext('2d')!.getImageData(bx, by, 1, 1).data[3] &&
          !current.baseErase.some(e => e.points.some(q => Math.hypot(q.x - p.x, q.y - p.y) <= e.width / 2))) id = 0;
      }
      setPreviewBox(null);
      if (id !== null && (event.shiftKey || event.ctrlKey || event.metaKey)) {
        const key = id;
        setSelected(old => old.includes(key) ? old.filter(v => v !== key) : [...old, key]); return;
      }
      if (id === null) {
        const add = event.shiftKey || event.ctrlKey || event.metaKey;
        if (!add) setSelected([]);
        stroke.current = { id: event.pointerId, start: p, ids: [], centre: add };
        event.currentTarget.setPointerCapture(event.pointerId); return;
      }
      const group = selected.includes(id) ? selected : [id];
      if (!selected.includes(id)) setSelected([id]);
      stroke.current = { id: event.pointerId, start: p, ids: group, hit: id };
      if (group.length === 1 && index !== null && !current.layerOrder && !current.folders?.length && current.baseOpacity === undefined && !current.marks.some(m => m.opacity !== undefined)) {
        const target = event.currentTarget;
        const below = document.createElement('canvas'), above = document.createElement('canvas');
        below.width = above.width = target.width; below.height = above.height = target.height;
        const layer = scratch.current ??= document.createElement('canvas');
        if (layer.width !== target.width || layer.height !== target.height) { layer.width = target.width; layer.height = target.height; }
        paintLayers(below.getContext('2d')!, current.marks.slice(0, index), current.basePresent ? base.current : null, current.baseErase, current.baseHidden, layer, current.baseTransform);
        paintLayers(above.getContext('2d')!, current.marks.slice(index + 1), null, [], false, layer);
        dragCache.current = { index, below, above };
      }
    } else {
      setSelected([]);
      const unit = Math.max(event.currentTarget.width, event.currentTarget.height) / 800;
      const kind = tool.toLowerCase() as MarkKind | 'eraser';
      const width = tool in sizes ? sizes[tool as keyof typeof sizes] : kind === 'eraser' ? 28 : 22;
      const mark: Draft = { kind, points: [p], colour, width: width * unit, ...(kind === 'circle' ? { circleBox: true } : {}) };
      stroke.current = { id: event.pointerId, start: p, mark };
      render(drawingSession.current, mark);
    }
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function advance(event: PointerEvent<HTMLCanvasElement>) {
    const active = stroke.current;
    if (!active || active.id !== event.pointerId) return;
    const p = point(event);
    if (active.ids !== undefined) {
      const size = event.currentTarget, current = drawingSession.current;
      if (active.box && active.corner !== undefined) {
        const b = active.box, c = active.corner;
        const ax = c === 0 || c === 3 ? b.x + b.width : b.x;
        const ay = c === 0 || c === 1 ? b.y + b.height : b.y;
        let x = p.x, y = p.y;
        if (event.shiftKey) {
          const scale = Math.max(Math.abs(x - ax) / b.width, Math.abs(y - ay) / b.height);
          x = ax + (c === 0 || c === 3 ? -1 : 1) * b.width * scale;
          y = ay + (c === 0 || c === 1 ? -1 : 1) * b.height * scale;
        }
        const to = { x: Math.min(ax, x), y: Math.min(ay, y), width: Math.abs(x - ax), height: Math.abs(y - ay) };
        const next = transformSelection(current, active.ids, b, to, size);
        render(next); setPreviewBox(selectionBounds(next, active.ids, size));
      } else if (active.hit === undefined) {
        setPreviewBox({ x: Math.min(p.x, active.start.x), y: Math.min(p.y, active.start.y),
          width: Math.abs(p.x - active.start.x), height: Math.abs(p.y - active.start.y) });
      } else {
        const moved = moveSelection(current, active.ids, p.x - active.start.x, p.y - active.start.y, size);
        render(moved); setPreviewBox(selectionBounds(moved, active.ids, size));
      }
    } else if (active.mark) {
      const m = active.mark;
      if (m.kind === 'rectangle' || m.kind === 'circle') {
        let dx = p.x - active.start.x, dy = p.y - active.start.y;
        if (event.shiftKey) {
          const side = Math.max(Math.abs(dx), Math.abs(dy));
          dx = (dx < 0 ? -1 : 1) * side; dy = (dy < 0 ? -1 : 1) * side;
        }
        const a = event.altKey ? { x: active.start.x - dx, y: active.start.y - dy } : active.start;
        m.points = [a, { x: active.start.x + dx, y: active.start.y + dy }];
      } else if (m.kind === 'line') m.points = [active.start, p];
      else appendPoint(m.points, p);
      render(drawingSession.current, m);
    }
  }
  function end(event: PointerEvent<HTMLCanvasElement>) {
    const active = stroke.current;
    if (!active || active.id !== event.pointerId) return;
    if (event.type === 'pointerup') {
      advance(event);
      if (active.ids !== undefined) {
        const p = point(event), dx = p.x - active.start.x, dy = p.y - active.start.y;
        const current = drawingSession.current, size = event.currentTarget;
        if (active.box && active.corner !== undefined) {
          const b = active.box, c = active.corner;
          const ax = c === 0 || c === 3 ? b.x + b.width : b.x;
          const ay = c === 0 || c === 1 ? b.y + b.height : b.y;
          let x = p.x, y = p.y;
          if (event.shiftKey) {
            const scale = Math.max(Math.abs(x - ax) / b.width, Math.abs(y - ay) / b.height);
            x = ax + (c === 0 || c === 3 ? -1 : 1) * b.width * scale;
            y = ay + (c === 0 || c === 1 ? -1 : 1) * b.height * scale;
          }
          update(transformSelection(current, active.ids, b, { x: Math.min(ax, x), y: Math.min(ay, y),
            width: Math.abs(x - ax), height: Math.abs(y - ay) }, size));
        } else if (active.hit === undefined) {
          const box = { x: Math.min(p.x, active.start.x), y: Math.min(p.y, active.start.y),
            width: Math.abs(dx), height: Math.abs(dy) };
          const intersects = (b: BaseTransform) => b.x <= box.x + box.width && b.x + b.width >= box.x &&
            b.y <= box.y + box.height && b.y + b.height >= box.y;
          if (Math.hypot(dx, dy) >= 1) {
            const hits = current.marks.filter(m => !m.hidden && intersects(markBounds(m))).map(m => m.id);
            if (current.basePresent && !current.baseHidden && intersects(selectionBounds(current, [0], size)!)) hits.push(0);
            setSelected(old => active.centre ? [...new Set([...old, ...hits])] : hits);
          }
        } else if (Math.hypot(dx, dy) < 0.5) setSelected([active.hit]);
        else update(moveSelection(current, active.ids, dx, dy, size));
      } else if (active.mark) {
        if (['line', 'rectangle', 'circle'].includes(active.mark.kind) &&
            Math.hypot(active.mark.points.at(-1)!.x - active.start.x, active.mark.points.at(-1)!.y - active.start.y) < 0.5) {
          stroke.current = null; dragCache.current = null; setPreviewBox(null); render(); return;
        }
        const next = active.mark.kind === 'eraser' ? eraseDrawing(drawingSession.current, active.mark) : addMark(drawingSession.current, active.mark);
        if (validDrawingData(data(next))) {
          update(next);
          if (['line', 'rectangle', 'circle'].includes(active.mark.kind)) {
            setTool('Cursor'); setSelected([next.nextId - 1]);
          }
          if (!announced.current && next !== history && active.mark.kind !== 'eraser') {
            announced.current = true;
            setMessage(canSave ? 'Drawings are not saved unless you press Save' : 'Drawings are not saved');
          }
        }
        else setMessage('Drawing limit reached.');
      }
    }
    stroke.current = null; dragCache.current = null; setPreviewBox(null); render();
  }
  function historyStep(direction: 'undo' | 'redo') {
    colourStart.current = null;
    update(direction === 'undo' ? undo(drawingSession.current) : redo(drawingSession.current));
    setSelected([]); setPreviewBox(null);
  }
  useEffect(() => {
    if (!allowed || !loaded || readOnly) return;
    function key(event: globalThis.KeyboardEvent) {
      const target = event.target;
      if (!(event.metaKey || event.ctrlKey) || event.altKey ||
          (target instanceof Element && target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])'))) return;
      const k = event.key.toLowerCase();
      if (!['c','v','z','y','s'].includes(k)) return;
      if (k === 'y' && !event.ctrlKey) return;
      if (k === 'c') {
        if (pixels && selected.length) clipboard.current = copyLayers(drawingSession.current, selected, pixels);
      } else if (k === 'v') {
        if (clipboard.current && !busy) {
          const result = pasteLayers(drawingSession.current, clipboard.current);
          if (validDrawingData(data(result.session))) { update(result.session); setSelected(result.selected); }
        }
      } else if (k === 's') { if (!busy) void save(); }
      else historyStep(k === 'y' || event.shiftKey ? 'redo' : 'undo');
      event.preventDefault(); event.stopPropagation();
    }
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  });
  function finishRename(cancel = false) {
    if (renaming !== null && !cancel) update(renameLayer(drawingSession.current, renaming, renameText));
    setRenaming(null);
  }
  function rowName(id: number | string, name: string, click: (e: import('react').MouseEvent<HTMLButtonElement>) => void) {
    return renaming === id ? <input autoFocus className="photo-layer-name-input" aria-label="Layer name" maxLength={80}
      value={renameText} onFocus={e => e.currentTarget.select()} onChange={e => setRenameText(e.target.value)}
      onBlur={() => finishRename()} onKeyDown={e => {
        e.stopPropagation();
        if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); finishRename(e.key === 'Escape'); }
      }} /> : <button type="button" className="photo-layer-select" onClick={click}
        onDoubleClick={id === 0 ? undefined : () => { setRenameText(name); setRenaming(id); }}>{name}</button>;
  }
  function renameButton(id: number | string, name: string) {
    return id !== 0 && <button type="button" aria-label={'Rename ' + name} onClick={() => { setRenameText(name); setRenaming(id); }}>Rename</button>;
  }
  function nudge(dx: number, dy: number) {
    colourStart.current = null;
    const target = canvas.current;
    if (!target || !selected.length) return;
    const next = moveSelection(drawingSession.current, selected, dx, dy, target);
    if (next !== drawingSession.current) update(next);
  }
  function nudgeKeys(event: KeyboardEvent<HTMLElement>) {
    if ((event.target as HTMLElement).matches('input:not([type="checkbox"]), textarea, select, [contenteditable="true"]')) return;
    if (event.key === 'Delete' && selected.length) {
      event.preventDefault(); event.stopPropagation();
      update(deleteMarks(drawingSession.current, indices, selected.includes(0))); setSelected([]);
      return;
    }
    const direction: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const d = direction[event.key];
    if (!d || !selected.length) return;
    event.preventDefault(); event.stopPropagation();
    const amount = event.shiftKey ? 10 : 1;
    nudge(d[0] * amount, d[1] * amount);
  }
  function changeColour(kind: 'colour' | 'background', value: string) {
    if (kind === 'background') setBackground(value);
    else {
      setColour(value);
      const start = colourStart.current ??= drawingSession.current;
      update(colourSelection(start, selected, value));
    }
  }
  const order = layerOrder(history).reverse();
  function selectRow(id: number | string, event?: { shiftKey: boolean; ctrlKey: boolean; metaKey: boolean }, checkbox = false) {
    setTool('Cursor');
    const members = (key: number | string) => typeof key === 'number' ? [key] : order.filter(v => folderOf(history, v) === key);
    const ids = members(id);
    const rows: (number | string)[] = [];
    const seen = new Set<string>();
    for (const v of order) {
      const folder = folderOf(history, v);
      if (folder) { if (!seen.has(folder)) { rows.push(folder); seen.add(folder); } rows.push(v); }
      else rows.push(v);
    }
    for (const f of history.folders ?? []) if (!seen.has(f.id)) rows.unshift(f.id);
    const a = rows.indexOf(lastRow.current!), b = rows.indexOf(id);
    if (event?.shiftKey && a >= 0 && b >= 0) {
      const range = rows.slice(Math.min(a, b), Math.max(a, b) + 1).flatMap(members);
      setSelected([...new Set(range)]);
    } else if (checkbox || event?.ctrlKey || event?.metaKey) {
      setSelected(old => ids.every(v => old.includes(v)) ? old.filter(v => !ids.includes(v)) : [...new Set([...old, ...ids])]);
    } else setSelected(ids);
    lastRow.current = id;
  }
  function opacityControl(key: number | string, name: string) {
    return <div className="photo-layer-opacity">
      <button type="button" aria-label={'Layer opacity ' + name} title={'Layer opacity ' + name}
        aria-expanded={opacityKey === key} onClick={() => {
          finishOpacity(); setOpacityKey(opacityKey === key ? null : key);
        }}><ToolIcon name="Opacity" /></button>
      {opacityKey === key && <div className="photo-colour-picker photo-opacity-picker"
        onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) { finishOpacity(); setOpacityKey(null); } }}>
        <label>Opacity <input type="range" min="0" max="100" step="1" aria-label={'Layer opacity value ' + name}
          value={layerOpacity(history, key)}
          onChange={e => {
            const start = opacityStart.current ??= drawingSession.current;
            update(setLayerOpacity(start, key, Number(e.target.value), false));
          }} onPointerUp={finishOpacity} onKeyUp={finishOpacity} />
          <output>{layerOpacity(history, key)}%</output></label>
        <button type="button" aria-label="Close layer opacity" onClick={() => { finishOpacity(); setOpacityKey(null); }}>×</button>
      </div>}
    </div>;
  }
  function rowDrag(id: number | string) {
    return {
      onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
        suppressRowClick.current = false;
        if ((e.target as HTMLElement).closest('input,button:not(.photo-layer-select)') || e.button !== 0) return;
        rowPointer.current = { id, x: e.clientX, y: e.clientY, moved: false };
        ((e.target as HTMLElement).closest('button') ?? e.currentTarget).setPointerCapture(e.pointerId);
      },
      onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
        const p = rowPointer.current;
        if (p && p.id === id && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 5) { p.moved = true; draggedRow.current = id; }
      },
      onPointerUp: (e: PointerEvent<HTMLDivElement>) => {
        const p = rowPointer.current;
        if (p?.moved) {
          suppressRowClick.current = true;
          const target = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-layer-id],[data-folder-id],[data-layer-root]');
          const bounds = target?.getBoundingClientRect();
          const before = bounds ? e.clientY < bounds.top + bounds.height / 2 : true;
          const anchor = target?.dataset.folderId ?? (target?.dataset.layerId !== undefined ? Number(target.dataset.layerId) : undefined);
          const current = drawingSession.current;
          if (typeof id === 'string') {
            if (anchor !== undefined) {
              const rootAnchor = typeof anchor === 'number' ? folderOf(current, anchor) ?? anchor : anchor;
              update(moveRoot(current, id, rootAnchor, before));
            }
          } else if (typeof anchor === 'string') {
            const top = layerOrder(current).reverse().find(v => folderOf(current, v) === anchor && v !== id);
            update(placeLayer(current, id, anchor, top, true));
          } else if (typeof anchor === 'number') {
            update(placeLayer(current, id, folderOf(current, anchor), anchor, before));
          } else if (target?.hasAttribute('data-layer-root')) update(placeLayer(current, id));
        }
        rowPointer.current = null; draggedRow.current = null;
      },
      onClickCapture: (e: import('react').MouseEvent<HTMLDivElement>) => {
        if (suppressRowClick.current) { suppressRowClick.current = false; e.preventDefault(); e.stopPropagation(); }
      },
      onPointerCancel: () => { rowPointer.current = null; draggedRow.current = null; },
      onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => {
        if (!(e.target as HTMLElement).matches('.photo-layer-select')) return;
        const delta = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowDown' || e.key === 'ArrowRight' ? -1 : 0;
        if (!delta) return;
        e.preventDefault(); e.stopPropagation();
        const current = drawingSession.current;
        if (typeof id === 'number') update(stepLayer(current, id, delta as 1 | -1));
        else {
          const rows = rootRows(current), anchor = rows[rows.indexOf(id) - delta];
          if (anchor !== undefined) update(moveRoot(current, id, anchor, delta > 0));
        }
      }
    };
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
  return <div data-code-surface={code ? 'true' : undefined} className={`photo-drawing-frame${fullscreen ? ' photo-drawing-frame--fullscreen' : ''}`} ref={node => {
    host.current = node;
    if (typeof surfaceRef === 'function') surfaceRef(node);
    else if (surfaceRef) surfaceRef.current = node;
  }}>
    {children}
    <div className="photo-background" data-photo-background={background} data-photo-opacity={opacity} aria-hidden="true">
      {rect && (code ? <div style={{ ...rect, backgroundColor: background, opacity: opacity / 100 }} /> : <div style={{ ...rect, boxShadow: '0 0 0 100vmax ' + background + Math.round(opacity * 255 / 100).toString(16).padStart(2, '0') + ', 0 0 0 100vmax #080710' }} />)}
    </div>
    {pixels && rect && <canvas ref={canvas} title="Copy Ctrl/Cmd+C, paste Ctrl/Cmd+V, undo Ctrl/Cmd+Z, redo Ctrl/Cmd+Shift+Z or Ctrl+Y, save Ctrl/Cmd+S" width={pixels.width} height={pixels.height}
      className="photo-drawing-canvas" tabIndex={allowed && loaded ? 0 : -1} aria-label={code ? 'Surface drawing' : 'Photo drawing'}
      onKeyDown={nudgeKeys}
      style={{ ...rect, pointerEvents: allowed && loaded && tool ? 'auto' : 'none', touchAction: allowed && tool ? 'none' : 'auto' }}
      onPointerDown={down} onPointerMove={advance} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} />}
    {pixels && rect && tool === 'Cursor' && (() => {
      const b = previewBox ?? selectionBounds(history, selected, pixels);
      if (!b) return null;
      return <svg className="photo-drawing-selection" aria-hidden="true" style={{ ...rect }}
        viewBox={`0 0 ${pixels.width} ${pixels.height}`} preserveAspectRatio="none">
        <rect x={b.x} y={b.y} width={b.width} height={b.height} />
        {selected.length > 0 && [[b.x, b.y], [b.x + b.width, b.y], [b.x + b.width, b.y + b.height], [b.x, b.y + b.height]]
          .map(([x, y], i) => <circle key={i} cx={x} cy={y} r={pixels.width / Math.max(rect.width, 1) * 4} />)}
      </svg>;
    })()}
    {!readOnly && editing && (file || code) && (allowed || (drawing?.owner && drawing.png)) && <div className="photo-drawing" aria-label="Drawing tools">
      <div className="photo-drawing-tools">
      {allowed && <>
      {tool && tool in sizes && <label className="photo-tool-size">{tool} size
        <input type="range" aria-label={tool + ' size'} min={1} max={40} value={sizes[tool as keyof typeof sizes]}
          onChange={e => setSizes(old => ({ ...old, [tool]: Number(e.target.value) }))} />
      </label>}
      <div role="group" aria-label="Drawing tool" onKeyDown={arrows}>
        {tools.map(t => <button key={t} type="button" aria-label={t} title={t} aria-pressed={tool === t}
          onClick={() => { stroke.current = null; dragCache.current = null; setSelected([]); setTool(tool === t ? null : t); }}><ToolIcon name={t} /></button>)}
      </div>
      {(['colour', 'background'] as const).map(kind => <div className="photo-colour" key={kind}>
        <button type="button" aria-label={kind === 'colour' ? 'Colour' : 'Background colour'}
          title={kind === 'colour' ? 'Colour' : 'Background colour'} aria-expanded={picker === kind}
          onClick={() => { colourStart.current = null; setPicker(picker === kind ? null : kind); }}>
          {kind === 'colour' ? <span className="photo-colour-swatch" style={{ backgroundColor: colour }} /> : <ToolIcon name="Background colour" />}
        </button>
        {picker === kind && <div className="photo-colour-picker">
          <input type="color" aria-label={kind === 'colour' ? 'Drawing colour' : 'Background colour value'}
            value={kind === 'colour' ? colour : background} onChange={e => changeColour(kind, e.target.value)} />
          <input type="text" aria-label="Hex colour" key={kind === 'colour' ? colour : background}
            defaultValue={kind === 'colour' ? colour : background}
            onBlur={e => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) changeColour(kind, e.target.value); }} />
          {kind === 'background' && <label>Opacity
            <input type="range" aria-label="Background opacity" min="0" max="100" value={opacity}
              onChange={e => setOpacity(Number(e.target.value))} />
          </label>}
          <button type="button" aria-label="Close colour picker" onClick={() => { colourStart.current = null; setPicker(null); }}>×</button>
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
        <strong>Move</strong>
        {([['Left', -1, 0], ['Right', 1, 0], ['Up', 0, -1], ['Down', 0, 1]] as const).map(([name, x, y]) =>
          <button key={name} type="button" aria-label={'Move ' + name.toLowerCase()} title={'Move ' + name.toLowerCase()} disabled={!selected.length}
            onClick={() => nudge(x, y)}>{({ Left: '←', Right: '→', Up: '↑', Down: '↓' })[name]}</button>)}
        <button type="button" aria-label="New folder" title="New folder" onClick={() => update(addFolder(drawingSession.current))}><ToolIcon name="Folder" /></button>
      </div>
      <div className="photo-layer-list">
      {(() => {
        const folders = history.folders ?? [];
        const names = (id: number) => {
          const m = history.marks.find(v => v.id === id);
          return m ? m.name ?? (m.kind[0]!.toUpperCase() + m.kind.slice(1) + ' ' + id) : 'Earlier drawing';
        };
        const row = (id: number) => {
          const m = history.marks.find(v => v.id === id), name = names(id);
          const hidden = id === 0 ? history.baseHidden : Boolean(m?.hidden);
          return <div className="photo-layer-row" key={id} data-layer-id={id}
            {...rowDrag(id)}>
            <input type="checkbox" aria-label={'Select ' + name} checked={selected.includes(id)}
              onChange={() => selectRow(id, undefined, true)} />
            {rowName(id, name, e => selectRow(id, e))}
            {renameButton(id, name)}
            {m && <div className="photo-layer-colour">
              <button type="button" className="photo-layer-colour-button" aria-label={'Colour ' + name} title={'Colour ' + name}
                onClick={() => { colourStart.current = null; setSwatch(swatch === id ? null : id); }}>
                <span className="photo-layer-chip" style={{ background: m.colour }} /></button>
              {swatch === id && <div className="photo-colour-picker">
                <input type="color" aria-label={'Colour value ' + name} value={m.colour} onChange={e => {
                  const start = colourStart.current ??= drawingSession.current;
                  update(colourSelection(start, [id], e.target.value));
                }} />
                <button type="button" aria-label="Close layer colour picker" onClick={() => { colourStart.current = null; setSwatch(null); }}>×</button>
              </div>}
            </div>}
            <button type="button" aria-label={(hidden ? 'Show layer' : 'Hide layer')} title={(hidden ? 'Show ' : 'Hide ') + name}
              onClick={() => {
                update(id === 0 ? hideBase(drawingSession.current) : hideMark(drawingSession.current, history.marks.findIndex(v => v.id === id)));
                setSelected(old => old.filter(v => v !== id));
              }}><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />
                {hidden && <path d="M3 3l18 18" />}</svg></button>
            {opacityControl(id, name)}
            <button type="button" aria-label={'Delete layer ' + name} onClick={() => {
              update(deleteMarks(drawingSession.current, id === 0 ? [] : [history.marks.findIndex(v => v.id === id)], id === 0));
              setSelected(old => old.filter(v => v !== id));
            }}><ToolIcon name="Trash" /></button>
          </div>;
        };
        const folderRow = (id: string) => {
          const folder = folders.find(f => f.id === id)!;
          const members = order.filter(v => folderOf(history, v) === id);
          return <div key={id}>
            <div className="photo-layer-row photo-folder-row" data-folder-id={id} {...rowDrag(id)}>
              <input type="checkbox" aria-label={'Select ' + folder.name}
                checked={members.length > 0 && members.every(v => selected.includes(v))}
                onChange={() => selectRow(id, undefined, true)} />
              {rowName(id, folder.name, e => selectRow(id, e))}
              {renameButton(id, folder.name)}
              {opacityControl(id, folder.name)}
              <button type="button" aria-label={'Delete layer ' + folder.name} onClick={() => update(deleteFolder(drawingSession.current, id))}><ToolIcon name="Trash" /></button>
            </div>
            <div className="photo-folder-members">{members.map(row)}</div>
          </div>;
        };
        return <>{rootRows(history).map(key => typeof key === 'string' ? folderRow(key) : row(key))}</>;
      })()}
      <div className="photo-layer-root" data-layer-root>Drop here to move to top level</div>
      </div>
    </section>}
    {!readOnly && fullscreen && <button className="photo-fullscreen-exit" type="button" aria-label="Exit fullscreen"
      onClick={exitFullscreen}><ToolIcon name="Exit fullscreen" /></button>}
    {!readOnly && <div className="photo-drawing-status">
      {allowed && tool && <p className="photo-drawing-banner">{tool}</p>}
      {local && <p>{permitted ? 'Your changes are local to this browser.' : 'Your local changes are read-only under the current drawing setting.'}</p>}
      <p role="status" aria-live="polite">{message}</p>
    </div>}
  </div>;
}
