export type Vector3 = [number, number, number];
export type AdditionKind = 'sphere' | 'cube' | 'box' | 'model' | 'image';
export interface Addition {
  id: string; kind: AdditionKind; fileId?: string; name: string;
  position: Vector3; rotation: Vector3; size: Vector3; colour: string;
  opacity: number; hidden: boolean; folderId: string | null;
}
export interface AdditionFolder { id: string; name: string; opacity: number }
export interface AdditionRecord { version: 1; objects: Addition[]; folders: AdditionFolder[]; rootOrder: string[] }
export const ADDITIONS_BYTES = 256 * 1024;
const id = (v: unknown): v is string => typeof v === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(v);
const name = (v: unknown) => typeof v === 'string' && v.trim().length > 0 && v.length <= 80;
const number = (v: unknown, min: number, max: number) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const vector = (v: unknown, min: number, max: number): v is Vector3 =>
  Array.isArray(v) && v.length === 3 && v.every(n => number(n, min, max));
export function validAdditions(value: unknown): value is AdditionRecord {
  if (!value || typeof value !== 'object') return false;
  const r = value as AdditionRecord;
  if (r.version !== 1 || !Array.isArray(r.objects) || r.objects.length > 200 ||
      !Array.isArray(r.folders) || r.folders.length > 50 || !Array.isArray(r.rootOrder)) return false;
  const ids = new Set<string>(), folders = new Set<string>();
  for (const f of r.folders) {
    if (!f || !id(f.id) || ids.has(f.id) || !name(f.name) || !number(f.opacity, 0, 100)) return false;
    ids.add(f.id); folders.add(f.id);
  }
  const roots = new Set(folders);
  for (const o of r.objects) {
    if (!o || !id(o.id) || ids.has(o.id) || !['sphere','cube','box','model','image'].includes(o.kind) ||
        !name(o.name) || !vector(o.position,-10000,10000) || !vector(o.rotation,-36000,36000) ||
        !vector(o.size,0.001,10000) || !/^#[0-9a-f]{6}$/i.test(o.colour) ||
        !number(o.opacity,0,100) || typeof o.hidden !== 'boolean' ||
        (o.folderId !== null && !folders.has(o.folderId)) ||
        (o.fileId !== undefined && !/^[a-f0-9]{32}$/.test(o.fileId)) ||
        ((o.kind === 'model' || o.kind === 'image') ? !o.fileId : o.fileId !== undefined) ||
        ((o.kind === 'sphere' || o.kind === 'cube') && !o.size.every(n => n === o.size[0]))) return false;
    ids.add(o.id); if (o.folderId === null) roots.add(o.id);
  }
  if (r.rootOrder.length !== roots.size || new Set(r.rootOrder).size !== roots.size ||
      !r.rootOrder.every(k => roots.has(k))) return false;
  try { return new TextEncoder().encode(JSON.stringify(r)).length <= ADDITIONS_BYTES; }
  catch { return false; }
}

export function additionFileIds(record: AdditionRecord | null | undefined): string[] {
  return [...new Set(record?.objects.flatMap(o => o.fileId ? [o.fileId] : []) ?? [])];
}
