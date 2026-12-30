import { layerOrder, type Erase, type Mark, type MarkInput } from '../../../core/photoDrawingSession.js';

type Path = MarkInput | (Erase & { kind: 'eraser'; colour: string });
export function paintMark(ctx: CanvasRenderingContext2D, m: Path, alpha = true) {
  const a = m.points[0]!, b = m.points.at(-1)!;
  ctx.save();
  ctx.globalCompositeOperation = m.kind === 'eraser' ? 'destination-out' : 'source-over';
  ctx.globalAlpha = alpha && m.kind === 'paint' ? .35 : 1;
  ctx.strokeStyle = ctx.fillStyle = m.colour;
  ctx.lineWidth = m.width;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  if (m.kind === 'rectangle') ctx.rect(a.x, a.y, b.x - a.x, b.y - a.y);
  else if (m.kind === 'circle') {
    if ((m as Mark).circleBox) {
      const rx = Math.abs(b.x - a.x) / 2, ry = Math.abs(b.y - a.y) / 2;
      if (rx && ry) ctx.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2, rx, ry, 0, 0, Math.PI * 2);
    } else {
      const r = Math.hypot(b.x - a.x, b.y - a.y);
      if (r) ctx.arc(a.x, a.y, r, 0, Math.PI * 2);
    }
  } else if (m.kind === 'line') { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
  else if (m.points.length === 1) {
    ctx.arc(a.x, a.y, m.width / 2, 0, Math.PI * 2); ctx.fill(); ctx.restore(); return;
  } else {
    ctx.moveTo(a.x, a.y);
    for (const p of m.points.slice(1)) ctx.lineTo(p.x, p.y);
  }
  ctx.stroke(); ctx.restore();
}
export function paintLayers(ctx: CanvasRenderingContext2D, marks: Mark[], base: HTMLCanvasElement | null,
  baseErase: Erase[], baseHidden: boolean, scratch: HTMLCanvasElement, transform?: import('../../../core/photoDrawingSession.js').BaseTransform) {
  const off = scratch.getContext('2d')!;
  function masks(erase: Erase[]) {
    for (const e of erase) paintMark(off, { ...e, kind: 'eraser', colour: '#000000' });
  }
  if (base && !baseHidden) {
    off.clearRect(0, 0, scratch.width, scratch.height);
    if (transform) off.drawImage(base, transform.x, transform.y, transform.width, transform.height);
    else off.drawImage(base, 0, 0);
    masks(baseErase); ctx.drawImage(scratch, 0, 0);
  }
  for (const m of marks) {
    if (m.hidden) continue;
    if (!m.erase.length) { paintMark(ctx, m); continue; }
    off.clearRect(0, 0, scratch.width, scratch.height);
    paintMark(off, m, false); masks(m.erase);
    ctx.save(); ctx.globalAlpha = m.kind === 'paint' ? .35 : 1;
    ctx.drawImage(scratch, 0, 0); ctx.restore();
  }
}

export function paintStack(ctx: CanvasRenderingContext2D, session: import('../../../core/photoDrawingSession.js').DrawingSession,
  base: HTMLCanvasElement | null, scratch: HTMLCanvasElement) {
  const ids = layerOrder(session);
  const at = ids.indexOf(0);
  if (!base || !session.basePresent || at <= 0) {
    const marks = ids.filter(id => id !== 0).flatMap(id => session.marks.filter(m => m.id === id));
    paintLayers(ctx, marks, base, session.baseErase, session.baseHidden, scratch, session.baseTransform);
    return;
  }
  const marks = (part: number[]) => part.flatMap(id => session.marks.filter(m => m.id === id));
  paintLayers(ctx, marks(ids.slice(0, at)), null, [], false, scratch);
  paintLayers(ctx, [], base, session.baseErase, session.baseHidden, scratch, session.baseTransform);
  paintLayers(ctx, marks(ids.slice(at + 1)), null, [], false, scratch);
}
