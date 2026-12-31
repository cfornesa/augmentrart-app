import { validDrawingData, type DrawingData } from './photoDrawingSession.js';

export const SURFACE_CANVAS = { width: 1600, height: 1200 } as const;
export type SurfaceRecord = Omit<DrawingData, 'baseTransform' | 'baseRemoved' | 'baseFolderId' | 'baseOpacity'> & {
  version: 1; canvas: typeof SURFACE_CANVAS;
};
export type PublicSurface = { record: SurfaceRecord; png: string };
export function emptySurface(): SurfaceRecord {
  return {version:1,canvas:{...SURFACE_CANVAS},marks:[],folders:[],layerOrder:[],rootOrder:[],
    background:{colour:'#ffffff',opacity:0},baseErase:[],baseHidden:false};
}
export const SURFACE_BYTES = 1024 * 1024;
export function validSurface(value: unknown): value is SurfaceRecord {
  if (!value || typeof value !== 'object') return false;
  const r = value as SurfaceRecord;
  if (r.version !== 1 || r.canvas?.width !== 1600 || r.canvas?.height !== 1200 ||
      !Array.isArray(r.baseErase) || r.baseErase.length || r.baseHidden !== false ||
      ['baseTransform','baseRemoved','baseFolderId','baseOpacity'].some(key => key in r)) return false;
  try {
    return validDrawingData(r) && !r.marks.some(mark => mark.kind === 'picture') && new TextEncoder().encode(JSON.stringify(r)).length <= SURFACE_BYTES;
  } catch { return false; }
}
