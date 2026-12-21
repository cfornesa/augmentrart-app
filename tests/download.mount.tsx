import { createRoot } from 'react-dom/client';
import DownloadButton from '../src/web/features/download/DownloadButton.js';
import { fetchPieceFile } from '../src/web/features/download/downloadApi.js';
createRoot(document.getElementById('root')!).render(<DownloadButton slug="test-piece" fetchFile={fetchPieceFile} />);
