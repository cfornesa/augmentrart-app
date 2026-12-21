import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { buildPieceDocument } from '../../core/pieceDocument';
import type { PieceDetail } from '../api';

interface PieceFrameProps {
  piece: PieceDetail;
  viewerFrame?: RefObject<HTMLIFrameElement | null>;
}

export default function PieceFrame({ piece, viewerFrame }: PieceFrameProps) {
  const localFrame = useRef<HTMLIFrameElement>(null);
  const frameRef = viewerFrame ?? localFrame;
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);
  const srcDoc = buildPieceDocument({ title: piece.title, version: piece.version, thumbnailCapture: Boolean(viewerFrame) });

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

  function tryAgain() {
    setFailed(false);
    setReload((current) => current + 1);
  }

  return (
    <div className="piece-frame-wrap">
      <iframe
        key={reload}
        ref={frameRef}
        className="piece-frame"
        title={piece.title}
        srcDoc={srcDoc}
        sandbox="allow-scripts"
      />
      {failed && (
        <div className="piece-frame-error" role="alert">
          <p>This piece could not run.</p>
          <button className="button" type="button" onClick={tryAgain}>Try again</button>
          <a className="button button--secondary" href={'/workspace/piece/' + encodeURIComponent(piece.slug)}>Open editor to restore a version</a>
          <a className="button button--secondary" href="/">Back to the universe</a>
        </div>
      )}
    </div>
  );
}
