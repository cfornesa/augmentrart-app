import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import PieceViewer from '../src/web/features/viewer/PieceViewer.js';
import ControlBar from '../src/web/features/controls/ControlBar.js';
import DrawingSurface from '../src/web/features/photo/DrawingSurface.js';
import { photoPiece } from '../src/core/photoPiece.js';

const version = photoPiece('a'.repeat(32), 'Photo').code;
const piece = { slug: 'fixture', title: 'Photo', description: '', artist: { slug: 'artist', name: 'Artist' },
  updatedAt: '', thumbnailUrl: null, version: { ...version, id: 1, versionNumber: 1 } };
createRoot(document.getElementById('root')!).render(<MemoryRouter>
  <main className="standalone-view"><PieceViewer piece={piece} Controls={ControlBar} DrawingSurface={DrawingSurface} standalone /></main>
</MemoryRouter>);
