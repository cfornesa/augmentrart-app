import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { OwnerAtmosphereSettings } from '../src/web/features/rooms/CollectionRoom.js';
import SiteHeader from '../src/web/components/SiteHeader.js';
import WallOverlay, { ViewingContext } from '../src/web/components/WallOverlay.js';
import { lazy, Suspense, useState } from 'react';
import CollectionRoom from '../src/web/features/rooms/CollectionRoom.js';
import PieceViewer from '../src/web/features/viewer/PieceViewer.js';
import ControlBar from '../src/web/features/controls/ControlBar.js';
import DownloadButton, { DownloadOptions } from '../src/web/features/download/DownloadButton.js';

const piece = { slug: 'test-piece', title: 'Test piece', description: '', artist: { slug: 'artist', name: 'Artist' },
  version: { versionNumber: 1, htmlCode: '<meta name="augmentrart:download" content="on"><p>Art</p>', cssCode: '', generatedCode: '' } };
function Owner({ slug }: { slug: string }) {
  return <DownloadButton slug={slug} fetchFile={async () => new Blob(['test'])} />;
}
const FixtureAccount = lazy(() => import('../src/web/features/identity/AccountPage.js'));
const profile = { slug: 'artist', name: 'Artist', bio: '', directoryListed: false, photoPublic: false, photoUrl: null, accent: null };
const fetchProfile = async () => profile;
const saveProfile = async (_token: string, value: typeof profile) => value;
function ChromeFixture() {
  const [index, setIndex] = useState<number | null>(null);
  const [sound, setSound] = useState({ engineOn: false, muted: false, volume: 0.7 });
  const [selection, setSelection] = useState({ keyboard: true, theremin: true, voices: true, camera: true });
  return <ViewingContext.Provider value={{ Header: SiteHeader }}>
    <SiteHeader />
    <main className="room-page">
      <OwnerAtmosphereSettings slug="artist" onChange={() => {}} />
      <section className="admin page-shell"><h1>Admin</h1></section>
      <button onClick={() => setIndex(1)}>Open exhibit</button>
      <div data-fixture-download><DownloadOptions parts={null} surface="regular" selection={selection}
        change={setSelection} download={() => {}} busy={false} failed={false} /></div>
      <Suspense><FixtureAccount fetchProfile={fetchProfile} saveProfile={saveProfile} /></Suspense>
    </main>
    {index !== null && <WallOverlay pieces={[{ ...piece, updatedAt: '', thumbnailUrl: null },
      { ...piece, slug: 'second', title: 'Second', updatedAt: '', thumbnailUrl: null },
      { ...piece, slug: 'third', title: 'Third', updatedAt: '', thumbnailUrl: null }]}
      index={index} select={setIndex} close={() => setIndex(null)} sound={sound} change={setSound}
      renderFrame={() => <p>Artwork</p>} />}
  </ViewingContext.Provider>;
}
createRoot(document.getElementById('root')!).render(<MemoryRouter>
  {location.pathname === '/chrome-fixture' ? <ChromeFixture /> : location.pathname === '/room-fixture' ? <CollectionRoom /> :
    <main className="standalone-view"><PieceViewer piece={piece} Controls={ControlBar} OwnerAction={Owner} standalone /></main>}
</MemoryRouter>);
