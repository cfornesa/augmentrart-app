import { buildPieceDocument } from '../../../core/pieceDocument.js';
import { addFileAccess } from '../../../core/fileAccess.js';
import type { VersionCode } from '../../../core/versionRules.js';
import { ApiError, requestJson } from '../../request.js';

type CaptureResult = { blob: Blob | null; cause?: string };
export async function captureThumbnail(code: VersionCode, title: string, access: Record<string, string> = {}): Promise<Blob | null> {
  return (await captureThumbnailResult(code, title, access)).blob;
}
function captureThumbnailResult(code: VersionCode, title: string, access: Record<string, string> = {}): Promise<CaptureResult> {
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
    function finish(blob: Blob | null, cause?: string) {
      if (done) return;
      done = true; clearTimeout(timer); window.removeEventListener('message', receive); host.remove(); resolve({ blob, cause });
    }
    function receive(event: MessageEvent) {
      if (event.source !== frame.contentWindow || event.data?.type !== 'augmentrart:thumbnail' || event.data.request !== request) return;
      const image = event.data.image;
      if (image === null) { finish(null, typeof event.data.cause === 'string' ? event.data.cause.slice(0, 120) : 'Capture returned no image'); return; }
      if (typeof image !== 'string' || !image.startsWith('data:image/png;base64,') || image.length > 2_800_000) return;
      try {
        const bytes = atob(image.slice(22));
        const buffer = Uint8Array.from(bytes, char => char.charCodeAt(0));
        finish(new Blob([buffer], { type: 'image/png' }));
      } catch { finish(null, 'Invalid image data'); }
    }
    const timer = window.setTimeout(() => finish(null, 'Capture timed out'), 12000);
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

export async function storeThumbnail(token: string, versionId: number, blob: Blob, backfill = false): Promise<string> {
  const response = await fetch(`/api/thumbnails/${versionId}${backfill ? '?backfill=1' : ''}`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'image/png' }, body: blob,
  });
  if (!response.ok) throw new ApiError(response.status, 'thumbnail_failed');
  return (await response.json() as { id: string }).id;
}

type Candidate = VersionCode & { versionId: number; title: string };
export type ThumbnailTokenSource = (options?: { skipCache: boolean }) => Promise<string | null>;
export async function withThumbnailToken<T>(source: ThumbnailTokenSource, request: (token: string) => Promise<T>): Promise<T> {
  const token = await source();
  if (!token) throw new ApiError(401, 'unauthorized');
  try { return await request(token); }
  catch (error) {
    if (!(error instanceof ApiError) || ![401, 403].includes(error.status)) throw error;
    const fresh = await source({ skipCache: true });
    if (!fresh) throw new ApiError(401, 'unauthorized');
    return request(fresh);
  }
}
export type BackfillResult = { saved: number; skipped: number; failures: { title: string; cause: string }[]; stoppedEarly?: true };
export async function runThumbnailBackfill(next: (after: number) => Promise<Candidate | null>,
  capture: (candidate: Candidate) => Promise<CaptureResult>, store: (id: number, blob: Blob) => Promise<unknown>): Promise<BackfillResult> {
  let after = 0, saved = 0;
  const failures: { title: string; cause: string }[] = [];
  for (;;) {
    let candidate: Candidate | null;
    try { candidate = await next(after); }
    catch { return { saved, skipped: failures.length, failures, stoppedEarly: true }; }
    if (!candidate) return { saved, skipped: failures.length, failures };
    after = candidate.versionId;
    let result: CaptureResult;
    try { result = await capture(candidate); }
    catch { failures.push({ title: candidate.title, cause: 'Capture failed' }); continue; }
    if (!result.blob) { failures.push({ title: candidate.title, cause: result.cause ?? 'Capture returned no image' }); continue; }
    try { await store(after, result.blob); saved++; }
    catch { failures.push({ title: candidate.title, cause: 'Could not save thumbnail' }); }
  }
}

export const thumbnailApi = {
  async capture(token: string, id: number, code: VersionCode, title: string, access: Record<string, string>) {
    const blob = await captureThumbnail(code, title, access);
    return blob ? storeThumbnail(token, id, blob) : null;
  },
  async url(token: string, id: number) {
    return (await requestJson<{ url: string | null }>(`/api/thumbnails/${id}`, token)).url;
  },
  async backfill(source: ThumbnailTokenSource) {
    return runThumbnailBackfill(
      after => withThumbnailToken(source, async token =>
        (await requestJson<{ candidate: Candidate | null }>(`/api/thumbnails?after=${after}`, token)).candidate),
      candidate => captureThumbnailResult(candidate, candidate.title),
      (id, blob) => withThumbnailToken(source, token => storeThumbnail(token, id, blob, true)),
    );
  },
};
