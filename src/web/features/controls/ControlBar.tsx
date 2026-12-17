import { pieceControls } from '../../../core/pieceDownload';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

export default function ControlBar({ slug, standalone, fullscreen, toggleFullscreen, capture, capturing, captureFailed, love, download, resetView, instrumentControls }: {
  instrumentControls?: ReactNode;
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
  const controls = pieceControls(standalone ? (resetView ? 'gallery' : 'standalone') : 'regular');
  return <div className="control-bar" aria-label="Piece controls">
    {controls.includes('back') && <Link className="button--secondary" to={`/piece/${encodeURIComponent(slug)}`}>Back to piece</Link>}
    {controls.includes('open') && <Link className="button--secondary" to={`/view/${encodeURIComponent(slug)}`} target="_blank" rel="noreferrer">Open on its own ↗</Link>}
    {controls.includes('vr') && <Link className="button--secondary" to={`/view/${encodeURIComponent(slug)}?form=immersive`}>VR</Link>}
    {controls.includes('reset') && resetView && <button className="button--secondary" type="button" onClick={resetView}>Reset view</button>}
    {instrumentControls}
    {controls.includes('download') && download}
    {controls.includes('fullscreen') && <button className="button--secondary" type="button" onClick={toggleFullscreen}>{fullscreen ? 'Exit fullscreen' : 'Fullscreen'}</button>}
    {controls.includes('love') && love}
    {controls.includes('capture') && <button className="button--secondary" type="button" disabled={capturing} onClick={capture}>{capturing ? 'Taking picture…' : 'Take screenshot'}</button>}
    {captureFailed && <span role="status">No picture could be taken.</span>}
  </div>;
}
