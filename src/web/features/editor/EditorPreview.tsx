import { useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { Link } from 'react-router';
type EditorState = { htmlCode: string; cssCode: string; generatedCode: string };

type Props = { title: string; srcDoc: string; hasEarlier: boolean; onUndo: () => void; onLeave: (event: MouseEvent<HTMLAnchorElement>) => void };

export default function EditorPreview({ title, srcDoc, hasEarlier, onUndo, onLeave }: Props) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.source === frameRef.current?.contentWindow && event.data?.type === 'augmentrart:piece-error') setFailed(true);
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);
  useEffect(() => { setFailed(false); }, [srcDoc]);

  return <div className="editor-preview">
    <iframe key={retry} ref={frameRef} title={`${title} preview`} srcDoc={srcDoc} sandbox="allow-scripts" />
    {failed && <div className="editor-preview__error" role="alert"><p>This piece could not run.</p>{hasEarlier ? <button className="button" onClick={onUndo}>Undo</button> : <Link className="button" to="/workspace/create" onClick={onLeave}>Make another</Link>}<button className="button--secondary" onClick={() => { setFailed(false); setRetry((value) => value + 1); }}>Try again</button></div>}
  </div>;
}
