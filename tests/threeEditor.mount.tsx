import { createRoot } from 'react-dom/client';
import { useRef, useState } from 'react';
import ThreeEditor from '../src/web/features/additions/ThreeEditor.js';
import type { PieceDetail } from '../src/web/api.js';
const scene = new URLSearchParams(location.search).get('scene') === 'global';
const piece: PieceDetail = { slug:'fixture',title:'Fixture',description:'',artist:{slug:'artist',name:'Artist'},
  version:{versionNumber:1,htmlCode:scene ? '<script src="/fixture-three.js"></script><script>const s=new THREE.Scene(),r=new THREE.WebGLRenderer({preserveDrawingBuffer:true}),c=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,.1,100);c.position.z=5;document.body.append(r.domElement);r.setSize(innerWidth,innerHeight);r.setAnimationLoop(()=>r.render(s,c));</script>' : '<div>Platform</div>',cssCode:'',generatedCode:''} };
function Mount() {
  const frame=useRef<HTMLIFrameElement>(null);
  const [editing,setEditing]=useState(true),[controls,setControls]=useState(true);
  return <><header style={{position:"relative",zIndex:10}}><button onClick={()=>setEditing(v=>!v)}>Editor</button><button onClick={()=>setControls(v=>!v)}>Controls</button></header>
    <ThreeEditor piece={piece} frame={frame} editing={editing&&controls} controls={controls} resetKey={0}
      getToken={token} capture={capture} /></>;
}
const token=async()=> 'fixture';
const capture=async()=>null;
createRoot(document.getElementById('root')!).render(<Mount/>);
