export type Point = { x: number; y: number };
export type MarkKind = 'pencil' | 'paint' | 'line' | 'rectangle' | 'circle' | 'eraser';
export type Mark = { kind: MarkKind; points: Point[]; colour: string; width: number };
type Marks = Mark[];
export type DrawingSession = { marks: Marks; past: Marks[]; future: Marks[] };

export function createSession(): DrawingSession { return { marks: [], past: [], future: [] }; }
function commit(s: DrawingSession, marks: Marks): DrawingSession {
  return { marks, past: [...s.past, s.marks], future: [] };
}
export function addMark(s: DrawingSession, mark: Mark) { return commit(s, [...s.marks, mark]); }
export function moveMark(s: DrawingSession, index: number, dx: number, dy: number) {
  if (!s.marks[index] || (!dx && !dy)) return s;
  return commit(s, s.marks.map((m, i) => i === index
    ? { ...m, points: m.points.map(p => ({ x: p.x + dx, y: p.y + dy })) } : m));
}
export function clearMarks(s: DrawingSession) { return s.marks.length ? commit(s, []) : s; }
export function undo(s: DrawingSession): DrawingSession {
  const marks = s.past.at(-1);
  return marks ? { marks, past: s.past.slice(0, -1), future: [s.marks, ...s.future] } : s;
}
export function redo(s: DrawingSession): DrawingSession {
  const marks = s.future[0];
  return marks ? { marks, past: [...s.past, s.marks], future: s.future.slice(1) } : s;
}
export function markBounds(m: Mark) {
  const a = m.points[0]!, b = m.points.at(-1)!;
  let xs = m.points.map(p => p.x), ys = m.points.map(p => p.y);
  if (m.kind === 'circle') {
    const r = Math.hypot(b.x - a.x, b.y - a.y);
    xs = [a.x - r, a.x + r]; ys = [a.y - r, a.y + r];
  }
  const pad = m.width / 2, x = Math.min(...xs) - pad, y = Math.min(...ys) - pad;
  return { x, y, width: Math.max(...xs) + pad - x, height: Math.max(...ys) + pad - y };
}
function distance(p: Point, a: Point, b: Point) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const t = dx || dy ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy))) : 0;
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}
export function hitMark(marks: Marks, p: Point, tolerance: number): number | null {
  for (let i = marks.length - 1; i >= 0; i--) {
    const m = marks[i]!;
    if (m.kind === 'eraser') {
      const a = m.points[0]!;
      if (distance(p, a, a) <= m.width / 2) return null;
      for (let j = 1; j < m.points.length; j++)
        if (distance(p, m.points[j - 1]!, m.points[j]!) <= m.width / 2) return null;
      continue;
    }
    const a = m.points[0]!, b = m.points.at(-1)!, limit = tolerance + m.width / 2;
    if (m.kind === 'circle') {
      if (Math.abs(Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(b.x - a.x, b.y - a.y)) <= limit) return i;
    } else {
      const points = m.kind === 'rectangle'
        ? [a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }, a] : m.points;
      if (points.length === 1 && distance(p, a, a) <= limit) return i;
      for (let j = 1; j < points.length; j++) if (distance(p, points[j - 1]!, points[j]!) <= limit) return i;
    }
  }
  return null;
}
