export type Point = { x: number; y: number };
export type MarkKind = 'pencil' | 'paint' | 'line' | 'rectangle' | 'circle';
export type Erase = { points: Point[]; width: number };
export type Mark = { id: number; kind: MarkKind; points: Point[]; colour: string; width: number; hidden: boolean; erase: Erase[] };
export type Background = { colour: string; opacity: number };
export const defaultBackground: Background = { colour: '#ffffff', opacity: 100 };
export type DrawingData = { marks: Mark[]; baseErase: Erase[]; baseHidden: boolean; background: Background };
export type LayerState = { marks: Mark[]; baseErase: Erase[]; baseHidden: boolean; basePresent: boolean };
export type DrawingSession = LayerState & { past: LayerState[]; future: LayerState[]; nextId: number };
export type MarkInput = Pick<Mark, 'kind' | 'points' | 'colour' | 'width'>;
export type Size = { width: number; height: number };

export function createSession(marks: Mark[] = [], basePresent = false, baseErase: Erase[] = [], baseHidden = false): DrawingSession {
  return { marks, basePresent, baseErase, baseHidden, past: [], future: [], nextId: Math.max(0, ...marks.map(m => m.id)) + 1 };
}
function snapshot(s: DrawingSession): LayerState {
  return { marks: s.marks, basePresent: s.basePresent, baseErase: s.baseErase, baseHidden: s.baseHidden };
}
function commit(s: DrawingSession, layers: LayerState): DrawingSession {
  return { ...s, ...layers, past: [...s.past, snapshot(s)], future: [] };
}
export function addMark(s: DrawingSession, mark: MarkInput) {
  const next = { ...mark, id: s.nextId, hidden: false, erase: [] };
  return { ...commit(s, { ...snapshot(s), marks: [...s.marks, next] }), nextId: s.nextId + 1 };
}
export function markBounds(m: MarkInput) {
  const a = m.points[0]!, b = m.points.at(-1)!;
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  for (const p of m.points) {
    left = Math.min(left, p.x); right = Math.max(right, p.x);
    top = Math.min(top, p.y); bottom = Math.max(bottom, p.y);
  }
  if (m.kind === 'circle') {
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
    basePresent: base ? false : s.basePresent, baseErase: base ? [] : s.baseErase });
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
  return s.marks.length || s.basePresent ? commit(s, { marks: [], basePresent: false, baseErase: [], baseHidden: false }) : s;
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
  if (!Array.isArray(d.marks) || d.marks.length > drawingLimits.marks || !Array.isArray(d.baseErase) ||
      typeof d.baseHidden !== 'boolean' || !d.background || !/^#[0-9a-f]{6}$/i.test(d.background.colour) ||
      !Number.isInteger(d.background.opacity) || d.background.opacity < 0 || d.background.opacity > 100) return false;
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
        !['pencil','paint','line','rectangle','circle'].includes(m.kind) ||
        !/^#[0-9a-f]{6}$/i.test(m.colour) || typeof m.hidden !== 'boolean' || !stroke(m) ||
        !Array.isArray(m.erase) || !m.erase.every(stroke)) return false;
    ids.add(m.id);
  }
  if (!d.baseErase.every(stroke)) return false;
  return new TextEncoder().encode(JSON.stringify({ marks: d.marks, baseErase: d.baseErase, baseHidden: d.baseHidden, background: d.background })).length <= drawingLimits.jsonBytes;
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
