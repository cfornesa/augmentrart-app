import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import PieceViewer from '../src/web/features/viewer/PieceViewer.js';
import ControlBar from '../src/web/features/controls/ControlBar.js';
import DrawingSurface from '../src/web/features/photo/DrawingSurface.js';
import { photoPiece } from '../src/core/photoPiece.js';
import type { PieceDetail } from '../src/web/api.js';

const params = new URLSearchParams(location.search);
const kind = params.get('kind');
const version = photoPiece('1'.repeat(32), 'Photo').code;
if (params.has('denied')) version.htmlCode = version.htmlCode.replace('data-drawing="anyone"', 'data-drawing="off"');
if (kind === 'code' || kind === '3d') {
  version.htmlCode = '<div id="augmentrart-settings" data-piece-kind="' + (kind === '3d' ? '3d' : '2d') + '"></div>' +
    (kind === '3d' ? '<script>/* THREE.Scene */</script>' : '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="30"/></svg>');
}
const piece = { slug: 'fixture', title: 'Fixture', description: '', artist: { slug: 'artist', name: 'Artist' },
  updatedAt: '', thumbnailUrl: null, version: { ...version, versionNumber: 1 } } as PieceDetail;
createRoot(document.getElementById('root')!).render(<BrowserRouter><main className={params.has('form') ? 'standalone-view' : 'piece-page'}>
  <PieceViewer piece={piece} Controls={ControlBar} DrawingSurface={DrawingSurface}
    mayEdit={!params.has('denied')} standalone={params.has('form')} />
</main></BrowserRouter>);
