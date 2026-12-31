import type { Addition, AdditionRecord, Vector3 } from './pieceAdditions.js';
export type ThreeState = { record: AdditionRecord; selected: string[]; past: AdditionRecord[]; future: AdditionRecord[]; clipboard: Addition[]; next: number };
export const emptyAdditions = (): AdditionRecord => ({ version: 1, objects: [], folders: [], rootOrder: [] });
export function threeSession(record = emptyAdditions()): ThreeState {
  return { record: structuredClone(record), selected: [], past: [], future: [], clipboard: [], next: 1 };
}
function commit(s: ThreeState, record: AdditionRecord): ThreeState {
  return { ...s, record, past: [...s.past, s.record], future: [] };
}
function fresh(s: ThreeState): [string, number] {
  let n = s.next;
  while ([...s.record.objects, ...s.record.folders].some(o => o.id === 'item-' + n)) n++;
  return ['item-' + n, n + 1];
}
export function insert(s: ThreeState, kind: 'sphere' | 'cube' | 'box', position: Vector3): ThreeState {
  if (s.record.objects.length >= 200) return s;
  const [id, next] = fresh(s);
  const object: Addition = { id, kind, name: kind[0]!.toUpperCase() + kind.slice(1), position, rotation: [0,0,0],
    size: kind === 'box' ? [1.5,1,.75] : [1,1,1], colour: '#82aaff', opacity: 100, hidden: false, folderId: null };
  return { ...commit(s, { ...s.record, objects: [...s.record.objects, object], rootOrder: [...s.record.rootOrder, id] }), next, selected: [id] };
}
export function insertAsset(s: ThreeState, kind: 'model' | 'image', fileId: string, name: string, position: Vector3, ratio = 1): ThreeState {
  if (s.record.objects.length >= 200 || !/^[a-f0-9]{32}$/.test(fileId) || !Number.isFinite(ratio) || ratio <= 0) return s;
  const [id, next] = fresh(s);
  const object: Addition = { id, kind, fileId, name: name.trim().slice(0,80) || (kind === 'image' ? 'Image' : 'Model'),
    position, rotation: [0,0,0], size: kind === 'image' ? [Math.max(.001,Math.min(10000,ratio)),1,1] : [1,1,1],
    colour: '#ffffff', opacity: 100, hidden: false, folderId: null };
  return { ...commit(s, {...s.record, objects:[...s.record.objects,object], rootOrder:[...s.record.rootOrder,id]}), next, selected:[id] };
}
export function selectThree(s: ThreeState, ids: string[], toggle = false): ThreeState {
  const valid = ids.filter(id => s.record.objects.some(o => o.id === id && !o.hidden));
  const selected = toggle ? [...s.selected] : [];
  for (const id of valid) { const i = selected.indexOf(id); if (i < 0) selected.push(id); else if (toggle) selected.splice(i, 1); }
  return { ...s, selected };
}
export function changeThree(s: ThreeState, patch: (o: Addition) => Addition): ThreeState {
  if (!s.selected.length) return s;
  const objects = s.record.objects.map(o => {
    if (!s.selected.includes(o.id)) return o;
    const n = patch(structuredClone(o));
    if (n.kind === 'sphere' || n.kind === 'cube') n.size = [n.size[0], n.size[0], n.size[0]];
    n.position = n.position.map(v => Math.max(-10000, Math.min(10000, v))) as Vector3;
    n.rotation = n.rotation.map(v => Math.max(-36000, Math.min(36000, v))) as Vector3;
    n.size = n.size.map(v => Math.max(.001, Math.min(10000, v))) as Vector3;
    return n;
  });
  return JSON.stringify(objects) === JSON.stringify(s.record.objects) ? s : commit(s, { ...s.record, objects });
}
export function transformThree(s: ThreeState, field: 'position' | 'rotation' | 'size', axis: number, value: number, relative = false): ThreeState {
  if (!Number.isFinite(value) || axis < 0 || axis > 2) return s;
  return changeThree(s, o => {
    o[field][axis] = relative ? o[field][axis]! + value : value;
    if (field === 'size' && (o.kind === 'sphere' || o.kind === 'cube')) o.size = [o.size[axis]!,o.size[axis]!,o.size[axis]!];
    return o;
  });
}
export function deleteThree(s: ThreeState): ThreeState {
  if (!s.selected.length) return s;
  return { ...commit(s, { ...s.record, objects: s.record.objects.filter(o => !s.selected.includes(o.id)),
    rootOrder: s.record.rootOrder.filter(id => !s.selected.includes(id)) }), selected: [] };
}
export function copyThree(s: ThreeState): ThreeState {
  return { ...s, clipboard: structuredClone(s.record.objects.filter(o => s.selected.includes(o.id))) };
}
export function pasteThree(s: ThreeState): ThreeState {
  if (!s.clipboard.length || s.record.objects.length + s.clipboard.length > 200) return s;
  let working = s;
  const copies: Addition[] = [];
  for (const item of s.clipboard) {
    const [id, next] = fresh(working);
    copies.push({ ...structuredClone(item), id, folderId: null, position: item.position.map(v => Math.min(10000,v+.25)) as Vector3 });
    working = { ...working, next, record: { ...working.record, objects: [...working.record.objects, copies.at(-1)!] } };
  }
  return { ...commit(s, { ...s.record, objects: working.record.objects, rootOrder: [...s.record.rootOrder, ...copies.map(o => o.id)] }), next: working.next, selected: copies.map(o => o.id) };
}
export function historyThree(s: ThreeState, redo = false): ThreeState {
  const record = redo ? s.future[0] : s.past.at(-1);
  if (!record) return s;
  return { ...s, record, selected: s.selected.filter(id => record.objects.some(o => o.id === id && !o.hidden)),
    past: redo ? [...s.past, s.record] : s.past.slice(0,-1), future: redo ? s.future.slice(1) : [s.record,...s.future] };
}
export function folderOpacity(record: AdditionRecord, o: Addition): number {
  return o.opacity * (record.folders.find(f => f.id === o.folderId)?.opacity ?? 100) / 100;
}
export function addThreeFolder(s: ThreeState): ThreeState {
  if (s.record.folders.length >= 50) return s;
  const [id, next] = fresh(s);
  return { ...commit(s, { ...s.record, folders: [...s.record.folders, { id, name: 'Folder', opacity: 100 }], rootOrder: [...s.record.rootOrder,id] }), next };
}
export function editThreeFolder(s: ThreeState, id: string, patch: { name?: string; opacity?: number }): ThreeState {
  return commit(s, { ...s.record, folders: s.record.folders.map(f => f.id === id ? { ...f, ...patch } : f) });
}
export function placeThree(s: ThreeState, id: string, folderId: string | null, before?: string): ThreeState {
  const o = s.record.objects.find(o => o.id === id);
  if (!o || (folderId && !s.record.folders.some(f => f.id === folderId))) return s;
  const order = s.record.rootOrder.filter(k => k !== id);
  if (!folderId) { const i = before ? order.indexOf(before) : -1; order.splice(i < 0 ? order.length : i,0,id); }
  const objects = s.record.objects.filter(v => v.id !== id);
  const index = before ? objects.findIndex(v => v.id === before && v.folderId === folderId) : -1;
  objects.splice(index < 0 ? objects.length : index,0,{...o,folderId});
  return commit(s, { ...s.record, rootOrder: order, objects });
}
export function removeThreeFolder(s: ThreeState, id: string): ThreeState {
  const members = s.record.objects.filter(o => o.folderId === id).map(o => o.id);
  return commit(s, { ...s.record, folders: s.record.folders.filter(f => f.id !== id),
    objects: s.record.objects.map(o => o.folderId === id ? { ...o, folderId: null } : o),
    rootOrder: s.record.rootOrder.flatMap(k => k === id ? members : [k]) });
}

export function orderThreeRoot(s: ThreeState, id: string, before: string): ThreeState {
  if (id === before || !s.record.rootOrder.includes(id) || !s.record.rootOrder.includes(before)) return s;
  const rootOrder = s.record.rootOrder.filter(k => k !== id);
  rootOrder.splice(rootOrder.indexOf(before),0,id);
  return commit(s,{...s.record,rootOrder});
}
