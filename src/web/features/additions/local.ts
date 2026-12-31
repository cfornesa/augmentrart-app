import { validAdditions, type AdditionRecord } from '../../../core/pieceAdditions.js';

export const localThreeKey = (slug:string) => 'augmentrart:three:visitor:' + slug;
export function readLocalThree(slug:string): AdditionRecord | null {
  try {
    const value:unknown = JSON.parse(localStorage.getItem(localThreeKey(slug)) ?? 'null');
    return validAdditions(value) ? value : null;
  } catch { return null; }
}
export function saveLocalThree(slug:string, record:AdditionRecord): boolean {
  if (!validAdditions(record)) return false;
  try { localStorage.setItem(localThreeKey(slug),JSON.stringify(record)); return true; }
  catch { return false; }
}

function openAssets(): Promise<IDBDatabase> {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('augmentrart-visitor-assets',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('files');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}
export async function cacheVisitorAsset(slug:string,id:string,access:string):Promise<string> {
  const response=await fetch('/files/'+id+'?access='+encodeURIComponent(access));
  if (!response.ok) throw new Error('Could not read this file.');
  const blob=await response.blob();
  const db=await openAssets();
  try {
    await new Promise<void>((resolve,reject)=>{
      const tx=db.transaction('files','readwrite');
      tx.objectStore('files').put(blob,slug+':'+id);
      tx.oncomplete=()=>resolve(); tx.onerror=()=>reject(tx.error); tx.onabort=()=>reject(tx.error);
    });
  } finally { db.close(); }
  return blobData(blob);
}
function blobData(blob:Blob):Promise<string> {
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result));
    reader.onerror=()=>reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
export async function readVisitorAssets(slug:string,ids:string[]):Promise<Record<string,string>> {
  if (!ids.length) return {};
  const db=await openAssets();
  try {
    const entries=await Promise.all(ids.map(async id=>{
      const blob=await new Promise<Blob|undefined>((resolve,reject)=>{
        const request=db.transaction('files').objectStore('files').get(slug+':'+id);
        request.onsuccess=()=>resolve(request.result as Blob|undefined);
        request.onerror=()=>reject(request.error);
      });
      return blob ? [id,await blobData(blob)] as const : null;
    }));
    return Object.fromEntries(entries.filter((e):e is NonNullable<typeof e>=>e!==null));
  } finally { db.close(); }
}
