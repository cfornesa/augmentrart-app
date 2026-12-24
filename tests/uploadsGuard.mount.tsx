import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router';
import UploadsPage from '../src/web/features/uploads/UploadsPage.js';

const api = {
  fetchUploads: async () => [],
  uploadFile: async () => {},
};

createRoot(document.getElementById('root')!).render(<MemoryRouter initialEntries={['/workspace/uploads']}>
  <Routes><Route path="/workspace/uploads" element={<UploadsPage api={api} />} /></Routes>
</MemoryRouter>);
