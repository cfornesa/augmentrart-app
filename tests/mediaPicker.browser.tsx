import React from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Routes, Route } from 'react-router';
import EditorPreview from '../src/web/features/editor/EditorPreview.js';
import EditorPage from '../src/web/features/editor/EditorPage.js';
import MediaPicker from '../src/web/components/MediaPicker.js';
import { applyPlacement } from '../src/core/mediaPlacement.js';
import { previewDocument } from '../src/web/features/editor/previewDocument.js';
import { MediaSaveError } from '../src/web/features/editor/editorApi.js';
import { addedMediaIds, incompatibleMedia, type MediaRef } from '../src/core/mediaRules.js';

const files = [
  { id: 'a'.repeat(32), name: 'cloud.png', title: 'Cloud', altText: 'A cloud', role: 'image' as const, state: 'ready' as const, access: '' },
  { id: 'b'.repeat(32), name: 'moon.glb', title: 'Moon', altText: 'A moon', role: 'model' as const, state: 'ready' as const, access: '' },
  { id: 'c'.repeat(32), name: 'draft.png', title: null, altText: null, role: 'image' as const, state: 'draft' as const, access: '' },
  { id: 'd'.repeat(32), name: 'sound.wav', title: null, altText: null, role: 'audio' as const, state: 'ready' as const, access: '' },
  ...Array.from({ length: 499 }, (_, i) => ({ id: (i + 3).toString(16).padStart(32, '0'), name: `picture-${i + 3}.png`, title: `Picture ${i + 3}`, altText: 'Picture', role: 'image' as const, state: 'ready' as const, access: '9999999999999.test' })),
  ...Array.from({ length: 101 }, (_, i) => ({ id: 'e' + (i + 1).toString(16).padStart(31, '0'), name: `audio-${i + 1}.wav`, title: null, altText: null, role: 'audio' as const, state: 'ready' as const, access: '9999999999999.test' })),
];
const code = { htmlCode: '<h1>Flat</h1>', cssCode: '', generatedCode: '' };
const lastId = (501).toString(16).padStart(32, '0');
const long = location.search === '?long';
const unsupported = location.search === '?unsupported';
if (unsupported) code.cssCode = 'body{background-image:url(/files/' + files[0]!.id + ')}';
if (long) code.htmlCode = `<div id="augmentrart-settings" data-recurring-audio="/files/e${(101).toString(16).padStart(31, '0')}" hidden></div><img src="/files/${lastId}">`;
let view = { piece: { slug: 'test', title: 'Test', status: 'draft' as const },
  version: { ...code, id: 1, versionNumber: 1, mediaRefs: (long ? [{ fileId: lastId, intent: 'Last picture', sortOrder: 0 }] : unsupported ? [{ fileId: files[0]!.id, intent: 'Cloud', sortOrder: 0 }] : []) as MediaRef[] },
  versions: [{ ...code, id: 1, versionNumber: 1, parentVersionId: null as number | null, createdAt: new Date(0).toISOString() }] };
const api = {
  files: async (_token: string, query: import('../src/web/components/MediaPicker.js').PickerQuery) => {
    const filtered = files.filter(file => (!query.ids || query.ids.includes(file.id)) &&
      (!query.kind || file.role === query.kind || (query.kind === 'image,model' && file.role !== 'audio')) &&
      (!query.state || file.state === query.state) && (!query.q || (file.title ?? file.name).toLowerCase().includes(query.q.toLowerCase())));
    return { files: filtered.slice(query.offset ?? 0, (query.offset ?? 0) + (query.ids ? 100 : query.limit ?? 24)), total: filtered.length };
  }, read: async () => view, rename: async () => ({ piece: view.piece }),
  aiStatus: async () => ({ configured: true, remainingToday: 37 }),
  save: async (_token: string, _slug: string, _base: number, next: typeof code, refs: MediaRef[]) => {
    const added = addedMediaIds(refs, view.version.mediaRefs);
    const problem = incompatibleMedia(view.version, next, files.filter(file => added.includes(file.id) && file.role !== 'audio')
      .map(file => ({ fileId: file.id, title: file.title ?? file.name, role: file.role as 'image' | 'model' })));
    if (problem) throw new MediaSaveError(problem);
    view = { ...view, version: { ...applyPlacement(next, refs), id: view.version.id + 1, versionNumber: view.version.versionNumber + 1, mediaRefs: refs } };
    return view;
  },
  edit: async () => view, undo: async () => view, restore: async () => view, remove: async () => {}, repairClicks: async () => view,
};
const empty = () => null;
const preview = ({ srcDoc }: { srcDoc: string }) => <iframe title="Piece preview" sandbox="allow-scripts" srcDoc={srcDoc} />;
const thumbnails = { capture: async () => null, url: async () => null };
const props = { api, Picker: MediaPicker, Preview: EditorPreview, Tile: empty, thumbnails, makePreviewDocument: previewDocument };
createRoot(document.getElementById('root')!).render(<MemoryRouter initialEntries={[location.pathname]}><Routes>
  <Route path="/workspace/piece/:slug" element={<EditorPage {...props} />} />
</Routes></MemoryRouter>);
