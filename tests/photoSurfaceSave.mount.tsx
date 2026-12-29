import { createRoot } from 'react-dom/client';
import DrawingSurface from '../src/web/features/photo/DrawingSurface.js';
import { photoPiece } from '../src/core/photoPiece.js';

const version = photoPiece('a'.repeat(32), 'Photo').code;
const piece = { slug: 'fixture', title: 'Photo', description: '', artist: { slug: 'artist', name: 'Artist' },
  updatedAt: '', thumbnailUrl: null, version: { ...version, id: 1, versionNumber: 1 } };
const root = createRoot(document.getElementById('root')!);
function render() { root.render(
  <DrawingSurface piece={piece as import('../src/web/api.js').PieceDetail}>
    <div className="piece-frame-wrap"><iframe className="piece-frame" title="Photo"
      srcDoc={'<img src="/files/' + 'a'.repeat(32) + '" style="position:fixed;inset:0;width:100%;height:100%;object-fit:contain">'} /></div>
  </DrawingSurface>
); }
window.addEventListener('fixture:auth-refresh', render);
render();
