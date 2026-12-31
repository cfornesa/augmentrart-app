import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, useParams } from 'react-router';
import PieceViewer from '../src/web/features/viewer/PieceViewer.js';
import ThreeEditor from '../src/web/features/additions/ThreeEditor.js';
import DrawingSurface from '../src/web/features/photo/DrawingSurface.js';
import ForkButton from '../src/web/features/fork/ForkButton.js';
import WorkspacePage from '../src/web/features/workspace/WorkspacePage.js';
import { readLocalThree } from '../src/web/features/additions/local.js';
import type { PieceDetail } from '../src/web/api.js';
const token=async()=> 'visitor';
const Controls=()=>null;
const api={
  async fetchWorkspacePieces(){return (await fetch('/fixture-workspace')).json();},
  async createWorkspacePiece(){return {slug:''};},
  async deleteWorkspacePiece(){}
};
function Preview(){
  const {slug}=useParams();
  const [data,setData]=useState<{view:{version:PieceDetail['version'];piece:{title:string}};record?:PieceDetail['additions']} | null>(null);
  useEffect(()=>{void fetch('/fixture-preview/'+slug).then(r=>r.json()).then(setData);},[slug]);
  const piece:PieceDetail|null=data ? {slug:slug!,title:data.view.piece.title,description:'',
    artist:{slug:'visitor',name:'Visitor'},version:data.view.version,additions:data.record} : null;
  return <><h1>Fork preview</h1>{piece && <PieceViewer piece={piece} Controls={Controls} standalone={false}
    DrawingSurface={DrawingSurface}/>}<pre data-testid="record">{JSON.stringify(data)}</pre></>;
}
function View(){
  const kind=new URLSearchParams(location.search).get('kind') ?? 'three';
  const [piece,setPiece]=useState<PieceDetail|null>(null);
  useEffect(()=>{void fetch('/fixture-piece?kind='+kind).then(r=>r.json()).then(setPiece);},[kind]);
  return piece && <PieceViewer piece={piece} Controls={Controls} standalone={false} signedIn
    ForkAction={ForkButton} DrawingSurface={DrawingSurface} ThreeEditor={ThreeEditor}
    hasLocalThree={slug=>Boolean(readLocalThree(slug))} getToken={token} captureAdditions={async()=>null}/>;
}
createRoot(document.getElementById('root')!).render(<BrowserRouter><Routes>
  <Route path="/workspace" element={<WorkspacePage api={api} Download={()=>null} NewPhoto={()=>null}/>}/>
  <Route path="/workspace/piece/:slug" element={<Preview/>}/>
  <Route path="*" element={<View/>}/>
</Routes></BrowserRouter>);
