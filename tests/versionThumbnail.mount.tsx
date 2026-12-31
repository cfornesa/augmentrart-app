import { createRoot } from 'react-dom/client';
import { MemoryRouter, Routes, Route } from 'react-router';
import EditorPage from '../src/web/features/editor/EditorPage.js';
import { editorApi } from '../src/web/features/editor/editorApi.js';
import { thumbnailApi } from '../src/web/features/thumbnails/thumbnailApi.js';
const Empty = () => null;
createRoot(document.getElementById('root')!).render(
  <MemoryRouter initialEntries={['/edit/fixture']}><Routes><Route path="/edit/:slug" element={
    <EditorPage api={editorApi} thumbnails={thumbnailApi} Preview={Empty} Picker={Empty}
      Tile={Empty} makePreviewDocument={() => ''} />
  } /></Routes></MemoryRouter>
);
