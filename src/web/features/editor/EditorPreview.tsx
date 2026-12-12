import { useEffect, useRef, useState } from 'react';
type EditorState = { htmlCode: string; cssCode: string; generatedCode: string };

export default function EditorPreview({ title, srcDoc, onUndo }: { title: string; srcDoc: string; onUndo: () => void }) {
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
    {failed && <div className="editor-preview__error" role="alert"><p>This piece could not run.</p><button className="button" onClick={onUndo}>Undo</button><button className="button--secondary" onClick={() => { setFailed(false); setRetry((value) => value + 1); }}>Try again</button></div>}
  </div>;
}
