import { useEffect, useState } from 'react';
import { modelProblem } from '../../../core/gltfAssets.js';
import { MAX_UPLOAD_BYTES, FILE_TITLE_LIMIT, FILE_ALT_LIMIT } from '../../../core/uploadRules.js';

export type AssetFile = { id:string; role:'image'|'model'|'audio'; title:string|null; name:string; access:string; state:'ready'|'draft' };
export async function assetFiles(token:string, ids?:string[], offset=0): Promise<{files:AssetFile[]; total:number}> {
  const query=new URLSearchParams(ids ? {ids:ids.join(',')} : {kind:'image,model',state:'ready',offset:String(offset)});
  const response=await fetch('/api/uploads?'+query,{headers:{Authorization:'Bearer '+token}});
  if (!response.ok) throw new Error('Could not load the library.');
  return response.json();
}
export type InsertAsset = { kind:'image'|'model'; id:string; name:string; access:string; ratio:number };
export async function prepare(file:AssetFile): Promise<InsertAsset> {
  if (file.role === 'audio' || file.state !== 'ready') throw new Error('Confirm this file first.');
  const response=await fetch('/files/'+file.id+'?access='+encodeURIComponent(file.access));
  if (!response.ok) throw new Error('Could not read this file.');
  const blob=await response.blob();
  let ratio=1;
  if (file.role === 'model') {
    const problem=modelProblem(await blob.arrayBuffer());
    if (problem) throw new Error(problem);
  } else {
    const bitmap=await createImageBitmap(blob);
    ratio=bitmap.width/bitmap.height; bitmap.close();
  }
  return {kind:file.role,id:file.id,name:file.title??file.name,access:file.access,ratio};
}
export default function AssetPicker({getToken,onInsert,onClose}:{getToken:()=>Promise<string|null>; onInsert:(asset:InsertAsset)=>void; onClose:()=>void}) {
  const [files,setFiles]=useState<AssetFile[]>([]), [offset,setOffset]=useState(0), [total,setTotal]=useState(0);
  const [error,setError]=useState(''), [busy,setBusy]=useState(false);
  const [file,setFile]=useState<File|null>(null), [kind,setKind]=useState<'image'|'model'>('image');
  const [pending,setPending]=useState<string|null>(null), [title,setTitle]=useState(''), [alt,setAlt]=useState('');
  const [refresh,setRefresh]=useState(0), [duplicate,setDuplicate]=useState(false);
  async function token() { const t=await getToken(); if (!t) throw new Error('Sign in to use your library.'); return t; }
  useEffect(()=>{
    let live=true;
    void getToken().then(t=>{if(!t) throw new Error('Sign in to use your library.'); return assetFiles(t,undefined,offset);})
      .then(r=>{if(live){setFiles(r.files);setTotal(r.total);}}).catch(e=>{if(live)setError(e.message);});
    return ()=>{live=false;};
  },[getToken,offset,refresh]);
  async function run(action:()=>Promise<void>) {
    setBusy(true); setError('');
    try { await action(); } catch(e) { setError(e instanceof Error?e.message:'Could not insert this file.'); }
    finally {setBusy(false);}
  }
  async function pick(f:AssetFile) { const asset=await prepare(f); onInsert(asset); }
  async function upload(again=false) {
    if (!file) return;
    if (file.size>MAX_UPLOAD_BYTES) throw new Error('That file is larger than 10 MB.');
    const t=await token();
    const res=await fetch('/api/uploads?'+new URLSearchParams({role:kind,name:file.name,...(again?{again:"1"}:{})}),{
      method:'POST',headers:{Authorization:'Bearer '+t,'Content-Type':'application/octet-stream'},body:file});
    const result=await res.json() as {file?:{id:string};error?:string};
    if (result.error==='possible_duplicate') { setDuplicate(true); return; }
    if (!res.ok || !result.file) throw new Error('Upload failed. Check the file type.');
    setDuplicate(false);
    setPending(result.file.id); setTitle(file.name.slice(0,FILE_TITLE_LIMIT));
  }
  async function confirm() {
    if (!pending || !title.trim() || !alt.trim()) return;
    const t=await token();
    const res=await fetch('/api/uploads/'+pending+'/details',{method:'POST',headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},
      body:JSON.stringify({title,altText:alt,description:''})});
    if (!res.ok) throw new Error('Could not confirm this file.');
    const page=await assetFiles(t,[pending]); const f=page.files[0];
    if (!f) throw new Error('Could not read the confirmed file.');
    setPending(null);setFile(null);setAlt('');setRefresh(n=>n+1);
    await pick(f);
  }
  return <section aria-label="Insert asset" className="three-asset-picker">
    <button type="button" onClick={onClose}>Close assets</button>
    <h3>Media library</h3>
    <ul>{files.map(f=><li key={f.id}>{f.role==='image' && <img width="48" height="48" src={'/files/'+f.id+'?access='+encodeURIComponent(f.access)} alt="" />}
      <button type="button" disabled={busy} onClick={()=>void run(()=>pick(f))}>Insert {f.title??f.name}</button></li>)}</ul>
    <button type="button" disabled={busy||offset===0} onClick={()=>setOffset(n=>Math.max(0,n-24))}>Previous assets</button>
    <button type="button" disabled={busy||offset+24>=total} onClick={()=>setOffset(n=>n+24)}>Next assets</button>
    <h3>Upload</h3>
    {!pending ? <>
      <label>File kind <select value={kind} onChange={e=>setKind(e.target.value as typeof kind)}><option value="image">Image</option><option value="model">3D model</option></select></label>
      <label>Asset file <input type="file" accept={kind==='image'?'image/png,image/jpeg,image/gif,image/webp':'.glb,.gltf'} onChange={e=>setFile(e.target.files?.[0]??null)} /></label>
      <button type="button" disabled={!file||busy} onClick={()=>void run(()=>upload())}>Upload asset</button>
      {duplicate && <p>A similar file exists. Choose it from the library or <button type="button" disabled={busy} onClick={()=>void run(()=>upload(true))}>Upload anyway</button>.</p>}
    </> : <form onSubmit={e=>{e.preventDefault();void run(confirm);}}>
      <label>Title <input required maxLength={FILE_TITLE_LIMIT} value={title} onChange={e=>setTitle(e.target.value)} /></label>
      <label>Alt text <input required maxLength={FILE_ALT_LIMIT} value={alt} onChange={e=>setAlt(e.target.value)} /></label>
      <button disabled={busy} type="submit">Confirm and insert</button>
    </form>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
