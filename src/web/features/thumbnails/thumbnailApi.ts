import { buildPieceDocument } from '../../../core/pieceDocument.js';
import { addFileAccess } from '../../../core/fileAccess.js';
import type { VersionCode } from '../../../core/versionRules.js';
import { requestJson } from '../../request.js';

export function captureThumbnail(code: VersionCode, title: string, access: Record<string, string> = {}): Promise<Blob | null> {
  return new Promise((resolve) => {
    const host = document.createElement('div');
    const shadow = host.attachShadow({ mode: 'closed' });
    const frame = document.createElement('iframe');
    const request = crypto.randomUUID();
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    Object.assign(frame.style, { position: 'fixed', top: '0', left: '0', width: '640px', height: '480px', opacity: '0', pointerEvents: 'none', zIndex: '-1', border: '0' });
    let done = false;
    function finish(blob: Blob | null) {
      if (done) return;
      done = true; clearTimeout(timer); window.removeEventListener('message', receive); host.remove(); resolve(blob);
    }
    function receive(event: MessageEvent) {
      if (event.source !== frame.contentWindow || event.data?.type !== 'augmentrart:thumbnail' || event.data.request !== request) return;
      const image = event.data.image;
      if (image === null) { finish(null); return; }
      if (typeof image !== 'string' || !image.startsWith('data:image/png;base64,') || image.length > 2_800_000) return;
      try {
        const bytes = atob(image.slice(22));
        const buffer = Uint8Array.from(bytes, char => char.charCodeAt(0));
        finish(new Blob([buffer], { type: 'image/png' }));
      } catch { finish(null); }
    }
    const timer = window.setTimeout(() => finish(null), 12000);
    window.addEventListener('message', receive);
    frame.onload = () => frame.contentWindow?.postMessage({ type: 'augmentrart:capture', request }, '*');
    frame.srcdoc = buildPieceDocument({ title, thumbnailCapture: true, version: {
      htmlCode: addFileAccess(code.htmlCode, access), cssCode: addFileAccess(code.cssCode, access),
      generatedCode: addFileAccess(code.generatedCode, access),
    } });
    shadow.append(frame);
    document.body.append(host);
  });
}

async function storeThumbnail(token: string, versionId: number, blob: Blob, backfill = false): Promise<string> {
  const response = await fetch(`/api/thumbnails/${versionId}${backfill ? '?backfill=1' : ''}`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'image/png' }, body: blob,
  });
  if (!response.ok) throw new Error('thumbnail_failed');
  return (await response.json() as { id: string }).id;
}

export const thumbnailApi = {
  async capture(token: string, id: number, code: VersionCode, title: string, access: Record<string, string>) {
    const blob = await captureThumbnail(code, title, access);
    return blob ? storeThumbnail(token, id, blob) : null;
  },
  async url(token: string, id: number) {
    return (await requestJson<{ url: string | null }>(`/api/thumbnails/${id}`, token)).url;
  },
  async backfill(token: string) {
    let after = 0, saved = 0, skipped = 0;
    for (;;) {
      const { candidate } = await requestJson<{ candidate: (VersionCode & { versionId: number; title: string }) | null }>(`/api/thumbnails?after=${after}`, token);
      if (!candidate) return { saved, skipped };
      after = candidate.versionId;
      try {
        const blob = await captureThumbnail(candidate, candidate.title);
        if (!blob) { skipped++; continue; }
        await storeThumbnail(token, after, blob, true); saved++;
      } catch { skipped++; }
    }
  },
};
