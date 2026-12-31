import { buildPieceDocument } from '../../../core/pieceDocument.js';
import { addFileAccess } from '../../../core/fileAccess.js';
import { additionFileIds, type AdditionRecord } from '../../../core/pieceAdditions.js';
import type { VersionCode } from '../../../core/versionRules.js';
import { ApiError, requestJson } from '../../request.js';
import { FILE_ID_BATCH_SIZE } from '../../../core/uploadRules.js';
import { fetchPickerPage } from '../../components/MediaPicker.js';
import { captureImageData } from '../../imageAnswer.js';

import type { PublicSurface } from '../../../core/pieceSurface.js';

type CaptureResult = { blob: Blob | null; cause?: string };
export async function captureThumbnail(code: VersionCode, title: string, access: Record<string, string> = {}, additions?: AdditionRecord, surface?: PublicSurface | null): Promise<Blob | null> {
  return (await captureThumbnailResult(code, title, access, additions, surface)).blob;
}
function captureThumbnailResult(code: VersionCode, title: string, access: Record<string, string> = {}, additions?: AdditionRecord, surface?: PublicSurface | null): Promise<CaptureResult> {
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
    async function receive(event: MessageEvent) {
      if (event.source !== frame.contentWindow) return;
      if (event.data?.type === 'augmentrart:thumbnail-image') {
        const { id, url } = event.data;
        if (!Number.isSafeInteger(id) || typeof url !== 'string') return;
        const data = await captureImageData(url);
        if (!done) frame.contentWindow?.postMessage({ type: 'augmentrart:thumbnail-image-result', id, data }, '*');
        return;
      }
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
    frame.onload = () => frame.contentWindow?.postMessage({ type: 'augmentrart:capture', request, view: Boolean(additions || surface), placed: /data-media-id\s*=|augmentrart-placement:start/.test(code.htmlCode) }, '*');
    frame.srcdoc = buildPieceDocument({ title, thumbnailCapture: true, additions, surface, additionsAccess: access, version: {
      htmlCode: addFileAccess(code.htmlCode, access), cssCode: addFileAccess(code.cssCode, access),
      generatedCode: addFileAccess(code.generatedCode, access),
    } });
    shadow.append(frame);
    document.body.append(host);
  });
}

function titleTile(title: string): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 640; canvas.height = 480;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.reject(new Error('Canvas unavailable'));
  ctx.fillStyle = '#242637'; ctx.fillRect(0, 0, 640, 480);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 32px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(title || 'Untitled', 320, 240, 560);
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Tile unavailable')), 'image/png'));
}

export async function storeThumbnail(token: string, versionId: number, blob: Blob, backfill = false): Promise<string> {
  const response = await fetch(`/api/thumbnails/${versionId}${backfill ? '?backfill=1' : ''}`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'image/png' }, body: blob,
  });
  if (!response.ok) throw new ApiError(response.status, 'thumbnail_failed');
  return (await response.json() as { id: string }).id;
}

type Candidate = VersionCode & { versionId: number; title: string; additions?: AdditionRecord | null; surface?: PublicSurface | null };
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
  async capture(token: string, id: number, code: VersionCode, title: string, access: Record<string, string>, forceTile = false, slug?: string) {
    let blob: Blob | null = null;
    try {
      if (!forceTile) {
        const additions = slug ? (await requestJson<{ record: AdditionRecord | null }>(
          '/api/pieces/' + encodeURIComponent(slug) + '/additions', token)).record : null;
        const captureAccess = { ...access };
        const missing = additionFileIds(additions).filter(id => !captureAccess[id]);
        for (let i = 0; i < missing.length; i += FILE_ID_BATCH_SIZE) {
          const page = await fetchPickerPage(token, { ids: missing.slice(i, i + FILE_ID_BATCH_SIZE) });
          for (const file of page.files) captureAccess[file.id] = file.access;
        }
        if (missing.some(id => !captureAccess[id])) throw new Error('Missing addition files');
        const surface = slug ? (await requestJson<{surface:PublicSurface|null}>('/api/pieces/'+encodeURIComponent(slug)+'/surface',token)).surface : null;
        blob = await captureThumbnail(code, title, captureAccess, additions ?? undefined, surface);
      }
    } catch {}
    if (blob) return storeThumbnail(token, id, blob);
    const saved = await storeThumbnail(token, id, await titleTile(title));
    return 'title-tile:' + saved;
  },
  async url(token: string, id: number) {
    return (await requestJson<{ url: string | null }>(`/api/thumbnails/${id}`, token)).url;
  },
  async backfill(source: ThumbnailTokenSource) {
    return runThumbnailBackfill(
      after => withThumbnailToken(source, async token =>
        (await requestJson<{ candidate: Candidate | null }>(`/api/thumbnails?after=${after}`, token)).candidate),
      candidate => captureThumbnailResult(candidate, candidate.title, {}, candidate.additions ?? undefined, candidate.surface),
      (id, blob) => withThumbnailToken(source, token => storeThumbnail(token, id, blob, true)),
    );
  },
};
