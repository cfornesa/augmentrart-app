import { SurfaceCanvas } from './SurfaceCanvas.js';
import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { PHOTO_CAPTURE_SCRIPT } from '../../core/photoPiece.js';
import { readSetting } from '../../core/pieceRegistry.js';
import { buildPieceDocument } from '../../core/pieceDocument';
import type { PieceDetail } from '../api';

interface PieceFrameProps {
  piece: PieceDetail;
  hideSurface?: boolean;
  viewerFrame?: RefObject<HTMLIFrameElement | null>;
}

export default function PieceFrame({ piece, viewerFrame, hideSurface }: PieceFrameProps) {
  const localFrame = useRef<HTMLIFrameElement>(null);
  const frameRef = viewerFrame ?? localFrame;
  const [failed, setFailed] = useState(false);
  const photoCapture = Boolean(viewerFrame) && readSetting(piece.version.htmlCode, 'piece-type') === 'photo';
  const document = buildPieceDocument({ title: piece.title, version: piece.version, additions: piece.additions, surface: hideSurface ? undefined : piece.surface, pageSurface: Boolean(viewerFrame), thumbnailCapture: Boolean(viewerFrame) && !photoCapture });
  const srcDoc = photoCapture ? document.replace('</body>', '<script>' + PHOTO_CAPTURE_SCRIPT + '</script></body>') : document;

  useLayoutEffect(() => {
    function onMessage(event: MessageEvent) {
      if (
        event.source === frameRef.current?.contentWindow &&
        event.data?.type === 'augmentrart:piece-error'
      ) {
        setFailed(true);
      }
    }

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [frameRef]);

  return (
    <div className="piece-frame-wrap">
      <iframe
        ref={frameRef}
        className="piece-frame"
        title={piece.title}
        srcDoc={srcDoc}
        sandbox="allow-scripts"
      />
      {viewerFrame && !hideSurface && <SurfaceCanvas surface={piece.surface} />}
      {failed && (
        <div className="piece-frame-error" role="alert">
          <p>This piece could not run.</p>
          <a className="button button--secondary" href={'/workspace/piece/' + encodeURIComponent(piece.slug)}>Open editor to restore a version</a>
          <a className="button button--secondary" href="/">Back to the universe</a>
        </div>
      )}
    </div>
  );
}
