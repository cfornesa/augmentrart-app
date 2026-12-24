import { useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { Link } from 'react-router';
type EditorState = { htmlCode: string; cssCode: string; generatedCode: string };

type Props = { moving?: string | null; onPlace?: (x: number, y: number) => void; onCancelMove?: () => void; title: string; srcDoc: string; hasEarlier: boolean; onUndo: () => void; onLeave: (event: MouseEvent<HTMLAnchorElement>) => void };

export default function EditorPreview({ title, srcDoc, hasEarlier, onUndo, onLeave, moving, onPlace, onCancelMove }: Props) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.source === frameRef.current?.contentWindow && event.data?.type === 'augmentrart:piece-error') setFailed(true);
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);
  useEffect(() => { setFailed(false); }, [srcDoc]);

  return <div className="editor-preview">
    <iframe ref={frameRef} title={`${title} preview`} srcDoc={srcDoc} sandbox="allow-scripts" />
    {moving && <button type="button" className="editor-preview__place" aria-label={`Place ${moving} on the piece`} tabIndex={-1}
      onClick={event => {
        const rect = event.currentTarget.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const percent = (value: number) => Math.max(0, Math.min(100, Math.round(value * 100)));
        onPlace?.(percent((event.clientX - rect.left) / rect.width), percent((event.clientY - rect.top) / rect.height));
      }} />}
    {moving && <button className="editor-preview__cancel" onClick={onCancelMove}>Cancel move</button>}
    {failed && <div className="editor-preview__error" role="alert"><p>This piece could not run.</p>{hasEarlier ? <button className="button" onClick={onUndo}>Undo</button> : <Link className="button" to="/workspace/create" onClick={onLeave}>Make another</Link>}</div>}
  </div>;
}
