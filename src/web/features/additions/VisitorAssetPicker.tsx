import { useEffect, useState } from 'react';
import { assetFiles, prepare, type AssetFile, type InsertAsset } from './AssetPicker.js';

export default function VisitorAssetPicker({slug,getToken,onInsert,onClose}:{
  slug:string; getToken:()=>Promise<string|null>; onInsert:(asset:InsertAsset)=>void; onClose:()=>void;
}) {
  const [pieceFiles,setPieceFiles]=useState<AssetFile[]>([]);
  const [ownFiles,setOwnFiles]=useState<AssetFile[]>([]);
  const [signedIn,setSignedIn]=useState(false);
  const [offset,setOffset]=useState(0), [total,setTotal]=useState(0);
  const [error,setError]=useState(''), [busy,setBusy]=useState(false);
  useEffect(()=>{
    let live=true;
    void fetch('/api/pieces/'+encodeURIComponent(slug)+'/additions/files').then(async r=>{
      if (!r.ok) throw new Error('Could not load piece files.');
      const data=await r.json() as {files:Omit<AssetFile,'access'|'state'>[]};
      if(live) setPieceFiles(data.files.map(f=>({...f,access:'',state:'ready'})));
    }).catch(()=>{if(live)setError('Could not load piece files.');});
    return ()=>{live=false;};
  },[slug]);
  useEffect(()=>{
    let live=true;
    void getToken().then(async t=>{
      if (!live) return;
      setSignedIn(Boolean(t));
      if (!t) return;
      const page=await assetFiles(t,undefined,offset);
      if(live){setOwnFiles(page.files);setTotal(page.total);}
    }).catch(()=>{if(live)setError('Could not load your library.');});
    return ()=>{live=false;};
  },[getToken,offset]);
  async function pick(f:AssetFile) {
    setBusy(true);setError('');
    try { onInsert(await prepare(f)); }
    catch(e){setError(e instanceof Error?e.message:'Could not insert this file.');}
    finally{setBusy(false);}
  }
  const list=(files:AssetFile[]) => <ul>{files.filter(f=>f.role!=='audio').map(f=><li key={f.id}>
    <button type="button" disabled={busy} onClick={()=>void pick(f)}>Insert {f.title??f.name}</button>
  </li>)}</ul>;
  return <section aria-label="Insert asset" className="three-asset-picker">
    <button type="button" onClick={onClose}>Close assets</button>
    <h3>Piece files</h3>{list(pieceFiles)}
    {signedIn && <><h3>Your media library</h3>{list(ownFiles)}
      <button type="button" disabled={!offset} onClick={()=>setOffset(n=>Math.max(0,n-24))}>Previous assets</button>
      <button type="button" disabled={offset+24>=total} onClick={()=>setOffset(n=>n+24)}>Next assets</button></>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
