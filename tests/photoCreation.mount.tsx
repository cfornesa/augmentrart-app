import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { useEffect, useRef, useState } from 'react';
import { NewPhotoPiece } from '../src/web/features/photo/PhotoPicker.js';
import ControlBar from '../src/web/features/controls/ControlBar.js';
import DownloadButton from '../src/web/features/download/DownloadButton.js';

function Fixture() {
  const viewer = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [picking, setPicking] = useState(true);
  useEffect(() => {
    const changed = () => setExpanded(document.fullscreenElement === viewer.current);
    document.addEventListener('fullscreenchange', changed);
    return () => document.removeEventListener('fullscreenchange', changed);
  }, []);
  function toggle() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void viewer.current?.requestFullscreen();
  }
  return <MemoryRouter>
    {picking && <NewPhotoPiece onCreated={slug => { window.location.hash = slug; }} onClose={() => setPicking(false)} />}
    <div ref={viewer} className={`piece-viewer piece-viewer--standalone${expanded ? ' piece-viewer--fullscreen' : ''}`}
      style={{ position: 'relative', width: '100%', height: 200 }}>
      <ControlBar slug="fixture" standalone fullscreen={expanded} toggleFullscreen={toggle} capture={() => {}}
        capturing={false} captureFailed={false}
        download={<DownloadButton slug="fixture" fetchFile={async () => new Blob()} />} />
    </div>
  </MemoryRouter>;
}
createRoot(document.getElementById('root')!).render(<Fixture />);
