import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import PieceViewer from '../src/web/features/viewer/PieceViewer.js';
import type { PieceDetail } from '../src/web/api.js';

const kind = new URLSearchParams(location.search).get('kind');
const code = kind === 'aframe' ? `<a-scene></a-scene><script>
const obj={position:{x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z})}},rotation:{x:0,y:0,z:0}};
const controls={yawObject:{rotation:{y:0}},pitchObject:{rotation:{x:0,z:0}}};
document.querySelector('a-scene').camera={el:{hasAttribute:()=>false,object3D:obj,components:{'look-controls':controls}}};
window.controls=controls;
</script>` : kind === 'three' ? `<script>
// THREE.Scene fixture
class Camera {constructor(){this.isPerspectiveCamera=true;this.position={x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z})}};this.rotation={x:0,y:0,z:0};this.fov=60}updateMatrixWorld(){} updateProjectionMatrix(){}}
window.THREE={Camera};window.camera=new Camera();camera.updateMatrixWorld();
</script>` : kind === 'interactive' ? '<canvas></canvas><button id="art" onclick="this.textContent=String(Number(this.textContent)+1)">0</button><script>document.querySelector("canvas").getContext("2d"); document.querySelector("canvas").addEventListener("pointerdown",()=>{});</script>' : '<p>Art</p>';
const piece: PieceDetail = { slug: 'sample', title: 'Sample', description: '', artist: { slug: 'artist', name: 'Artist' }, version: { versionNumber: 1, htmlCode: code, cssCode: '', generatedCode: '' } };
createRoot(document.getElementById('root')!).render(<BrowserRouter><PieceViewer piece={piece} standalone Controls={() => null} /></BrowserRouter>);
