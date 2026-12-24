import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import AdminPage from '../src/web/features/admin/AdminPage.js';
import { ROOM_LOOK_DEFAULTS } from '../src/core/roomLook.js';

const api = {
  getRoomLook: async () => ROOM_LOOK_DEFAULTS,
  saveRoomLook: async () => ROOM_LOOK_DEFAULTS,
  check: async () => ({ admin: true as const }),
  lists: async () => ({ artists: [], pieces: [], posts: [] }),
  setPostDeleted: async () => { throw new Error(); },
  setArtistDeleted: async () => { throw new Error(); },
  setPieceDeleted: async () => { throw new Error(); },
};
createRoot(document.getElementById('root')!).render(<MemoryRouter>
  <AdminPage api={api} backfill={async source => {
    if (typeof source !== 'function') throw new Error('Expected token source');
    return { saved: 2, skipped: 1, failures: [{ title: 'Quiet Night Sky', cause: 'No image' }], stoppedEarly: true };
  }} />
</MemoryRouter>);
