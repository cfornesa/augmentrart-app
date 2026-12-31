import { validAdditions } from '../../../core/pieceAdditions.js';
import { validDrawingData, validPngSize, type DrawingData } from '../../../core/photoDrawingSession.js';

export function localForkState(slug: string, html: string) {
  const file=html.match(/<img\b(?=[^>]*\bid="photo-piece")[^>]*\bsrc="(\/files\/[a-f0-9]{32})"/)?.[1];
  if (file) {
    try {
      const raw=localStorage.getItem('augmentrart:photo-drawing:' + slug + ':' + file);
      if (raw) {
        const d=JSON.parse(raw) as DrawingData & {version:number; base:string|null; png?:string};
        if (d.version===1 && validDrawingData(d) && (d.base===null || validPngSize(d.base)))
          {
            const canvas=document.querySelector<HTMLCanvasElement>('.photo-drawing-canvas');
            const png=d.png ?? (canvas ? canvas.toDataURL('image/png').split(',')[1] : undefined);
            return {drawing:{...d,...(png ? {png} : {})}};
          }
      }
    } catch { /* No usable local drawing. */ }
    return {};
  }
  try {
    const record:unknown=JSON.parse(localStorage.getItem('augmentrart:three:visitor:' + slug) ?? 'null');
    return validAdditions(record) ? {record} : {};
  } catch { return {}; }
}
