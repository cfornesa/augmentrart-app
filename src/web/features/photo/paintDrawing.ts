import type { Mark } from '../../../core/photoDrawingSession.js';

export function paintMark(ctx: CanvasRenderingContext2D, m: Mark) {
  const a = m.points[0]!, b = m.points.at(-1)!;
  ctx.save();
  ctx.globalCompositeOperation = m.kind === 'eraser' ? 'destination-out' : 'source-over';
  ctx.globalAlpha = m.kind === 'paint' ? .35 : 1;
  ctx.strokeStyle = ctx.fillStyle = m.colour;
  ctx.lineWidth = m.width;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  if (m.kind === 'rectangle') ctx.rect(a.x, a.y, b.x - a.x, b.y - a.y);
  else if (m.kind === 'circle') {
    const r = Math.hypot(b.x - a.x, b.y - a.y);
    if (r) ctx.arc(a.x, a.y, r, 0, Math.PI * 2);
  } else if (m.kind === 'line') { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
  else if (m.points.length === 1) {
    ctx.arc(a.x, a.y, m.width / 2, 0, Math.PI * 2); ctx.fill(); ctx.restore(); return;
  } else {
    ctx.moveTo(a.x, a.y);
    for (const p of m.points.slice(1)) ctx.lineTo(p.x, p.y);
  }
  ctx.stroke(); ctx.restore();
}
