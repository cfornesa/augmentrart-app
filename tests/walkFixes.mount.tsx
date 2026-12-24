import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router';
import EditorPage from '../src/web/features/editor/EditorPage.js';
import { DuplicatePieceTitleError } from '../src/web/features/editor/editorApi.js';
import PublishPage from '../src/web/features/publishing/PublishPage.js';
import CreatePage from '../src/web/features/create/CreatePage.js';

function Preview() { return <div aria-label="Preview" />; }
function Picker() { return null; }
function Tile() { return <div />; }
const version = { id: 1, versionNumber: 1, parentVersionId: null, createdAt: new Date(0).toISOString(), htmlCode: '<main>Piece</main>', cssCode: '', generatedCode: '', mediaRefs: [] };

const editorApi = {
  files: async () => ({ files: [], total: 0 }),
  read: async () => ({ piece: { slug: 'test', title: 'Current title', status: 'draft' as const }, version, versions: [version] }),
  rename: async (_token: string, _slug: string, title: string) => { throw new DuplicatePieceTitleError(title); },
  save: async () => { throw new Error('unused'); }, edit: async () => { throw new Error('unused'); }, undo: async () => { throw new Error('unused'); },
  restore: async () => { throw new Error('unused'); }, remove: async () => {}, aiStatus: async () => ({ configured: false }), repairClicks: async () => { throw new Error('unused'); },
};
const publishingApi = {
  read: async () => ({ slug: 'test', title: 'Current title', description: '', status: 'draft' as const }),
  changeStatus: async (_token: string, _slug: string, to: 'draft' | 'active' | 'archived') => ({ slug: 'test', title: 'Current title', description: '', status: to }),
  saveDescription: async () => ({ slug: 'test', title: 'Current title', description: '', status: 'draft' as const }),
};
const mode = new URLSearchParams(window.location.search).get('capture');
const manyIds = Array.from({ length: 101 }, (_, i) => i.toString(16).padStart(32, '0'));
const captureServices = {
  read: async () => ({ piece: { title: 'Current title' }, version: mode === 'many'
    ? { ...version, htmlCode: manyIds.map(id => '<img src="/files/' + id + '">').join('') } : version }),
  files: async (_token: string, query: { ids?: string[] }) => {
    if ((query.ids?.length ?? 0) > 100) throw new Error('Too many IDs');
    return { files: (query.ids ?? []).map(id => ({ id, access: 'access' })) };
  },
  capture: async (_token: string, _id: number, _code: unknown, _title: string, access: Record<string, string>) => {
    await new Promise(resolve => window.setTimeout(resolve, 350));
    if (mode === 'many' && Object.keys(access).length !== 101) throw new Error('Missing files');
    if (mode === 'tile') return 'title-tile:thumbnail-id';
    if (mode === 'failure') return null;
    if (mode === 'timeout') throw new Error('Capture timed out');
    return 'thumbnail-id';
  },
};

createRoot(document.getElementById('root')!).render(<MemoryRouter initialEntries={[window.location.pathname]}>
  <Routes>
    <Route path="/workspace/piece/test" element={<EditorPage api={editorApi} Preview={Preview} Picker={Picker} makePreviewDocument={() => ''} thumbnails={{ capture: async () => null, url: async () => null }} Tile={Tile} />} />
    <Route path="/workspace/piece/test/publish" element={<PublishPage api={publishingApi} captureServices={captureServices} />} />
    <Route path="/workspace/create" element={<CreatePage api={{ fetchAiStatus: async () => ({ configured: true, remainingToday: 7 }), createAiPiece: async () => ({ slug: 'created' }) }} />} />
  </Routes>
</MemoryRouter>);
