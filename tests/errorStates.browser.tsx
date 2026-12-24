import React from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Routes, Route } from 'react-router';
import PiecePage from '../src/web/screens/PiecePage';
import EmbedPage from '../src/web/features/embed/EmbedPage';
import ArtistWall from '../src/web/features/wall/ArtistWall';
import PieceFrame from '../src/web/components/PieceFrame';
import FilePicker from '../src/web/features/editor/FilePicker';

function Viewer({ piece }: { piece: Parameters<typeof PieceFrame>[0]['piece'] }) {
  return <PieceFrame piece={piece} />;
}
const Controls = () => null;
const microphone = { stop() {}, volume() {} };
function useMicrophone() { return { owner: microphone, controls: null }; }
createRoot(document.getElementById('root')!).render(
  <MemoryRouter initialEntries={[location.pathname]}>
    <Routes>
      <Route path="/piece/:slug" element={<PiecePage Controls={Controls} Viewer={Viewer} />} />
      <Route path="/embed/:slug" element={<EmbedPage />} />
      <Route path="/artist/:slug/wall" element={<ArtistWall useMicrophone={useMicrophone} />} />
      <Route path="/picker" element={<FilePicker loadPage={async () => ({ files: [], total: 0 })} files={null} failed disabled={false} refs={[]} refusal=""
        onPick={() => {}} onRefsChange={() => {}} onRetry={() => {}} onClose={() => {}} onLeave={() => {}} />} />
    </Routes>
  </MemoryRouter>
);
