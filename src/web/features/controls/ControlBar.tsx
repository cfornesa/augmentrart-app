import type { ReactNode } from 'react';
import { Link } from 'react-router';

export default function ControlBar({ slug, standalone, fullscreen, toggleFullscreen, capture, capturing, captureFailed, love, download, resetView }: {
  resetView?(): void;
  slug: string;
  standalone: boolean;
  fullscreen: boolean;
  toggleFullscreen(): void;
  capture(): void;
  capturing: boolean;
  captureFailed: boolean;
  love?: ReactNode;
  download?: ReactNode;
}) {
  return <div className="control-bar" aria-label="Piece controls">
    {standalone
      ? <Link className="button--secondary" to={`/piece/${encodeURIComponent(slug)}`}>Back to piece</Link>
      : <><Link className="button--secondary" to={`/view/${encodeURIComponent(slug)}`} target="_blank" rel="noreferrer">Open on its own ↗</Link>
        <Link className="button--secondary" to={`/view/${encodeURIComponent(slug)}?form=immersive`}>VR</Link></>}
    {resetView && <button className="button--secondary" type="button" onClick={resetView}>Reset view</button>}
    {download}
    <button className="button--secondary" type="button" onClick={toggleFullscreen}>{fullscreen ? 'Exit fullscreen' : 'Fullscreen'}</button>
    {love}
    <button className="button--secondary" type="button" disabled={capturing} onClick={capture}>{capturing ? 'Taking picture…' : 'Take screenshot'}</button>
    {captureFailed && <span role="status">No picture could be taken.</span>}
  </div>;
}
