export type Point = { x: number; y: number };
export type MarkKind = 'pencil' | 'paint' | 'line' | 'rectangle' | 'circle' | 'picture';
export type Erase = { points: Point[]; width: number };
export type Mark = { id: number; kind: MarkKind; points: Point[]; colour: string; width: number; hidden: boolean; erase: Erase[]; circleBox?: boolean; folderId?: string; opacity?: number; name?: string };
export type Background = { colour: string; opacity: number };
export const defaultBackground: Background = { colour: '#ffffff', opacity: 100 };
export type BaseTransform = { x: number; y: number; width: number; height: number };
export type Folder = { id: string; name: string; opacity?: number };
export type LayerLayout = { baseRemoved?: boolean; folders?: Folder[]; layerOrder?: number[]; baseFolderId?: string; baseOpacity?: number; rootOrder?: (number | string)[] };
export type DrawingData = LayerLayout & { baseTransform?: BaseTransform; marks: Mark[]; baseErase: Erase[]; baseHidden: boolean; background: Background };
export type LayerState = LayerLayout & { baseTransform?: BaseTransform; marks: Mark[]; baseErase: Erase[]; baseHidden: boolean; basePresent: boolean };
export type DrawingSession = LayerState & { baseInk?: BaseTransform; past: LayerState[]; future: LayerState[]; nextId: number };
export type MarkInput = Pick<Mark, 'kind' | 'points' | 'colour' | 'width' | 'circleBox'>;
export type Size = { width: number; height: number };

export function createSession(marks: Mark[] = [], basePresent = false, baseErase: Erase[] = [], baseHidden = false): DrawingSession {
  return { marks, basePresent, baseErase, baseHidden, past: [], future: [], nextId: Math.max(0, ...marks.map(m => m.id)) + 1 };
}
function snapshot(s: DrawingSession): LayerState {
  return { baseRemoved: s.baseRemoved, folders: s.folders, layerOrder: s.layerOrder, baseFolderId: s.baseFolderId, baseOpacity: s.baseOpacity, rootOrder: s.rootOrder, baseTransform: s.baseTransform, marks: s.marks, basePresent: s.basePresent, baseErase: s.baseErase, baseHidden: s.baseHidden };
}
function commit(s: DrawingSession, layers: LayerState): DrawingSession {
  return { ...s, ...layers, past: [...s.past, snapshot(s)], future: [] };
}
export function addMark(s: DrawingSession, mark: MarkInput) {
  const next = { ...mark, id: s.nextId, hidden: false, erase: [] };
  return { ...commit(s, { ...snapshot(s), marks: [...s.marks, next], rootOrder: s.rootOrder ? [next.id, ...s.rootOrder] : undefined, layerOrder: s.layerOrder ? [...layerOrder(s), next.id] : undefined }), nextId: s.nextId + 1 };
}
export function markBounds(m: MarkInput) {
  const a = m.points[0]!, b = m.points.at(-1)!;
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  for (const p of m.points) {
    left = Math.min(left, p.x); right = Math.max(right, p.x);
    top = Math.min(top, p.y); bottom = Math.max(bottom, p.y);
  }
  if (m.kind === 'circle' && !(m as Mark).circleBox) {
    const r = Math.hypot(b.x - a.x, b.y - a.y);
    left = a.x - r; right = a.x + r; top = a.y - r; bottom = a.y + r;
  }
  const pad = m.width / 2;
  return { x: left - pad, y: top - pad, width: right - left + 2 * pad, height: bottom - top + 2 * pad };
}
function distance(p: Point, a: Point, b: Point) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const t = dx || dy ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy))) : 0;
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}
function strokeAt(e: Erase, p: Point) {
  const a = e.points[0];
  if (!a) return false;
  if (distance(p, a, a) <= e.width / 2) return true;
  for (let i = 1; i < e.points.length; i++)
    if (distance(p, e.points[i - 1]!, e.points[i]!) <= e.width / 2) return true;
  return false;
}
function inkAt(m: MarkInput, p: Point, tolerance: number) {
  const a = m.points[0]!, b = m.points.at(-1)!, limit = tolerance + m.width / 2;
  if (m.kind === 'picture') return p.x >= Math.min(a.x,b.x)-tolerance && p.x <= Math.max(a.x,b.x)+tolerance && p.y >= Math.min(a.y,b.y)-tolerance && p.y <= Math.max(a.y,b.y)+tolerance;
  if (m.kind === 'circle' && (m as Mark).circleBox) {
    const rx = Math.abs(b.x - a.x) / 2, ry = Math.abs(b.y - a.y) / 2;
    if (!rx || !ry) return false;
    const r = Math.hypot((p.x - (a.x + b.x) / 2) / rx, (p.y - (a.y + b.y) / 2) / ry);
    return Math.abs(r - 1) * Math.min(rx, ry) <= limit;
  }
  if (m.kind === 'circle') return Math.abs(Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(b.x - a.x, b.y - a.y)) <= limit;
  const points = m.kind === 'rectangle' ? [a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }, a] : m.points;
  if (distance(p, a, a) <= limit) return true;
  for (let i = 1; i < points.length; i++) if (distance(p, points[i - 1]!, points[i]!) <= limit) return true;
  return false;
}
export function hitMark(marks: Mark[], p: Point, tolerance: number, selected?: number): number | null {
  function boundsHit(m: Mark) {
    if (m.hidden || m.erase.some(e => strokeAt(e, p))) return false;
    const b = markBounds(m);
    return p.x >= b.x - tolerance && p.x <= b.x + b.width + tolerance &&
      p.y >= b.y - tolerance && p.y <= b.y + b.height + tolerance;
  }
  if (selected !== undefined && marks[selected] && boundsHit(marks[selected]!)) {
    for (let i = marks.length - 1; i > selected; i--) {
      const m = marks[i]!;
      if (boundsHit(m) && inkAt(m, p, tolerance)) return i;
    }
    return selected;
  }
  for (let i = marks.length - 1; i >= 0; i--) if (boundsHit(marks[i]!)) return i;
  return null;
}
function axisRange(start: number, length: number, size: number): [number, number] {
  if (length > size) return [-start - length / 2, size - start - length / 2];
  return [Math.min(0, -start), Math.max(0, size - start - length)];
}
export function clampMove(marks: Mark[], indices: number[], dx: number, dy: number, size: Size) {
  let minX = -Infinity, maxX = Infinity, minY = -Infinity, maxY = Infinity;
  for (const i of indices) {
    const m = marks[i]; if (!m) continue;
    const b = markBounds(m);
    const x = axisRange(b.x, b.width, size.width), y = axisRange(b.y, b.height, size.height);
    minX = Math.max(minX, x[0]); maxX = Math.min(maxX, x[1]);
    minY = Math.max(minY, y[0]); maxY = Math.min(maxY, y[1]);
  }
  return { x: minX <= maxX ? Math.max(minX, Math.min(maxX, dx)) : 0,
    y: minY <= maxY ? Math.max(minY, Math.min(maxY, dy)) : 0 };
}
export function moveGroup(s: DrawingSession, indices: number[], dx: number, dy: number, size: Size) {
  const d = clampMove(s.marks, indices, dx, dy, size);
  if (!d.x && !d.y) return s;
  return commit(s, { ...snapshot(s), marks: s.marks.map((m, i) => indices.includes(i) ?
    { ...m, points: m.points.map(p => ({ x: p.x + d.x, y: p.y + d.y })),
      erase: m.erase.map(e => ({ ...e, points: e.points.map(p => ({ x: p.x + d.x, y: p.y + d.y })) })) } : m) });
}
export function moveMark(s: DrawingSession, index: number, dx: number, dy: number, size: Size = { width: Infinity, height: Infinity }) {
  return moveGroup(s, [index], dx, dy, size);
}
export function eraseDrawing(s: DrawingSession, erase: Erase) {
  let changed = false;
  const touches = (m: Mark) => erase.points.some(p => inkAt(m, p, erase.width / 2));
  const marks = s.marks.map(m => {
    if (m.hidden || !touches(m)) return m;
    changed = true; return { ...m, erase: [...m.erase, erase] };
  });
  const base = s.basePresent && !s.baseHidden;
  if (!changed && !base) return s;
  return commit(s, { ...snapshot(s), marks, baseErase: base ? [...s.baseErase, erase] : s.baseErase });
}
export function deleteMarks(s: DrawingSession, indices: number[], base = false) {
  return commit(s, { ...snapshot(s), marks: s.marks.filter((_, i) => !indices.includes(i)),
    layerOrder: s.layerOrder?.filter(id => id === 0 ? !base : !indices.some(i => s.marks[i]?.id === id)), baseFolderId: base ? undefined : s.baseFolderId,
    rootOrder: s.rootOrder?.filter(id => id !== 0 || !base).filter(id => typeof id === 'string' || !indices.some(i => s.marks[i]?.id === id)),
    baseOpacity: base ? undefined : s.baseOpacity, baseTransform: base ? undefined : s.baseTransform, basePresent: base ? false : s.basePresent, baseErase: base ? [] : s.baseErase });
}
export function hideMark(s: DrawingSession, index: number) {
  return commit(s, { ...snapshot(s), marks: s.marks.map((m, i) => i === index ? { ...m, hidden: !m.hidden } : m) });
}
export function hideBase(s: DrawingSession) { return commit(s, { ...snapshot(s), baseHidden: !s.baseHidden }); }
export function reorderMark(s: DrawingSession, from: number, to: number) {
  if (!s.marks[from] || to < 0 || to >= s.marks.length || from === to) return s;
  const marks = [...s.marks]; const [m] = marks.splice(from, 1); marks.splice(to, 0, m!);
  return commit(s, { ...snapshot(s), marks });
}
export function clearMarks(s: DrawingSession) {
  return s.marks.length || s.basePresent || s.folders?.length ? commit(s, { marks: [], basePresent: false, baseErase: [], baseHidden: false, folders: s.folders ? [] : undefined, layerOrder: s.layerOrder ? [] : undefined, baseFolderId: undefined, baseTransform: undefined, baseOpacity: undefined, rootOrder: undefined }) : s;
}
export function undo(s: DrawingSession): DrawingSession {
  const layers = s.past.at(-1);
  return layers ? { ...s, ...layers, past: s.past.slice(0, -1), future: [snapshot(s), ...s.future] } : s;
}
export function redo(s: DrawingSession): DrawingSession {
  const layers = s.future[0];
  return layers ? { ...s, ...layers, past: [...s.past, snapshot(s)], future: s.future.slice(1) } : s;
}

export const drawingLimits = { marks: 500, strokePoints: 5000, points: 20000, jsonBytes: 512 * 1024 };
export function validDrawingData(value: unknown): value is DrawingData {
  if (!value || typeof value !== 'object') return false;
  const d = value as DrawingData;
  if (d.baseRemoved !== undefined && typeof d.baseRemoved !== 'boolean') return false;
  if (d.baseTransform && (!Number.isFinite(d.baseTransform.x) || !Number.isFinite(d.baseTransform.y) ||
      !Number.isFinite(d.baseTransform.width) || !Number.isFinite(d.baseTransform.height) ||
      d.baseTransform.width <= 0 || d.baseTransform.height <= 0 ||
      Object.values(d.baseTransform).some(v => Math.abs(v) > 10000))) return false;
  if (!Array.isArray(d.marks) || d.marks.length > drawingLimits.marks || !Array.isArray(d.baseErase) ||
      typeof d.baseHidden !== 'boolean' || !d.background || !/^#[0-9a-f]{6}$/i.test(d.background.colour) ||
      !Number.isInteger(d.background.opacity) || d.background.opacity < 0 || d.background.opacity > 100) return false;
  if (d.folders !== undefined && (!Array.isArray(d.folders) || d.folders.length > 500 ||
      d.folders.some(f => !f || typeof f.id !== 'string' || !/^folder-[1-9]\d{0,5}$/.test(f.id) ||
        typeof f.name !== 'string' || !f.name.trim().length || f.name.length > 80) ||
      new Set(d.folders.map(f => f.id)).size !== d.folders.length)) return false;
  const validOpacity = (n: unknown) => n === undefined || (Number.isInteger(n) && Number(n) >= 0 && Number(n) <= 100);
  if (!validOpacity(d.baseOpacity) || d.folders?.some(f => !validOpacity(f.opacity)) ||
      d.marks.some(m => !validOpacity(m?.opacity))) return false;
  if (d.rootOrder !== undefined && (!Array.isArray(d.rootOrder) ||
      new Set(d.rootOrder).size !== d.rootOrder.length || d.rootOrder.some(v =>
        typeof v === 'string' ? !d.folders?.some(f => f.id === v) :
          !Number.isSafeInteger(v) || (v !== 0 && !d.marks.some(m => m.id === v))))) return false;
  const folderIds = new Set(d.folders?.map(f => f.id));
  if (d.baseFolderId !== undefined && !folderIds.has(d.baseFolderId)) return false;
  if (d.marks.some(m => m?.folderId !== undefined && !folderIds.has(m.folderId))) return false;
  if (d.layerOrder !== undefined && (!Array.isArray(d.layerOrder) ||
      new Set(d.layerOrder).size !== d.layerOrder.length ||
      d.layerOrder.some(id => !Number.isSafeInteger(id) || id < 0 || (id !== 0 && !d.marks.some(m => m.id === id))) ||
      d.marks.some(m => !d.layerOrder!.includes(m.id)))) return false;
  let count = 0;
  const stroke = (s: Erase) => {
    if (!s || !Number.isFinite(s.width) || s.width <= 0 || s.width > 3200 ||
        !Array.isArray(s.points) || !s.points.length || s.points.length > drawingLimits.strokePoints) return false;
    count += s.points.length;
    return count <= drawingLimits.points && s.points.every(p => p && Number.isFinite(p.x) && Number.isFinite(p.y) &&
      Math.abs(p.x) <= 10000 && Math.abs(p.y) <= 10000);
  };
  const ids = new Set<number>();
  for (const m of d.marks) {
    if (!m || !Number.isSafeInteger(m.id) || m.id < 1 || ids.has(m.id) ||
        !['pencil','paint','line','rectangle','circle','picture'].includes(m.kind) ||
        (m.name !== undefined && (typeof m.name !== 'string' || !m.name.trim() || m.name.length > 80)) || !/^#[0-9a-f]{6}$/i.test(m.colour) || typeof m.hidden !== 'boolean' || !stroke(m) ||
        !Array.isArray(m.erase) || !m.erase.every(stroke)) return false;
    ids.add(m.id);
  }
  if (!d.baseErase.every(stroke)) return false;
  return new TextEncoder().encode(JSON.stringify({ baseRemoved: d.baseRemoved, baseOpacity: d.baseOpacity, rootOrder: d.rootOrder, folders: d.folders, layerOrder: d.layerOrder, baseFolderId: d.baseFolderId, baseTransform: d.baseTransform, marks: d.marks, baseErase: d.baseErase, baseHidden: d.baseHidden, background: d.background })).length <= drawingLimits.jsonBytes;
}
export function appendPoint(points: Point[], p: Point) {
  const last = points.at(-1);
  if (!last || Math.hypot(last.x - p.x, last.y - p.y) >= 2) {
    if (points.length < drawingLimits.strokePoints) points.push({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 });
  }
}

export function useLocalDrawing(signedIn: boolean, revision: number) {
  return !signedIn || revision === 0;
}

export function validPngSize(base64: unknown): base64 is string {
  if (typeof base64 !== 'string' || !base64.length || base64.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) return false;
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return base64.length / 4 * 3 - padding <= 2 * 1024 * 1024;
}

export function selectionBounds(s: LayerState & { baseInk?: BaseTransform }, ids: number[], size: Size): BaseTransform | null {
  const boxes = s.marks.filter(m => ids.includes(m.id) && !m.hidden).map(markBounds);
  if (ids.includes(0) && s.basePresent && !s.baseHidden)
    {
      const image = s.baseTransform ?? { x: 0, y: 0, width: size.width, height: size.height };
      const ink = s.baseInk ?? { x: 0, y: 0, width: size.width, height: size.height };
      boxes.push({ x: image.x + ink.x * image.width / size.width, y: image.y + ink.y * image.height / size.height,
        width: ink.width * image.width / size.width, height: ink.height * image.height / size.height });
    }
  if (!boxes.length) return null;
  const x = Math.min(...boxes.map(b => b.x)), y = Math.min(...boxes.map(b => b.y));
  return { x, y, width: Math.max(...boxes.map(b => b.x + b.width)) - x,
    height: Math.max(...boxes.map(b => b.y + b.height)) - y };
}

export function transformSelection(s: DrawingSession, ids: number[], from: BaseTransform, to: BaseTransform, size: Size) {
  if (!from.width || !from.height || to.width <= 0 || to.height <= 0) return s;
  // Permit existing overhang while preventing any increase in overhang.
  const x = Math.max(Math.min(0, from.x), to.x), y = Math.max(Math.min(0, from.y), to.y);
  const right = Math.min(Math.max(size.width, from.x + from.width), to.x + to.width);
  const bottom = Math.min(Math.max(size.height, from.y + from.height), to.y + to.height);
  if (right <= x || bottom <= y) return s;
  const sx = (right - x) / from.width, sy = (bottom - y) / from.height;
  if (x === from.x && y === from.y && sx === 1 && sy === 1) return s;
  const map = (p: Point) => ({ x: x + (p.x - from.x) * sx, y: y + (p.y - from.y) * sy });
  const mask = (e: Erase): Erase => ({ ...e, points: e.points.map(map), width: e.width * Math.sqrt(sx * sy) });
  const marks = s.marks.map(m => {
    if (!ids.includes(m.id)) return m;
    let points = m.points;
    if (m.kind === 'circle' && !m.circleBox) {
      const a = points[0]!, b = points.at(-1)!, r = Math.hypot(b.x - a.x, b.y - a.y);
      points = [{ x: a.x - r, y: a.y - r }, { x: a.x + r, y: a.y + r }];
    }
    return { ...m, points: points.map(map), ...(m.kind === 'circle' ? { circleBox: true } : {}),
      width: m.width * Math.sqrt(sx * sy), erase: m.erase.map(mask) };
  });
  let baseTransform = s.baseTransform, baseErase = s.baseErase;
  if (ids.includes(0) && s.basePresent) {
    const b = baseTransform ?? { x: 0, y: 0, width: size.width, height: size.height };
    baseTransform = { ...map(b), width: b.width * sx, height: b.height * sy };
    baseErase = baseErase.map(mask);
  }
  return commit(s, { ...snapshot(s), marks, baseTransform, baseErase });
}

export function moveSelection(s: DrawingSession, ids: number[], dx: number, dy: number, size: Size) {
  const b = selectionBounds(s, ids, size);
  if (!b) return s;
  const clamp = (d: number, start: number, length: number, limit: number) =>
    Math.max(Math.min(0, -start), Math.min(Math.max(0, limit - start - length), d));
  const x = clamp(dx, b.x, b.width, size.width), y = clamp(dy, b.y, b.height, size.height);
  return transformSelection(s, ids, b, { ...b, x: b.x + x, y: b.y + y }, size);
}

export function colourSelection(s: DrawingSession, ids: number[], colour: string) {
  if (!s.marks.some(m => ids.includes(m.id) && m.colour !== colour)) return s;
  return commit(s, { ...snapshot(s), marks: s.marks.map(m => ids.includes(m.id) ? { ...m, colour } : m) });
}

// Stack order is bottom to top. Older drawings keep the base below all marks.
export function layerOrder(s: LayerState): number[] {
  const ids = [...(s.basePresent ? [0] : []), ...s.marks.map(m => m.id)];
  return s.layerOrder ? [...s.layerOrder.filter(id => ids.includes(id)), ...ids.filter(id => !s.layerOrder!.includes(id))] : ids;
}
export function folderOf(s: LayerState, id: number): string | undefined {
  return id === 0 ? s.baseFolderId : s.marks.find(m => m.id === id)?.folderId;
}
export function addFolder(s: DrawingSession): DrawingSession {
  const folders = s.folders ?? [];
  const n = Math.max(0, ...folders.map(f => Number(f.id.slice(7)))) + 1;
  const name = n === 1 ? 'Folder' : 'Folder ' + n;
  return commit(s, { ...snapshot(s), folders: [...folders, { id: 'folder-' + n, name }], rootOrder: s.rootOrder ? ['folder-' + n, ...s.rootOrder] : undefined });
}
export function deleteFolder(s: DrawingSession, id: string): DrawingSession {
  if (!s.folders?.some(f => f.id === id)) return s;
  return commit(s, { ...snapshot(s), folders: s.folders.filter(f => f.id !== id), rootOrder: s.rootOrder?.filter(v => v !== id),
    marks: s.marks.map(m => m.folderId === id ? { ...m, folderId: undefined } : m),
    baseFolderId: s.baseFolderId === id ? undefined : s.baseFolderId });
}
// Place a layer beside another layer or at the top of a folder or the root.
export function placeLayer(s: DrawingSession, id: number, folderId?: string, anchor?: number, above = true): DrawingSession {
  const order = layerOrder(s);
  if (!order.includes(id) || anchor === id || (folderId && !s.folders?.some(f => f.id === folderId))) return s;
  const rest = order.filter(v => v !== id);
  const index = anchor === undefined ? rest.length : rest.indexOf(anchor);
  if (index < 0) return s;
  rest.splice(anchor === undefined ? index : index + (above ? 1 : 0), 0, id);
  if (folderOf(s, id) === folderId && rest.every((v, i) => v === order[i])) return s;
  const roots = rootRows(s).filter(v => v !== id);
  if (!folderId) {
    const at = anchor === undefined ? -1 : roots.indexOf(folderOf(s, anchor) ?? anchor);
    roots.splice(at < 0 ? 0 : at + (above ? 0 : 1), 0, id);
  }
  return commit(s, { ...snapshot(s), layerOrder: rest, rootOrder: s.rootOrder ? roots : undefined,
    baseFolderId: id === 0 ? folderId : s.baseFolderId,
    marks: rest.filter(v => v !== 0).flatMap(v => s.marks.filter(m => m.id === v))
      .map(m => m.id === id ? { ...m, folderId } : m) });
}
export function stepLayer(s: DrawingSession, id: number, direction: 1 | -1): DrawingSession {
  const order = layerOrder(s), folder = folderOf(s, id);
  const peers = order.filter(v => folderOf(s, v) === folder);
  const target = peers[peers.indexOf(id) + direction];
  if (target !== undefined) return placeLayer(s, id, folder, target, direction === 1);
  if (folder) {
    const outside = direction === 1 ? order.slice(order.indexOf(id) + 1) : order.slice(0, order.indexOf(id)).reverse();
    const neighbour = outside.find(v => folderOf(s, v) !== folder);
    return placeLayer(s, id, undefined, neighbour, direction === -1);
  }
  return s;
}

// Root rows are displayed from top to bottom. Derive them for older records.
export function rootRows(s: LayerState): (number | string)[] {
  const rows: (number | string)[] = [];
  for (const id of layerOrder(s).reverse()) {
    const key = folderOf(s, id) ?? id;
    if (!rows.includes(key)) rows.push(key);
  }
  for (const f of s.folders ?? []) if (!rows.includes(f.id)) rows.unshift(f.id);
  return s.rootOrder ? [...s.rootOrder.filter(v => rows.includes(v)), ...rows.filter(v => !s.rootOrder!.includes(v))] : rows;
}
export function moveRoot(s: DrawingSession, key: number | string, anchor: number | string, before: boolean): DrawingSession {
  const rows = rootRows(s);
  if (key === anchor || !rows.includes(key) || !rows.includes(anchor)) return s;
  const next = rows.filter(v => v !== key);
  next.splice(next.indexOf(anchor) + (before ? 0 : 1), 0, key);
  if (next.every((v, i) => v === rows[i])) return s;
  return commit(s, { ...snapshot(s), rootOrder: next });
}
export function layerOpacity(s: LayerState, key: number | string): number {
  return (typeof key === 'string' ? s.folders?.find(f => f.id === key)?.opacity :
    key === 0 ? s.baseOpacity : s.marks.find(m => m.id === key)?.opacity) ?? 100;
}
export function setLayerOpacity(s: DrawingSession, key: number | string, value: number, record = true): DrawingSession {
  const opacity = Math.max(0, Math.min(100, Math.round(value)));
  const layers = { ...snapshot(s) };
  if (typeof key === 'string') layers.folders = s.folders?.map(f => f.id === key ? { ...f, opacity } : f);
  else if (key === 0) layers.baseOpacity = opacity;
  else layers.marks = s.marks.map(m => m.id === key ? { ...m, opacity } : m);
  if (layerOpacity(s, key) === opacity) return s;
  return record ? commit(s, layers) : { ...s, ...layers };
}

export function renameLayer(s: DrawingSession, id: number | string, value: string): DrawingSession {
  const name = value.trim();
  if (!name || name.length > 80 || id === 0) return s;
  if (typeof id === 'string') {
    const folder = s.folders?.find(f => f.id === id);
    if (!folder || folder.name === name) return s;
    return commit(s, { ...snapshot(s), folders: s.folders!.map(f => f.id === id ? { ...f, name } : f) });
  }
  const mark = s.marks.find(m => m.id === id);
  if (!mark || mark.name === name) return s;
  return commit(s, { ...snapshot(s), marks: s.marks.map(m => m.id === id ? { ...m, name } : m) });
}

export type LayerClipboard = { marks: Mark[]; picture: boolean };
export function copyLayers(s: DrawingSession, ids: number[], size: Size): LayerClipboard {
  const marks = layerOrder(s).filter(id => ids.includes(id)).flatMap(id => {
    if (id !== 0) return s.marks.filter(m => m.id === id);
    if (!s.basePresent) return [];
    const b = s.baseTransform ?? { x: 0, y: 0, ...size };
    return [{ id: 0, kind: 'picture' as const, points: [{ x: b.x, y: b.y }, { x: b.x + b.width, y: b.y + b.height }],
      colour: '#000000', width: 1, hidden: s.baseHidden, erase: s.baseErase, opacity: s.baseOpacity }];
  });
  return { marks: structuredClone(marks), picture: marks.some(m => m.kind === 'picture') };
}
export function pasteLayers(s: DrawingSession, clipboard: LayerClipboard, step = 10): { session: DrawingSession; selected: number[] } {
  if (!clipboard.marks.length) return { session: s, selected: [] };
  const shift = (p: Point) => ({ x: p.x + step, y: p.y + step });
  const copies = clipboard.marks.map((m, i) => ({ ...structuredClone(m), id: s.nextId + i, folderId: undefined,
    points: m.points.map(shift), erase: m.erase.map(e => ({ ...e, points: e.points.map(shift) })) }));
  const selected = copies.map(m => m.id);
  const session = commit(s, { ...snapshot(s), marks: [...s.marks, ...copies],
    layerOrder: [...layerOrder(s), ...selected], rootOrder: s.rootOrder ? [...selected].reverse().concat(s.rootOrder as number[]) : undefined });
  return { session: { ...session, nextId: s.nextId + copies.length }, selected };
}
