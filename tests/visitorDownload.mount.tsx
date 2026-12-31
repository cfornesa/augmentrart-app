import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import PieceViewer from '../src/web/features/viewer/PieceViewer.js';
import ThreeEditor from '../src/web/features/additions/ThreeEditor.js';
import DrawingSurface from '../src/web/features/photo/DrawingSurface.js';
import VisitorDownload, { type VisitorDownloadProps } from '../src/web/features/download/VisitorDownload.js';
import { readLocalThree, readVisitorAssets } from '../src/web/features/additions/local.js';
import type { PieceDetail } from '../src/web/api.js';

const Controls = ({ download, capture }: { download?: React.ReactNode; capture(): void }) =>
  <div style={{position:"fixed", top:80, left:20, zIndex:9999}}>{download}<button onClick={capture}>Screenshot</button></div>;
const VisitorAction = (props: VisitorDownloadProps) => <VisitorDownload {...props} readAssets={readVisitorAssets} />;
const token = async () => null;
function Mount() {
  const [piece, setPiece] = useState<PieceDetail | null>(null);
  useEffect(() => { void fetch('/fixture-data?kind=' + new URLSearchParams(location.search).get('kind'))
    .then(r => r.json()).then(setPiece); }, []);
  return piece && <PieceViewer piece={piece} Controls={Controls} standalone={false} VisitorDownload={VisitorAction}
    DrawingSurface={DrawingSurface} ThreeEditor={ThreeEditor} getToken={token} captureAdditions={async () => null}
    hasLocalThree={slug => Boolean(readLocalThree(slug))} />;
}
createRoot(document.getElementById('root')!).render(<Mount />);
