import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import CreatePage from '../src/web/features/create/CreatePage.js';
const api = { async fetchAiStatus() { return { configured: true, remainingToday: 10 }; }, async createAiPiece() { return { slug: 'test' }; } };
createRoot(document.getElementById('root')!).render(<MemoryRouter><CreatePage api={api} /></MemoryRouter>);
