import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import CollectionRoom from '../src/web/features/rooms/CollectionRoom.js';
import PieceViewer from '../src/web/features/viewer/PieceViewer.js';
import ControlBar from '../src/web/features/controls/ControlBar.js';
import DownloadButton from '../src/web/features/download/DownloadButton.js';

const piece = { slug: 'test-piece', title: 'Test piece', description: '', artist: { slug: 'artist', name: 'Artist' },
  version: { versionNumber: 1, htmlCode: '<meta name="augmentrart:download" content="on"><p>Art</p>', cssCode: '', generatedCode: '' } };
function Owner({ slug }: { slug: string }) {
  return <DownloadButton slug={slug} fetchFile={async () => new Blob(['test'])} />;
}
createRoot(document.getElementById('root')!).render(<MemoryRouter>
  {location.pathname === '/room-fixture' ? <CollectionRoom /> :
    <main className="standalone-view"><PieceViewer piece={piece} Controls={ControlBar} OwnerAction={Owner} standalone /></main>}
</MemoryRouter>);
