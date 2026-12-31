import { createRoot } from 'react-dom/client';
import { useState } from 'react';
import PieceViewer from '../src/web/features/viewer/PieceViewer.js';
import { readLocalThree } from '../src/web/features/additions/local.js';
import ThreeEditor from '../src/web/features/additions/ThreeEditor.js';
import { insert, threeSession } from '../src/core/threeSession.js';
import { writeSetting } from '../src/core/pieceRegistry.js';
import type { PieceDetail } from '../src/web/api.js';
const params=new URLSearchParams(location.search);
const token=async()=>params.has('signed')?'visitor':null;
const capture=async()=>null;
const Controls=()=>null;
function Mount(){
  const [on,setOn]=useState(!params.has('off'));
  const [artist,setArtist]=useState(false);
  let html='<div id="augmentrart-settings"></div>';
  html=writeSetting(html,'3d','piece-kind');
  html=writeSetting(html,on?'on':'off','visitor-editing');
  const piece:PieceDetail={slug:'fixture',title:'Fixture',description:'',artist:{slug:'artist',name:'Artist'},
    version:{versionNumber:1,htmlCode:html,cssCode:'',generatedCode:''},
    additions:insert(threeSession(),'cube',[0,0,0]).record};
  return <><button onClick={()=>setOn(v=>!v)}>Toggle permission</button>
    <button onClick={()=>setArtist(v=>!v)}>Toggle artist</button>
    <PieceViewer piece={piece} Controls={Controls} standalone={false} mayEdit={artist} ThreeEditor={ThreeEditor}
      getToken={token} captureAdditions={capture} hasLocalThree={slug=>Boolean(readLocalThree(slug))}/></>;
}
createRoot(document.getElementById('root')!).render(<Mount/>);
