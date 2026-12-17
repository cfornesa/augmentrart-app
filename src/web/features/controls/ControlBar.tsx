import type { ReactNode } from 'react';

export default function ControlBar({ renderUrl, fullscreen, toggleFullscreen, capture, capturing, captureFailed, love, download }: {
  renderUrl: string;
  fullscreen: boolean;
  toggleFullscreen(): void;
  capture(): void;
  capturing: boolean;
  captureFailed: boolean;
  love?: ReactNode;
  download?: ReactNode;
}) {
  return <div className="control-bar" aria-label="Piece controls">
    <a className="button--secondary" href={renderUrl} target="_blank" rel="noreferrer">Open on its own ↗</a>
    {download}
    <button className="button--secondary" type="button" onClick={toggleFullscreen}>{fullscreen ? 'Exit fullscreen' : 'Fullscreen'}</button>
    {love}
    <button className="button--secondary" type="button" disabled={capturing} onClick={capture}>{capturing ? 'Taking picture…' : 'Take screenshot'}</button>
    {captureFailed && <span role="status">No picture could be taken.</span>}
  </div>;
}
