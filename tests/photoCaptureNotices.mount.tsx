import { createRoot } from 'react-dom/client';
import DrawingSurface from '../src/web/features/photo/DrawingSurface.js';
import PieceFrame from '../src/web/components/PieceFrame.js';
import { useFrameCapture, ScreenshotButton } from '../src/web/components/WallOverlay.js';
import { photoPiece } from '../src/core/photoPiece.js';
import { useRef } from 'react';
const version = photoPiece('a'.repeat(32), 'Photo').code;
const piece = { slug: 'fixture', title: 'Photo', description: '', artist: { slug: 'artist', name: 'Artist' },
  updatedAt: '', thumbnailUrl: null, version: { ...version, id: 1, versionNumber: 1 } } as import('../src/web/api.js').PieceDetail;
function Fixture() {
  const frame = useRef<HTMLIFrameElement>(null);
  const shot = useFrameCapture(frame, piece.slug);
  return <><DrawingSurface piece={piece}><PieceFrame piece={piece} viewerFrame={frame} /></DrawingSurface>
    <ScreenshotButton {...shot} /></>;
}
createRoot(document.getElementById('root')!).render(<Fixture />);
