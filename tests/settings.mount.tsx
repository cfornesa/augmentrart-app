import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import CollectionRoom from '../src/web/features/rooms/CollectionRoom.js';
import PieceViewer from '../src/web/features/viewer/PieceViewer.js';
import ControlBar from '../src/web/features/controls/ControlBar.js';
import { writeSetting } from '../src/core/pieceRegistry.js';

let html = '<main>Art</main><model-viewer></model-viewer>';
for (const [key, value] of [['instrument', 'synth'], ['mic', 'on'], ['camera-overlay', 'on'], ['piece-kind', '3d']] as const)
  html = writeSetting(html, value, key);
const piece = { slug: 'test-piece', title: 'Test piece', description: '', artist: { slug: 'artist', name: 'Artist' },
  updatedAt: '', thumbnailUrl: null, version: { versionNumber: 1, htmlCode: html, cssCode: '', generatedCode: "var model=document.querySelector('model-viewer');model.cameraOrbit='0rad 1rad 4m';model.getCameraOrbit=function(){var a=this.cameraOrbit.split(' ');return {theta:parseFloat(a[0]),phi:parseFloat(a[1]),radius:parseFloat(a[2])}};"  } };
createRoot(document.getElementById('root')!).render(<MemoryRouter>
  {location.pathname === '/room' ? <CollectionRoom /> :
    <main className="standalone-view"><PieceViewer piece={piece} Controls={ControlBar} standalone /></main>}
</MemoryRouter>);
