import { createRoot } from 'react-dom/client';
import PieceViewer from '../src/web/features/viewer/PieceViewer.js';
import DrawingSurface from '../src/web/features/photo/DrawingSurface.js';
import { p5Template } from '../src/core/templates/p5.js';
import { writeSetting } from '../src/core/pieceRegistry.js';
import VisitorDownload, { type VisitorDownloadProps } from '../src/web/features/download/VisitorDownload.js';
import type { ControlProps } from '../src/web/screens/PiecePage.js';
import type { PieceDetail } from '../src/web/api.js';

const params = new URLSearchParams(location.search);
const kind = params.get('kind') ?? 'html';
const artist = params.get('role') !== 'visitor';
const code = kind === 'p5' ? p5Template : {
  htmlCode: '<button id="piece-button" style="position:fixed;top:10px;left:10px">Piece button</button><script>document.querySelector("button").onclick=()=>parent.postMessage({type:"piece-click"},"*")</script>',
  cssCode: 'html,body{background:#224466}', generatedCode: ''
};
const piece: PieceDetail = { slug: kind, title: kind, description: '', artist: {slug:'artist',name:'Artist'},
  version: {versionNumber:1, htmlCode: writeSetting(writeSetting(code.htmlCode,'anyone','drawing'),'on','visitor-download'), cssCode: code.cssCode, generatedCode: code.generatedCode} };
function Controls({ capture, captureFailed, download }: ControlProps) { return <><button style={{position:"fixed",bottom:0,left:0,zIndex:20}} onClick={capture}>Take screenshot</button>{download}{captureFailed && <p>Capture failed</p>}</>; }
function Download(props: VisitorDownloadProps) { return <VisitorDownload {...props} readAssets={async()=>({})} />; }
const viewer = <PieceViewer piece={piece} Controls={Controls}
  standalone={params.get('view') === '1'} DrawingSurface={DrawingSurface} mayEdit={artist} signedIn
  VisitorDownload={Download} getToken={async()=> 'fixture'} />;
createRoot(document.getElementById('root')!).render(params.get('view') === '1' ? <main className="standalone-view">{viewer}</main> : viewer);
