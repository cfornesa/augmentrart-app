import { useState, type RefObject } from 'react';
import { additionFileIds, type AdditionRecord } from '../../../core/pieceAdditions.js';
import { FULL_SELECTION, selectionCode } from '../../../core/downloadBundle.js';
import { apiFetch } from '../../request.js';

export type VisitorDownloadProps = {
  slug: string;
  frame: RefObject<HTMLIFrameElement | null>;
  record: RefObject<AdditionRecord | null>;
  capture: () => void;
};

export default function VisitorDownload({ slug, frame, record, capture, readAssets }: VisitorDownloadProps & {
  readAssets: (slug: string, ids: string[]) => Promise<Record<string, string>>;
}) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function download() {
    setBusy(true); setFailed(false);
    try {
      const current = record.current;
      const assets = current ? await readAssets(slug, additionFileIds(current)) : {};
      const canvas = frame.current?.closest('.photo-drawing-frame')?.querySelector<HTMLCanvasElement>('.photo-drawing-canvas');
      const drawing = canvas?.toDataURL('image/png').split(',')[1];
      const background = frame.current?.closest('.photo-drawing-frame')?.querySelector<HTMLElement>('[data-photo-background]')?.dataset;
      const response = await apiFetch('/api/download/visitor/' + encodeURIComponent(slug), undefined, 'POST', {
        record: current, assets, drawing,
        background: background ? { colour: background.photoBackground, opacity: Number(background.photoOpacity) } : undefined,
        options: { view: new URLSearchParams(location.search).get('form') === 'immersive' ? 'immersive' :
          location.pathname.startsWith('/view/') ? 'standalone' : 'regular', selection: selectionCode(FULL_SELECTION) },
      });
      if (!response.ok) throw new Error('Download failed');
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = url; link.download = slug + '.zip';
      document.body.append(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      capture();
    } catch { setFailed(true); }
    finally { setBusy(false); }
  }
  return <span className="room-download"><button type="button" disabled={busy} onClick={() => void download()}>
    {busy ? 'Downloading…' : 'Download piece'}</button>
    {failed && <span role="alert">Could not download this piece. Try again.</span>}</span>;
}
