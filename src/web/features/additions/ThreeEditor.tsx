import VisitorAssetPicker from './VisitorAssetPicker.js';
import { readLocalThree, saveLocalThree, cacheVisitorAsset, readVisitorAssets } from './local.js';
import AssetPicker, { assetFiles, type InsertAsset } from './AssetPicker.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import { buildPieceDocument } from '../../../core/pieceDocument.js';
import type { Addition, Vector3 } from '../../../core/pieceAdditions.js';
import { changeThree, copyThree, deleteThree, editThreeFolder, addThreeFolder, folderOpacity, historyThree, insert, insertAsset, pasteThree, placeThree, orderThreeRoot, removeThreeFolder, selectThree, threeSession, transformThree, type ThreeState } from '../../../core/threeSession.js';
import { MovementCross, useFloatRepeat, type Direction } from '../../components/scheme/MovementCross.js';
import { readAdditions, saveAdditions, type AdditionsRead } from './api.js';

import type { ThreeEditorProps } from '../../components/threeEditorProps.js';
export default function ThreeEditor({ piece, frame, editing, controls, resetKey, getToken, capture, artist = true, visitorAllowed = true, downloadRecord }: ThreeEditorProps) {
  const local = useRef(artist ? null : readLocalThree(piece.slug));
  const [hasLocal,setHasLocal] = useState(Boolean(local.current));
  const [session, setSession] = useState(() => threeSession(local.current ?? piece.additions));
  const latest = useRef(session); latest.current = session;
  if (downloadRecord) downloadRecord.current = session.record;
  const [read, setRead] = useState<AdditionsRead | null>(null);
  const [assetsOpen,setAssetsOpen] = useState(false);
  const [access,setAccess] = useState<Record<string,string>>({});
  const pendingAsset=useRef<InsertAsset|null>(null);
  const [panel, setPanel] = useState(false);
  const [marquee, setMarquee] = useState(false);
  const [ready, setReady] = useState(0);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const sliderStart = useRef<ThreeState | null>(null);
  const pendingKind = useRef<'sphere'|'cube'|'box'>('sphere');
  const initial = useRef(local.current ?? piece.additions ?? threeSession().record);
  const doc = useMemo(() => buildPieceDocument({title:piece.title,version:piece.version,additions:initial.current,thumbnailCapture:true,worldSteering:true}), [piece.title,piece.version]);
  const selected = session.record.objects.filter(o => session.selected.includes(o.id));
  const objectMode = editing && selected.length > 0;
  function update(fn: (s:ThreeState) => ThreeState) {
    const old = latest.current, next = fn(old);
    latest.current = next; setSession(next);
    if (next.record !== old.record) setDirty(true);
  }
  function post(data: object) { frame.current?.contentWindow?.postMessage(data,'*'); }
  useEffect(() => {
    let live = true;
    if (!artist) {
      // The public piece already contains the artist record. Refresh access to any
      // private library files in this browser's saved copy.
      const ids=local.current?.objects.flatMap(o=>o.fileId?[o.fileId]:[]) ?? [];
      if (ids.length) void readVisitorAssets(piece.slug,ids).then(files=>{
        if (live) setAccess(files);
      }).catch(()=>{if(live)setNotice('Could not load local files.');});
      return () => { live=false; };
    }
    void getToken().then(t => readAdditions(piece.slug,t ?? undefined)).then(r => {
      if (live) { setRead(r); if (r.record) {
        const s=threeSession(r.record); latest.current=s; setSession(s);
        const ids=[...new Set(r.record.objects.flatMap(o=>o.fileId?[o.fileId]:[]))];
        if (ids.length) void getToken().then(async t=>{
          if (!t) return;
          const pages=await Promise.all(Array.from({length:Math.ceil(ids.length/100)},(_,i)=>assetFiles(t,ids.slice(i*100,i*100+100))));
          if (live) setAccess(Object.fromEntries(pages.flatMap(p=>p.files.map(f=>[f.id,f.access]))));
        }).catch(()=>{if(live)setNotice('Could not load asset access.');});
      } }
    }).catch(() => { if (live) setNotice('Could not load additions.'); });
    return () => { live=false; };
  }, [piece.slug,getToken,artist]);
  useEffect(() => { post({type:'augmentrart:three-state',record:session.record,selected:session.selected,editing,marquee:editing && marquee}); }, [session.record,session.selected,editing,marquee,ready]);
  useEffect(() => { post({type:'augmentrart:three-access',access}); }, [access,ready]);
  useEffect(() => { if (resetKey) post({type:'augmentrart:reset-view'}); }, [resetKey]);
  useEffect(() => {
    function receive(e: MessageEvent) {
      if (e.source !== frame.current?.contentWindow) return;
      const d = e.data;
      if (d?.type === 'augmentrart:three-key') {
        window.dispatchEvent(new KeyboardEvent('keydown',{key:d.key,ctrlKey:d.ctrlKey,metaKey:d.metaKey,shiftKey:d.shiftKey,cancelable:true}));
      }
      if (d?.type === 'augmentrart:three-select' && editing && Array.isArray(d.ids)) update(s => selectThree(s,d.ids,Boolean(d.toggle)));
      if (d?.type === 'augmentrart:three-asset-error') setNotice(String(d.message));
      if (d?.type === 'augmentrart:three-position' && editing && Array.isArray(d.position)) {
        const asset=pendingAsset.current; pendingAsset.current=null;
        if (asset) update(s=>insertAsset(s,asset.kind,asset.id,asset.name,d.position as Vector3,asset.ratio));
        else update(s => insert(s,pendingKind.current,d.position as Vector3));
      }
      if (d?.type === 'augmentrart:three-move' && editing && Array.isArray(d.delta) && Array.isArray(d.ids)) {
        update(s => changeThree({...s,selected:d.ids},o => ({...o,position:o.position.map((v,i) => v+d.delta[i]) as Vector3})));
      }
      if (d?.type === 'augmentrart:three-motion' && editing && latest.current.selected.length && Array.isArray(d.delta)) {
        update(s => changeThree(s,o => ({...o,position:o.position.map((v,i) => v+d.delta[i]) as Vector3})));
      }
    }
    window.addEventListener('message',receive);
    return () => window.removeEventListener('message',receive);
  }, [editing]);
  function motion(axis: 'right'|'forward'|'up'|'turn', amount: number) {
    if (objectMode) {
      if (axis === 'turn') update(s => changeThree(s,o => ({...o,rotation:[o.rotation[0],o.rotation[1]+amount,o.rotation[2]]})));
      else post({type:'augmentrart:three-motion',axis,amount});
    } else if (axis === 'right' || axis === 'forward') {
      const key = axis === 'right' ? amount > 0 ? 'ArrowRight' : 'ArrowLeft' : amount > 0 ? 'ArrowUp' : 'ArrowDown';
      post({type:'augmentrart:steer',key}); post({type:'augmentrart:steer',key:null});
    } else post({type:'augmentrart:view-motion',motion:axis === 'up' ? 'float' : amount > 0 ? 'turn-right' : 'turn-left',amount});
  }
  const crossDirection = useRef<Direction>('forward');
  const crossRepeat = useFloatRepeat(90,() => direction(crossDirection.current));
  const repeat = useFloatRepeat(90,(direction,amount) => motion('up',direction*amount*.045));
  const direction = (d:Direction) => motion(d === 'left'||d === 'right' ? 'right':'forward', (d === 'left'||d === 'back' ? -1:1)*.1);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (!editing || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
      const mod=e.ctrlKey||e.metaKey;
      if (mod && ['z','y','c','v'].includes(e.key.toLowerCase())) {
        e.preventDefault(); const k=e.key.toLowerCase();
        update(s => k==='z' ? historyThree(s,e.shiftKey) : k==='y' ? historyThree(s,true) : k==='c' ? copyThree(s) : pasteThree(s));
      } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); update(deleteThree); }
      else if (objectMode && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','PageUp','PageDown'].includes(e.key)) {
        e.preventDefault();
        if (e.key==='PageUp'||e.key==='PageDown') motion('up',e.key==='PageUp'?.1:-.1);
        else direction(({ArrowLeft:'left',ArrowRight:'right',ArrowUp:'forward',ArrowDown:'back'} as Record<string,Direction>)[e.key]!);
      }
    }
    window.addEventListener('keydown',key); return () => window.removeEventListener('keydown',key);
  });
  async function save() {
    if (!artist) {
      if (saveLocalThree(piece.slug,latest.current.record)) {
        local.current=latest.current.record; setHasLocal(true); setDirty(false); setNotice('Saved in this browser.');
      } else setNotice('Could not save in this browser.');
      return;
    }
    if (!read) return;
    setBusy(true); setNotice('');
    try {
      const token=await getToken(); if (!token) throw new Error('Sign in to save.');
      const revision=await saveAdditions(piece.slug,token,read,latest.current.record,piece.version,piece.title,capture,access);
      setRead({...read,revision}); setDirty(false); setNotice('Saved.');
    } catch (e) { setNotice(e instanceof Error ? e.message : 'Could not save.'); }
    finally { setBusy(false); }
  }
  function finishSlider() {
    const start=sliderStart.current;
    if (!start) return;
    sliderStart.current=null;
    const current=latest.current;
    if (current.record !== start.record) {
      const next={...current,past:[...start.past,start.record],future:[]};
      latest.current=next; setSession(next);
    }
  }
  function patch(id:string, fn:(o:Addition)=>Addition) {
    update(s => { const n=changeThree({...s,selected:[id]},fn); return {...n,selected:s.selected}; });
  }
  function layerRow(o: Addition) {
    return <div key={o.id} className="three-row" draggable onDragStart={e=>{e.stopPropagation();e.dataTransfer.setData('text/plain',o.id);}}
      onDragOver={e=>e.preventDefault()} onDrop={e=>{
        e.preventDefault();e.stopPropagation();const id=e.dataTransfer.getData('text/plain');
        update(s=>s.record.folders.some(f=>f.id===id) && o.folderId===null ? orderThreeRoot(s,id,o.id) : placeThree(s,id,o.folderId,o.id));
      }}>
      <label><input type="checkbox" checked={session.selected.includes(o.id)} onChange={()=>update(s=>selectThree(s,[o.id],true))} />{o.name}</label>
      <button type="button" aria-label={'Visibility '+o.name} onClick={()=>patch(o.id,v=>({...v,hidden:!v.hidden}))}>{o.hidden?'Show':'Hide'}</button>
      <input aria-label={'Opacity '+o.name} type="range" min="0" max="100" value={o.opacity} onChange={e=>patch(o.id,v=>({...v,opacity:Number(e.target.value)}))} />
      <button type="button" onClick={()=>update(s=>selectThree(s,[o.id]))}>Select</button>
      <button type="button" onClick={()=>update(s=>deleteThree(selectThree(s,[o.id])))}>Trash</button>
      <select aria-label={'Folder '+o.name} value={o.folderId??''} onChange={e=>update(s=>placeThree(s,o.id,e.target.value||null))}>
        <option value="">Root</option>{session.record.folders.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select>
      <button type="button" aria-label={'Move '+o.name+' up'} onClick={()=>update(s=>{
        const peers=s.record.objects.filter(v=>v.folderId===o.folderId);
        const i=peers.findIndex(v=>v.id===o.id);
        return i>0?placeThree(s,o.id,o.folderId,peers[i-1]!.id):s;
      })}>↑</button>
    </div>;
  }
  const first=selected[0];
  return <div className="three-editor">
    <div className="piece-frame-wrap"><iframe ref={frame} title={piece.title} className="piece-frame" sandbox="allow-scripts" srcDoc={doc} onLoad={() => setReady(n=>n+1)} /></div>
    {controls && <div className="three-cross"><div role="status">{objectMode?'Moving selection':'Moving view'}</div>
      <MovementCross onPressStart={d=>{crossDirection.current=d;crossRepeat.start(1);}} onPressEnd={crossRepeat.stop} turnLeft={() => motion('turn',-5)} turnRight={() => motion('turn',5)}
        reset={() => post({type:'augmentrart:reset-view'})}
        floatUp={{onPressStart:()=>repeat.start(1),onPressEnd:repeat.stop}} floatDown={{onPressStart:()=>repeat.start(-1),onPressEnd:repeat.stop}} />
    </div>}
    {editing && <div className="three-panel">
      <button type="button" aria-expanded={panel} onClick={()=>setPanel(v=>!v)}>3D editor</button>
      {panel && <div className="three-panel__body"
        onPointerDownCapture={e=>{if(e.target instanceof HTMLInputElement && e.target.type==='range') sliderStart.current=latest.current;}}
        onPointerUpCapture={()=>{if(sliderStart.current) window.setTimeout(finishSlider,0);}}
        onPointerCancelCapture={finishSlider} onBlurCapture={finishSlider}>
        <div className="three-actions">{(['sphere','cube','box'] as const).map(kind=><button key={kind} type="button" onClick={()=>{pendingKind.current=kind;post({type:'augmentrart:three-position',kind});}}>Insert {kind}</button>)}
          <button type="button" onClick={()=>setAssetsOpen(v=>!v)}>Insert asset</button>
          <button type="button" aria-pressed={marquee} onClick={()=>setMarquee(v=>!v)}>Marquee</button>
          <button type="button" disabled={!session.past.length} onClick={()=>update(s=>historyThree(s))}>Undo</button>
          <button type="button" disabled={!session.future.length} onClick={()=>update(s=>historyThree(s,true))}>Redo</button>
          <button type="button" onClick={()=>update(copyThree)}>Copy</button>
          <button type="button" onClick={()=>update(pasteThree)}>Paste</button>
          <button type="button" onClick={()=>update(deleteThree)}>Delete</button>
          <button type="button" onClick={()=>update(addThreeFolder)}>Folder</button>
          <button type="button" disabled={!dirty||busy||(artist && !read)} onClick={()=>void save()}>Save</button></div>
        {assetsOpen && !artist && <VisitorAssetPicker slug={piece.slug} getToken={getToken} onClose={()=>setAssetsOpen(false)} onInsert={async asset=>{
          try {
            if (asset.access) {
              const data=await cacheVisitorAsset(piece.slug,asset.id,asset.access);
              setAccess(a=>({...a,[asset.id]:data}));
            }
            pendingAsset.current=asset; setAssetsOpen(false); post({type:'augmentrart:three-position'});
          } catch { setNotice('Could not keep this file in this browser.'); }
        }} />}
        {assetsOpen && artist && <AssetPicker getToken={getToken} onClose={()=>setAssetsOpen(false)} onInsert={asset=>{
          setAccess(a=>({...a,[asset.id]:asset.access})); pendingAsset.current=asset; setAssetsOpen(false);
          post({type:'augmentrart:three-position'});
        }} />}
        <h3>Layers</h3>
        {session.record.rootOrder.map(id => {
          const folder=session.record.folders.find(f=>f.id===id);
          const object=session.record.objects.find(o=>o.id===id);
          if (object) return layerRow(object);
          if (!folder) return null;
          return <div key={folder.id} className="three-folder" draggable
            onDragStart={e=>{if(e.target===e.currentTarget) e.dataTransfer.setData('text/plain',folder.id);}}
            onDragOver={e=>e.preventDefault()} onDrop={e=>{
              e.preventDefault(); const id=e.dataTransfer.getData('text/plain');
              update(s=>s.record.folders.some(f=>f.id===id)?orderThreeRoot(s,id,folder.id):placeThree(s,id,folder.id));
            }}>
            <div className="three-row">
              <input aria-label="Folder name" defaultValue={folder.name} onBlur={e=>{const name=e.target.value.trim().slice(0,80);if(name && name!==folder.name) update(s=>editThreeFolder(s,folder.id,{name}));}} />
              <input aria-label="Folder opacity" type="range" min="0" max="100" value={folder.opacity} onChange={e=>update(s=>editThreeFolder(s,folder.id,{opacity:Number(e.target.value)}))} />
              <button type="button" onClick={()=>update(s=>removeThreeFolder(s,folder.id))}>Remove folder</button>
            </div>
            {session.record.objects.filter(o=>o.folderId===folder.id).map(layerRow)}
          </div>;
        })}
        {first && <fieldset><legend>Selection</legend>
          <label>Name <input key={first.id} defaultValue={first.name} maxLength={80} onBlur={e=>{const name=e.target.value.trim();if(name) update(s=>changeThree(s,o=>({...o,name})));}} /></label>
          <label>Colour <input type="color" value={first.colour} onChange={e=>update(s=>changeThree(s,o=>({...o,colour:e.target.value})))} /></label>
          <label>Opacity <input type="range" min="0" max="100" value={first.opacity} onChange={e=>update(s=>changeThree(s,o=>({...o,opacity:Number(e.target.value)})))} /></label>
          {(['position','size','rotation'] as const).map(field=><div key={field}>{field}
            {(['X','Y','Z'] as const).map((axis,i)=><label key={axis}>{axis}<input type="number" step="any" value={Number(first[field][i]!.toFixed(3))}
              onChange={e=>{if(e.target.value!=='') update(s=>transformThree(s,field,i,Number(e.target.value)));}} /></label>)}</div>)}
          <small>Effective opacity {folderOpacity(session.record,first).toFixed(0)}%</small>
        </fieldset>}
      </div>}
    </div>}
    {!artist && (editing || hasLocal) && <p>{hasLocal && !visitorAllowed ? 'Your local changes are read-only while visitor editing is off.' : 'Your changes are local to this browser.'}</p>}
    {notice && <p role="status">{notice}</p>}
  </div>;
}
